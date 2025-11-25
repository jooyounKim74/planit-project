package com.example.planit.calendar.repository;

import com.example.planit.calendar.entity.Calendar;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface CalendarRepository extends JpaRepository<Calendar, Integer> {

    // 시간 겹침 체크: start < otherEnd && end > otherStart
    @Query("SELECT COUNT(c) FROM Calendar c " +
           "WHERE c.scheduleStart < :end " +
           "AND   c.scheduleEnd   > :start")
    int countOver(@Param("start") LocalDateTime start,
                  @Param("end") LocalDateTime end);

    // 특정 계정의 일정 목록 조회 (시작 시간 오름차순)
    List<Calendar> findByAccountIdOrderByScheduleStartAsc(String accountId);
}