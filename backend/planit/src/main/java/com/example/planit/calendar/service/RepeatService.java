package com.example.planit.calendar.service;

import com.example.planit.calendar.dto.RepeatDTO;
import com.example.planit.calendar.entity.Repeat;
import com.example.planit.calendar.repository.RepeatRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class RepeatService {

    private final RepeatRepository repeatRepository;

    private static final DateTimeFormatter DATE_FORMATTER =
            DateTimeFormatter.ofPattern("yyyy-MM-dd");

    // eventNo 기준으로 반복정보 저장/갱신
    @Transactional
    public RepeatDTO saveOrUpdate(Integer eventNo, RepeatDTO dto) {
        if (dto == null) {
            System.out.println("⚠️ RepeatDTO is null");
            return null;
        }
        
        System.out.println("📝 RepeatDTO received: " + dto);
        System.out.println("   - repeatType: " + dto.getRepeatType());
        System.out.println("   - intervalValue: " + dto.getIntervalValue());
        System.out.println("   - daysOfWeek: " + dto.getDaysOfWeek());
        System.out.println("   - repeatEnd: " + dto.getRepeatEnd());
        
        // 필수 필드 검증
        if (dto.getRepeatType() == null || dto.getRepeatType().trim().isEmpty()) {
            System.out.println("⚠️ repeatType is null or empty - skipping save");
            return null;
        }

        Optional<Repeat> opt = repeatRepository.findByEventNo(eventNo);

        Repeat repeat = opt.orElseGet(Repeat::new);
        repeat.setEventNo(eventNo);
        repeat.setRepeatType(dto.getRepeatType().trim());
        repeat.setIntervalValue(dto.getIntervalValue());
        
        // 요일 데이터 변환 (영문 -> 숫자)
        repeat.setDaysOfWeek(convertDaysToNumbers(dto.getDaysOfWeek()));
        repeat.setRepeatEnd(parseDate(dto.getRepeatEnd()));

        Repeat saved = repeatRepository.save(repeat);
        return toDto(saved);
    }

    // eventNo로 반복 규칙 조회
    public RepeatDTO findByEventNo(Integer eventNo) {
        return repeatRepository.findByEventNo(eventNo)
                .map(this::toDto)
                .orElse(null);
    }

    // eventNo로 반복 규칙 삭제
    @Transactional
    public void deleteByEventNo(Integer eventNo) {
        try {
            System.out.println("🗑️ 반복 정보 삭제 시도: eventNo=" + eventNo);
            
            Optional<Repeat> opt = repeatRepository.findByEventNo(eventNo);
            if (opt.isPresent()) {
                repeatRepository.delete(opt.get());
                System.out.println("✅ 반복 정보 삭제 완료");
            } else {
                System.out.println("ℹ️ 반복 정보 없음 (일반 일정)");
            }
        } catch (Exception e) {
            System.err.println("❌ 반복 정보 삭제 실패: " + e.getMessage());
            e.printStackTrace();
        }
    }

    // ===== 변환 메서드 =====

    private RepeatDTO toDto(Repeat r) {
        RepeatDTO dto = new RepeatDTO();
        dto.setRepeatNo(r.getRepeatNo());
        dto.setEventNo(r.getEventNo());
        dto.setRepeatType(r.getRepeatType());
        dto.setIntervalValue(r.getIntervalValue());
        // 숫자 -> 영문 변환 (프론트엔드 호환성)
        dto.setDaysOfWeek(convertNumbersToDays(r.getDaysOfWeek()));
        dto.setRepeatEnd(formatDate(r.getRepeatEnd()));
        return dto;
    }

    // 요일 영문 -> 숫자 변환
    // MONDAY,WEDNESDAY,FRIDAY -> 1,3,5
    private String convertDaysToNumbers(String days) {
        if (days == null || days.isBlank()) return null;
        
        return days.toUpperCase()
                .replace("MONDAY", "1")
                .replace("TUESDAY", "2")
                .replace("WEDNESDAY", "3")
                .replace("THURSDAY", "4")
                .replace("FRIDAY", "5")
                .replace("SATURDAY", "6")
                .replace("SUNDAY", "7")
                .replaceAll("[^0-9,]", ""); // 숫자와 쉼표만 남김
    }

    // 요일 숫자 -> 영문 변환
    // 1,3,5 -> MONDAY,WEDNESDAY,FRIDAY
    private String convertNumbersToDays(String numbers) {
        if (numbers == null || numbers.isBlank()) return null;
        
        return numbers
                .replace("1", "MONDAY")
                .replace("2", "TUESDAY")
                .replace("3", "WEDNESDAY")
                .replace("4", "THURSDAY")
                .replace("5", "FRIDAY")
                .replace("6", "SATURDAY")
                .replace("7", "SUNDAY");
    }

    private LocalDate parseDate(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            return LocalDate.parse(value, DATE_FORMATTER);
        } catch (DateTimeParseException ex) {
            return LocalDate.parse(value);
        }
    }

    private String formatDate(LocalDate date) {
        if (date == null) return null;
        return date.format(DATE_FORMATTER);
    }
}