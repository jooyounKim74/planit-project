package com.example.planit.calendar.repository;

import com.example.planit.calendar.entity.EventException;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface EventExceptionRepository extends JpaRepository<EventException, Integer> {

    // 해당 이벤트의 예외 날짜 목록 조회
    List<EventException> findByEventNo(Integer eventNo);

    // 특정 날짜가 이미 예외로 등록되어 있는지 확인
    boolean existsByEventNoAndExceptionDate(Integer eventNo, LocalDate exceptionDate);

    // 이벤트 삭제 시 예외도 같이 삭제
    void deleteByEventNo(Integer eventNo);
}