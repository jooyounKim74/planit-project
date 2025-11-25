package com.example.planit.account.controller;

import com.example.planit.account.dto.AccountDTO;
import com.example.planit.account.service.AccountService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:5173")
public class AuthController {

    private final AccountService accountService;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> req) {

        // 프론트에서 userId로 보내든 accountId로 보내든 둘 다 지원
        String accountId = req.getOrDefault("accountId", req.get("userId"));
        String password = req.get("password");

        if (accountId == null || password == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "accountId(userId)와 password가 필요합니다."));
        }

        AccountDTO user = accountService.login(accountId, password);

        if (user == null) {
            return ResponseEntity.status(401)
                    .body(Map.of("message", "아이디 또는 비밀번호가 올바르지 않습니다."));
        }

        return ResponseEntity.ok(user);
    }
}
