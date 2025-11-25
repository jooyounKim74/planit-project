package com.example.planit.account.repository;

import com.example.planit.account.entity.Account;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AccountRepository extends JpaRepository<Account, Long> {

    // 계정 ID로 계정 조회     
    Optional<Account> findByAccountId(String accountId);

    // 계정 ID 존재 여부 확인
    boolean existsByAccountId(String accountId);

    // 이메일 존재 여부 확인
    boolean existsByEmail(String email);

    // 계정 ID로 삭제 (실제 사용 시 soft delete 권장)
    void deleteByAccountId(String accountId);
}