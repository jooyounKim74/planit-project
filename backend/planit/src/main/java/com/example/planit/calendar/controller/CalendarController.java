package com.example.planit.calendar.controller;

import com.example.planit.calendar.dto.CalendarDTO;
import com.example.planit.calendar.dto.EventWriteRequestDTO;
import com.example.planit.calendar.dto.RepeatDTO;
import com.example.planit.calendar.service.CalendarService;
import com.example.planit.calendar.service.RepeatService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:5173")
public class CalendarController {

    private final CalendarService calendarService;
    private final RepeatService repeatService;

    // 일정 + 반복 등록
    @PostMapping("/eventWrite")
    public Map<String, Object> eventWrite(@RequestBody EventWriteRequestDTO req) {

        CalendarDTO event = req.getEvent();
        RepeatDTO repeat = req.getRepeat();

        Map<String, Object> map = new HashMap<>();

        if (event == null || event.getAccountId() == null || event.getAccountId().isBlank()) {
            map.put("rt", "FAIL");
            map.put("message", "accountId가 없어 일정을 저장할 수 없습니다. (프론트에서 로그인 ID를 포함해서 보내주세요)");
            return map;
        }

        CalendarDTO saved = calendarService.writeWithRepeat(event, repeat);

        if (saved == null) {
            map.put("rt", "FAIL");
            map.put("message", "일정 저장에 실패했습니다.");
        } else {
            map.put("rt", "OK");
            map.put("item", saved);
        }

        return map;
    }

    // 일정 목록 조회
    // accountId가 있으면 해당 계정의 일정만, 없으면 전체 (개발용)
    @GetMapping("/eventList")
    public Map<String, Object> eventList(
            @RequestParam(name = "accountId", required = false) String accountId
    ) {
        List<CalendarDTO> list = calendarService.list(accountId);

        Map<String, Object> map = new HashMap<>();
        map.put("rt", "OK");
        map.put("total", list.size());
        map.put("items", list);
        return map;
    }

