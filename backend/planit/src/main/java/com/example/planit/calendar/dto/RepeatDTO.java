package com.example.planit.calendar.dto;

import lombok.Data;

@Data
public class RepeatDTO {

    private Integer repeatNo;       // REPEAT_NO (PK)
    private Integer eventNo;        // EVENT_NO (FK) - 서버에서 세팅
    private String repeatType;      // DAILY / WEEKLY / MONTHLY
    private Integer intervalValue;  // 1, 2, ...
    private String daysOfWeek;      // "1,3,5" (1:월, 2:화, 3:수, 4:목, 5:금, 6:토, 7:일)
    private String repeatEnd;       // "2025-12-31" 형식 문자열
}