package com.example.planit.calendar.repository;

import com.example.planit.calendar.entity.Repeat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RepeatRepository extends JpaRepository<Repeat, Integer> {

    //특정 이벤트의 반복 규칙 조회
    Optional<Repeat> findByEventNo(Integer eventNo);

    //특정 이벤트의 반복 규칙 삭제
    void deleteByEventNo(Integer eventNo);
}