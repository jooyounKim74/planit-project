package com.example.planit.account.controller;

import com.example.planit.account.dto.AccountDTO;
import com.example.planit.account.dto.AccountUpdateRequest;
import com.example.planit.account.dto.AccountPasswordChangeRequest;
import com.example.planit.account.service.AccountService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/members") // 기존 프론트 경로 유지
@CrossOrigin(origins = "http://localhost:5173")
public class AccountController {

    private final AccountService accountService;

    // 1. 회원가입 - POST /api/members
    @PostMapping
    public ResponseEntity<?> register(@RequestBody AccountDTO dto) {
        try {
            AccountDTO saved = accountService.register(dto);
            return ResponseEntity.ok(saved);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage()); 
        } catch (Exception e) {
            return ResponseEntity
                    .internalServerError()
                    .body("회원가입 처리 중 오류가 발생했습니다.");
        }
    }

    // 2. 아이디 중복체크 - GET /api/members/check-id?accountId=xxx
    @GetMapping("/check-id")
    public Map<String, Boolean> checkId(@RequestParam("accountId") String accountId) {
        boolean available = accountService.isIdAvailable(accountId);
        return Map.of("available", available);
    }

    // 3. 회원정보 조회 - GET /api/members/{accountId}
    @GetMapping("/{accountId}")
    public ResponseEntity<?> getAccount(@PathVariable("accountId") String accountId) {
        return accountService.findByAccountId(accountId)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() ->
                        ResponseEntity.status(HttpStatus.NOT_FOUND)
                                .body("계정을 찾을 수 없습니다.")
                );
    }

    // 4. 회원정보 수정 - PUT /api/members/{accountId}
    @PutMapping("/{accountId}")
    public ResponseEntity<?> update(@PathVariable("accountId") String accountId,
                                    @RequestBody AccountUpdateRequest req) {
        try {
            AccountDTO updated = accountService.update(accountId, req);
            return ResponseEntity.ok(updated);
        } catch (SecurityException e) {
            // 비밀번호 불일치
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("비밀번호가 일치하지 않습니다.");
        } catch (IllegalArgumentException e) {
            // 계정 없음 등
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        } catch (Exception e) {
            // 그 외 오류
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("계정 수정 중 오류가 발생했습니다.");
        }
    }

    // 5. 회원삭제(비활성화) - DELETE /api/members/{accountId}
    @DeleteMapping("/{accountId}")
    public ResponseEntity<?> delete(@PathVariable("accountId") String accountId,
                                    @RequestBody Map<String, String> req) {
        try {
            String currentPassword = req.get("currentPassword");

            if (currentPassword == null || currentPassword.isBlank()) {
                return ResponseEntity.badRequest()
                        .body("계정 삭제를 위해 비밀번호가 필요합니다.");
            }

            accountService.deleteByAccountId(accountId, currentPassword);
            return ResponseEntity.ok("계정이 비활성화되었습니다.");
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("비밀번호가 일치하지 않습니다.");
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("계정 삭제 중 오류가 발생했습니다.");
        }
    }
    
    // 6. 비밀번호 변경 - PUT /api/members/{accountId}/password
    @PutMapping("/{accountId}/password")
    public ResponseEntity<?> changePassword(@PathVariable("accountId") String accountId,
                                            @RequestBody AccountPasswordChangeRequest req) {
        try {
            accountService.changePassword(
                    accountId,
                    req.getCurrentPassword(),
                    req.getNewPassword()
            );
            return ResponseEntity.ok("비밀번호가 변경되었습니다.");
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("현재 비밀번호가 일치하지 않습니다.");
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("비밀번호 변경 중 오류가 발생했습니다.");
        }
    }

}
