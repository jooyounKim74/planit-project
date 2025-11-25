package com.example.planit.calendar.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "EVENT_EXCEPTION")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventException {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "EXCEPTION_NO")
    private Integer exceptionNo;

    @Column(name = "EVENT_NO", nullable = false)
    private Integer eventNo;       // EVENT.EVENT_NO (FK)

    @Column(name = "EXCEPTION_DATE", nullable = false)
    private LocalDate exceptionDate; // 예외 날짜 (YYYY-MM-DD)
}