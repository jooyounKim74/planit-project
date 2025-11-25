package com.example.planit.calendar.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "EVENT_REPEAT")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Repeat {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "REPEAT_NO")
    private Integer repeatNo;

    @Column(name = "EVENT_NO", nullable = false)
    private Integer eventNo;       // EVENT.EVENT_NO (FK)

    @Column(name = "REPEAT_TYPE", nullable = false, length = 10)
    private String repeatType;     // DAILY / WEEKLY / MONTHLY

    @Column(name = "INTERVAL_VALUE")
    private Integer intervalValue; // 1, 2, ...

    @Column(name = "DAYS_OF_WEEK", length = 20)
    private String daysOfWeek;     // 1,3,5 (1:월, 2:화, 3:수, 4:목, 5:금, 6:토, 7:일)

    @Column(name = "REPEAT_END")
    private LocalDate repeatEnd;   // 반복 종료일 (없으면 null)
}