    // ✨ 일정 검색 API
    @GetMapping("/api/events/search")
    public Map<String, Object> searchEvents(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String dateFrom,
            @RequestParam(required = false) String dateTo,
            @RequestParam(required = false, defaultValue = "true") Boolean planned,
            @RequestParam(required = false, defaultValue = "false") Boolean done,
            @RequestParam(required = false, defaultValue = "ALL") String importance,
            @RequestParam(required = false, defaultValue = "1") Integer page,
            @RequestParam(required = false, defaultValue = "10") Integer pageSize,
            @RequestParam(required = false) String accountId
    ) {
        Map<String, Object> response = new HashMap<>();

        try {
            // accountId가 없으면 에러
            if (accountId == null || accountId.isBlank()) {
                response.put("rt", "FAIL");
                response.put("message", "accountId가 필요합니다.");
                return response;
            }

            // 전체 일정 가져오기
            List<CalendarDTO> allEvents = calendarService.list(accountId);

            // 필터링
            List<CalendarDTO> filteredEvents = allEvents.stream()
                    .filter(event -> {
                        // 1) 키워드 검색
                        if (keyword != null && !keyword.isBlank()) {
                            String lower = keyword.toLowerCase();
                            String title = event.getTitle() != null ? event.getTitle().toLowerCase() : "";
                            String content = event.getContent() != null ? event.getContent().toLowerCase() : "";
                            if (!title.contains(lower) && !content.contains(lower)) {
                                return false;
                            }
                        }

                        // 2) 날짜 범위
                        if (dateFrom != null && !dateFrom.isBlank()) {
                            LocalDate from = LocalDate.parse(dateFrom);
                            String scheduleStartStr = event.getScheduleStart();
                            if (scheduleStartStr != null && !scheduleStartStr.isBlank()) {
                                LocalDateTime eventStart = LocalDateTime.parse(scheduleStartStr);
                                if (eventStart.toLocalDate().isBefore(from)) {
                                    return false;
                                }
                            }
                        }

                        if (dateTo != null && !dateTo.isBlank()) {
                            LocalDate to = LocalDate.parse(dateTo);
                            String scheduleStartStr = event.getScheduleStart();
                            if (scheduleStartStr != null && !scheduleStartStr.isBlank()) {
                                LocalDateTime eventStart = LocalDateTime.parse(scheduleStartStr);
                                if (eventStart.toLocalDate().isAfter(to)) {
                                    return false;
                                }
                            }
                        }

                        // 3) 상태 필터링
                        List<String> statusFilter = new ArrayList<>();
                        if (planned) statusFilter.add("SCHEDULED");
                        if (done) statusFilter.add("COMPLETED");
                        
                        if (!statusFilter.isEmpty()) {
                            String status = event.getStatus();
                            if (status == null || !statusFilter.contains(status)) {
                                return false;
                            }
                        }

                        // 4) 중요도 필터링
                        if (importance != null && !"ALL".equals(importance)) {
                            String eventImportance = event.getImportance();
                            if (!importance.equals(eventImportance)) {
                                return false;
                            }
                        }

                        return true;
                    })
                    .collect(Collectors.toList());

            // 오늘 기준으로 미래/과거 분리
            LocalDate today = LocalDate.now();
            
            List<Map<String, Object>> futureEvents = new ArrayList<>();
            List<Map<String, Object>> pastEvents = new ArrayList<>();

            for (CalendarDTO event : filteredEvents) {
                String scheduleStartStr = event.getScheduleStart();
                if (scheduleStartStr == null || scheduleStartStr.isBlank()) continue;

                LocalDateTime startDateTime = LocalDateTime.parse(scheduleStartStr);
                
                Map<String, Object> eventMap = new HashMap<>();
                eventMap.put("eventNo", event.getEventNo());
                eventMap.put("title", event.getTitle());
                eventMap.put("content", event.getContent());
                eventMap.put("startDateTime", startDateTime.toString());
                
                String scheduleEndStr = event.getScheduleEnd();
                if (scheduleEndStr != null && !scheduleEndStr.isBlank()) {
                    LocalDateTime endDateTime = LocalDateTime.parse(scheduleEndStr);
                    eventMap.put("endDateTime", endDateTime.toString());
                } else {
                    eventMap.put("endDateTime", null);
                }
                
                eventMap.put("importance", event.getImportance());
                eventMap.put("status", event.getStatus());

                LocalDate eventDate = startDateTime.toLocalDate();
                if (eventDate.isAfter(today) || eventDate.isEqual(today)) {
                    futureEvents.add(eventMap);
                } else {
                    pastEvents.add(eventMap);
                }
            }

            // 정렬 (미래: 오름차순, 과거: 내림차순)
            futureEvents.sort(Comparator.comparing(m -> (String) m.get("startDateTime")));
            pastEvents.sort(Comparator.comparing((Map<String, Object> m) -> (String) m.get("startDateTime")).reversed());

            // 페이지네이션 적용
            int totalCount = futureEvents.size() + pastEvents.size();
            int totalPages = (int) Math.ceil((double) totalCount / pageSize);

            int startIdx = (page - 1) * pageSize;
            int endIdx = Math.min(startIdx + pageSize, totalCount);

            List<Map<String, Object>> futureInPage = new ArrayList<>();
            List<Map<String, Object>> pastInPage = new ArrayList<>();

            if (startIdx < futureEvents.size()) {
                int futureEnd = Math.min(futureEvents.size(), endIdx);
                futureInPage = futureEvents.subList(startIdx, futureEnd);
                
                int remainingSlots = pageSize - futureInPage.size();
                if (remainingSlots > 0 && !pastEvents.isEmpty()) {
                    int pastEnd = Math.min(pastEvents.size(), remainingSlots);
                    pastInPage = pastEvents.subList(0, pastEnd);
                }
            } else {
                int pastStartIdx = startIdx - futureEvents.size();
                int pastEndIdx = Math.min(pastEvents.size(), pastStartIdx + pageSize);
                if (pastStartIdx < pastEvents.size()) {
                    pastInPage = pastEvents.subList(pastStartIdx, pastEndIdx);
                }
            }

            response.put("rt", "OK");
            response.put("futureEvents", futureInPage);
            response.put("pastEvents", pastInPage);
            response.put("totalPages", totalPages);
            response.put("totalCount", totalCount);
            response.put("currentPage", page);

        } catch (Exception e) {
            e.printStackTrace();
            response.put("rt", "FAIL");
            response.put("message", "검색 중 오류가 발생했습니다: " + e.getMessage());
        }

        return response;
    }

