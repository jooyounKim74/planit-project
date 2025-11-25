package com.example.planit.calendar.service;

import com.example.planit.calendar.dto.CalendarDTO;
import com.example.planit.calendar.dto.RepeatDTO;
import com.example.planit.calendar.entity.Calendar;
import com.example.planit.calendar.entity.EventException;
import com.example.planit.calendar.repository.CalendarRepository;
import com.example.planit.calendar.repository.EventExceptionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CalendarService {

    private final CalendarRepository calendarRepository;
    private final RepeatService repeatService;
    private final EventExceptionRepository eventExceptionRepository;

    private static final DateTimeFormatter DATETIME_FORMATTER =
            DateTimeFormatter.ISO_LOCAL_DATE_TIME;

    // event + repeat 같이 저장
    @Transactional
    public CalendarDTO writeWithRepeat(CalendarDTO eventDto, RepeatDTO repeatDto) {
        CalendarDTO savedEvent = write(eventDto);
        if (savedEvent == null) {
            return null;
        }

        // 반복 일정인 경우에만 repeatDto 저장
        if (repeatDto != null && isValidRepeatDto(repeatDto)) {
            repeatService.saveOrUpdate(savedEvent.getEventNo(), repeatDto);
        }

        return savedEvent;
    }

    // 단일 일정 저장
    @Transactional
    public CalendarDTO write(CalendarDTO dto) {
        Calendar calendar = toEntity(dto);
        calendar.setEventNo(null);
        
        // status 기본값 설정
        if (calendar.getStatus() == null || calendar.getStatus().isBlank()) {
            calendar.setStatus("SCHEDULED");
        }

        Calendar saved = calendarRepository.save(calendar);
        return toDto(saved);
    }

    // 목록 조회 (반복 일정 전개, 예외 날짜 제외)
    public List<CalendarDTO> list(String accountId) {
        List<Calendar> list;
        if (accountId != null && !accountId.isBlank()) {
            list = calendarRepository.findByAccountIdOrderByScheduleStartAsc(accountId);
        } else {
            list = calendarRepository.findAll();
        }

        List<CalendarDTO> result = new ArrayList<>();

        for (Calendar calendar : list) {
            CalendarDTO dto = toDto(calendar);
            
            // 반복 일정 여부는 REPEAT 테이블 존재로 판단
            RepeatDTO repeat = repeatService.findByEventNo(calendar.getEventNo());
            
            if (repeat != null) {
                // 예외 날짜 목록 조회
                List<LocalDate> exceptionDates = eventExceptionRepository
                    .findByEventNo(calendar.getEventNo())
                    .stream()
                    .map(EventException::getExceptionDate)
                    .collect(Collectors.toList());
                
                // 원본 일정 날짜가 예외가 아니면 포함
                LocalDate originalDate = parseDateTime(dto.getScheduleStart()).toLocalDate();
                if (!exceptionDates.contains(originalDate)) {
                    result.add(dto);
                }
                
                // 반복 일정 전개 (예외 날짜 제외)
                List<CalendarDTO> expanded = expandRecurringEvent(dto, repeat, exceptionDates);
                result.addAll(expanded);
                continue;
            }
            
            result.add(dto);
        }

        return result;
    }

    // 반복 일정 전개 (예외 날짜 제외)
    private List<CalendarDTO> expandRecurringEvent(CalendarDTO template, RepeatDTO repeat, List<LocalDate> exceptionDates) {
        List<CalendarDTO> expanded = new ArrayList<>();
        
        LocalDateTime start = parseDateTime(template.getScheduleStart());
        LocalDateTime end = parseDateTime(template.getScheduleEnd());
        
        if (start == null || end == null) {
            return expanded;
        }

        long durationMinutes = ChronoUnit.MINUTES.between(start, end);
        
        LocalDate repeatEndDate = repeat.getRepeatEnd() != null 
            ? LocalDate.parse(repeat.getRepeatEnd()) 
            : LocalDate.now().plusYears(1);

        if ("WEEKLY".equals(repeat.getRepeatType()) && repeat.getDaysOfWeek() != null) {
            String[] days = repeat.getDaysOfWeek().split(",");
            List<DayOfWeek> targetDays = new ArrayList<>();
            
            for (String day : days) {
                day = day.trim().toUpperCase();
                switch (day) {
                    case "MONDAY": case "1": targetDays.add(DayOfWeek.MONDAY); break;
                    case "TUESDAY": case "2": targetDays.add(DayOfWeek.TUESDAY); break;
                    case "WEDNESDAY": case "3": targetDays.add(DayOfWeek.WEDNESDAY); break;
                    case "THURSDAY": case "4": targetDays.add(DayOfWeek.THURSDAY); break;
                    case "FRIDAY": case "5": targetDays.add(DayOfWeek.FRIDAY); break;
                    case "SATURDAY": case "6": targetDays.add(DayOfWeek.SATURDAY); break;
                    case "SUNDAY": case "7": targetDays.add(DayOfWeek.SUNDAY); break;
                }
            }

            LocalDate originalDate = start.toLocalDate();
            LocalDate current = start.toLocalDate();
            
            while (!current.isAfter(repeatEndDate)) {
                // 원본 날짜 제외, 예외 날짜 제외
                if (targetDays.contains(current.getDayOfWeek()) 
                    && !current.equals(originalDate)
                    && !exceptionDates.contains(current)) {
                    
                    CalendarDTO occurrence = new CalendarDTO();
                    occurrence.setEventNo(template.getEventNo());
                    occurrence.setAccountId(template.getAccountId());
                    occurrence.setTitle(template.getTitle());
                    occurrence.setContent(template.getContent());
                    occurrence.setReminder(template.getReminder());
                    occurrence.setImportance(template.getImportance());
                    occurrence.setStatus(template.getStatus()); // ✨ status 복사
                    
                    LocalDateTime occurrenceStart = LocalDateTime.of(current, start.toLocalTime());
                    LocalDateTime occurrenceEnd = occurrenceStart.plusMinutes(durationMinutes);
                    
                    occurrence.setScheduleStart(formatDateTime(occurrenceStart));
                    occurrence.setScheduleEnd(formatDateTime(occurrenceEnd));
                    
                    expanded.add(occurrence);
                }
                current = current.plusDays(1);
            }
        }

        return expanded;
    }

    // 단일 일정 조회
    public CalendarDTO view(Integer eventNo) {
        Optional<Calendar> opt = calendarRepository.findById(eventNo);
        if (opt.isEmpty()) {
            return null;
        }
        
        return toDto(opt.get());
    }

    // 일정 수정
    @Transactional
    public boolean modify(CalendarDTO dto, RepeatDTO repeatDto) {
        if (dto.getEventNo() == null) return false;

        Optional<Calendar> opt = calendarRepository.findById(dto.getEventNo());
        if (opt.isEmpty()) return false;

        Calendar calendar = opt.get();
        calendar.setTitle(dto.getTitle());
        calendar.setContent(dto.getContent());
        calendar.setScheduleStart(parseDateTime(dto.getScheduleStart()));
        calendar.setScheduleEnd(parseDateTime(dto.getScheduleEnd()));
        calendar.setReminder(dto.getReminder());
        calendar.setImportance(dto.getImportance());
        calendar.setStatus(dto.getStatus()); // ✨ status 수정

        calendarRepository.save(calendar);

        // 반복 일정 처리
        if (repeatDto != null && isValidRepeatDto(repeatDto)) {
            repeatService.saveOrUpdate(calendar.getEventNo(), repeatDto);
        } else {
            repeatService.deleteByEventNo(calendar.getEventNo());
            eventExceptionRepository.deleteByEventNo(calendar.getEventNo());
        }

        return true;
    }

    // 단일 일정만 삭제 (특정 날짜만 예외 처리)
    @Transactional
    public boolean deleteSingle(Integer eventNo, String scheduleDate) {
        System.out.println("🗑️ [deleteSingle] 단일 일정 삭제 요청 → eventNo=" + eventNo + ", raw scheduleDate=" + scheduleDate);

        Optional<Calendar> opt = calendarRepository.findById(eventNo);
        if (opt.isEmpty()) {
            System.out.println("❌ [deleteSingle] 일정 없음: eventNo=" + eventNo);
            return false;
        }

        Calendar calendar = opt.get();

        try {
            // 반복 일정인지 확인
            RepeatDTO repeat = repeatService.findByEventNo(eventNo);
            
            if (repeat != null) {
                // 반복 일정인 경우: 예외 날짜만 추가
                if (scheduleDate == null || scheduleDate.isBlank()) {
                    System.out.println("❌ [deleteSingle] scheduleDate 비어 있음");
                    return false;
                }

                // 앞 10자리(YYYY-MM-DD)만 날짜로 사용
                String datePart = scheduleDate.length() >= 10
                        ? scheduleDate.substring(0, 10)
                        : scheduleDate;

                LocalDate exceptionDate = LocalDate.parse(datePart);
                System.out.println("➡️ [deleteSingle] 예외로 등록할 날짜(파싱 후): " + exceptionDate);

                boolean exists = eventExceptionRepository
                        .existsByEventNoAndExceptionDate(eventNo, exceptionDate);
                System.out.println("   - [deleteSingle] 이미 예외 등록 여부: " + exists);

                if (!exists) {
                    EventException exception = EventException.builder()
                            .eventNo(eventNo)
                            .exceptionDate(exceptionDate)
                            .build();
                    eventExceptionRepository.save(exception);
                    System.out.println("✅ [deleteSingle] 예외 날짜 추가 완료: " + exceptionDate);
                } else {
                    System.out.println("ℹ️ [deleteSingle] 이미 예외로 등록된 날짜라 추가하지 않음: " + exceptionDate);
                }

            } else {
                // 일반 일정: 그냥 삭제
                calendarRepository.deleteById(eventNo);
                System.out.println("✅ [deleteSingle] 일반 일정 삭제 완료: eventNo=" + eventNo);
            }

            return true;
        } catch (Exception e) {
            System.err.println("❌ [deleteSingle] 처리 중 오류: " + e.getMessage());
            e.printStackTrace();
            return false;
        }
    }

    /**
     * 모든 반복 일정 삭제
     */
    @Transactional
    public boolean deleteAllRecurring(Integer eventNo) {
        System.out.println("🗑️ 전체 반복 일정 삭제: eventNo=" + eventNo);
        
        Optional<Calendar> opt = calendarRepository.findById(eventNo);
        if (opt.isEmpty()) {
            System.out.println("❌ 일정 없음");
            return false;
        }

        try {
            // 1. 예외 날짜 삭제
            eventExceptionRepository.deleteByEventNo(eventNo);
            
            // 2. 반복 규칙 삭제
            repeatService.deleteByEventNo(eventNo);
            
            // 3. 일정 삭제
            calendarRepository.deleteById(eventNo);
            
            boolean deleted = !calendarRepository.existsById(eventNo);
            System.out.println(deleted ? "✅ 전체 삭제 완료" : "❌ 삭제 실패");
            
            return deleted;
        } catch (Exception e) {
            System.err.println("❌ 삭제 오류: " + e.getMessage());
            e.printStackTrace();
            throw e;
        }
    }

    // ===== 유효성 검증 =====

    private boolean isValidRepeatDto(RepeatDTO dto) {
        return dto.getRepeatType() != null 
            && !dto.getRepeatType().isBlank();
    }

    // ===== 변환 메서드 =====

    private CalendarDTO toDto(Calendar c) {
        CalendarDTO dto = new CalendarDTO();
        dto.setEventNo(c.getEventNo());
        dto.setAccountId(c.getAccountId());
        dto.setTitle(c.getTitle());
        dto.setContent(c.getContent());
        dto.setScheduleStart(formatDateTime(c.getScheduleStart()));
        dto.setScheduleEnd(formatDateTime(c.getScheduleEnd()));
        dto.setReminder(c.getReminder());
        dto.setImportance(c.getImportance());
        dto.setStatus(c.getStatus()); // ✨ status 매핑
        return dto;
    }

    private Calendar toEntity(CalendarDTO dto) {
        return Calendar.builder()
                .eventNo(dto.getEventNo())
                .accountId(dto.getAccountId())
                .title(dto.getTitle())
                .content(dto.getContent())
                .scheduleStart(parseDateTime(dto.getScheduleStart()))
                .scheduleEnd(parseDateTime(dto.getScheduleEnd()))
                .reminder(dto.getReminder())
                .importance(dto.getImportance())
                .status(dto.getStatus()) // ✨ status 매핑
                .build();
    }

    private LocalDateTime parseDateTime(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            return LocalDateTime.parse(value, DATETIME_FORMATTER);
        } catch (DateTimeParseException ex) {
            return LocalDateTime.parse(value);
        }
    }

    private String formatDateTime(LocalDateTime dt) {
        if (dt == null) return null;
        return dt.format(DATETIME_FORMATTER);
    }
}