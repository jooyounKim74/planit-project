package com.example.planit.calendar.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "EVENT")  
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Calendar {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "EVENT_NO")
    private Integer eventNo;

    @Column(name = "ACCOUNT_ID", nullable = false, length = 50)
    private String accountId;

    @Column(name = "TITLE", length = 100, nullable = false)
    private String title;

    @Column(name = "CONTENT", length = 500)
    private String content;

    @Column(name = "SCHEDULE_START", nullable = false)
    private LocalDateTime scheduleStart;

    @Column(name = "SCHEDULE_END", nullable = false)
    private LocalDateTime scheduleEnd;

    @Column(name = "REMINDER")
    private Integer reminder;

    @Column(name = "IMPORTANCE", length = 10)
    private String importance;

    // ✨ 상태 필드 추가 (SCHEDULED, COMPLETED)
    @Column(name = "STATUS", length = 20)
    @Builder.Default
    private String status = "SCHEDULED";

    @Column(name = "CREATED_AT")
    private java.util.Date createdAt;

    @Column(name = "UPDATED_AT")
    private java.util.Date updatedAt;
}