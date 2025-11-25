package com.example.planit.calendar.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CalendarDTO {
    private Integer eventNo;
    private String accountId;
    private String title;
    private String content;
    private String scheduleStart;  
    private String scheduleEnd;    
    private Integer reminder;
    private String importance;
    
    // 상태 필드 추가
    @Builder.Default
    private String status = "SCHEDULED";  
}