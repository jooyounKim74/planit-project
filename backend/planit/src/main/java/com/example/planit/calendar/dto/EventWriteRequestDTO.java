package com.example.planit.calendar.dto;

import lombok.Data;

@Data
public class EventWriteRequestDTO {

    private CalendarDTO event;  // 일정 정보
    private RepeatDTO repeat;   // 반복 정보 (반복 없으면 null)
}