    // 일정 상세 조회 (반복 정보 포함)
    @GetMapping("/eventView")
    public Map<String, Object> eventView(@RequestParam("eventNo") Integer eventNo) {
        CalendarDTO dto = calendarService.view(eventNo);

        Map<String, Object> map = new HashMap<>();
        if (dto != null) {
            map.put("rt", "OK");
            map.put("total", 1);
            map.put("item", dto);

            // 반복 정보가 있으면 함께 반환
            RepeatDTO repeat = repeatService.findByEventNo(eventNo);
            if (repeat != null) {
                map.put("repeat", repeat);
            }
        } else {
            map.put("rt", "FAIL");
        }
        return map;
    }

    // 일정 수정 (일반 + 반복)
    @PostMapping("/eventModify")
    public Map<String, Object> eventModify(@RequestBody EventWriteRequestDTO req) {
        CalendarDTO event = req.getEvent();
        RepeatDTO repeat = req.getRepeat();

        boolean result = calendarService.modify(event, repeat);

        Map<String, Object> map = new HashMap<>();
        map.put("rt", result ? "OK" : "FAIL");
        return map;
    }

    // 반복 일정 삭제 (단일 또는 전체)
    @GetMapping("/eventDelete")
    public Map<String, Object> eventDelete(
            @RequestParam("eventNo") Integer eventNo,
            @RequestParam(value = "deleteType", required = false, defaultValue = "SINGLE") String deleteType,
            @RequestParam(value = "scheduleDate", required = false) String scheduleDate
    ) {
        Map<String, Object> map = new HashMap<>();

        // 먼저 해당 일정 정보 조회
        CalendarDTO dto = calendarService.view(eventNo);
        if (dto == null) {
            map.put("rt", "FAIL");
            map.put("message", "해당 일정이 존재하지 않습니다.");
            map.put("deleteType", deleteType);
            return map;
        }

        boolean result = false;

        if ("ALL".equalsIgnoreCase(deleteType)) {
            // 전체 반복 일정 삭제
            result = calendarService.deleteAllRecurring(eventNo);

        } else {
            // 단일 일정 삭제
            RepeatDTO repeat = repeatService.findByEventNo(eventNo);
            
            if (repeat != null) {
                // 반복 일정인 경우 → 예외 날짜 등록을 위해 scheduleDate 필요
                if (scheduleDate == null || scheduleDate.isBlank()) {
                    map.put("rt", "FAIL");
                    map.put("message", "반복 일정에서 '이 일정만 삭제' 시 scheduleDate(YYYY-MM-DD)가 필요합니다.");
                    map.put("deleteType", deleteType);
                    return map;
                }
                result = calendarService.deleteSingle(eventNo, scheduleDate);
            } else {
                // 일반 일정인 경우 → scheduleDate 없이 eventNo로만 삭제
                result = calendarService.deleteSingle(eventNo, null);
            }
        }

        map.put("rt", result ? "OK" : "FAIL");
        map.put("deleteType", deleteType);
        map.put("scheduleDate", scheduleDate);
        return map;
    }
}