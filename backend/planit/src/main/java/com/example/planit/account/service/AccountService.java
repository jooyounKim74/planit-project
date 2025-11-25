package com.example.planit.account.service;

import com.example.planit.account.dto.AccountDTO;
import com.example.planit.account.dto.AccountUpdateRequest;
import com.example.planit.account.entity.Account;
import com.example.planit.account.repository.AccountRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Optional;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class AccountService {

    private final AccountRepository accountRepository;

    // YYYYMMDD 형식 검증용 패턴
    private static final Pattern BIRTH_PATTERN = Pattern.compile("^\\d{8}$");

    // 1. 회원가입
    public AccountDTO register(AccountDTO dto) {

        // 필수값 체크
        if (dto.getAccountId() == null || dto.getAccountId().isBlank()) {
            throw new IllegalArgumentException("계정 ID는 필수 입력 값입니다.");
        }
        if (dto.getPassword() == null || dto.getPassword().isBlank()) {
            throw new IllegalArgumentException("비밀번호는 필수 입력 값입니다.");
        }
        if (dto.getEmail() == null || dto.getEmail().isBlank()) {
            throw new IllegalArgumentException("이메일은 필수 입력 값입니다.");
        }
        if (accountRepository.existsByEmail(dto.getEmail())) {
            throw new IllegalArgumentException("이미 사용 중인 이메일입니다.");
        }
        if (dto.getDisplayName() == null || dto.getDisplayName().isBlank()) {
            throw new IllegalArgumentException("이름(displayName)은 필수 입력 값입니다.");
        }

        // 생년월일 형식 검증 (있는 경우에만)
        if (dto.getBirth() != null && !dto.getBirth().isBlank()) {
            String birth = normalizeBirth(dto.getBirth());
            if (!BIRTH_PATTERN.matcher(birth).matches()) {
                throw new IllegalArgumentException("생년월일은 YYYYMMDD 형식이어야 합니다.");
            }
            dto.setBirth(birth);
        }

        Account account = Account.builder()
                .accountId(dto.getAccountId())
                .password(dto.getPassword()) // TODO: BCrypt 암호화 필요
                .email(dto.getEmail())
                .displayName(dto.getDisplayName())
                .birth(dto.getBirth())
                .status(dto.getStatus() != null ? dto.getStatus() : "ACTIVE")
                .build();

        Account saved = accountRepository.save(account);
        return toDTO(saved);
    }

    // 2. 아이디 중복 체크
    public boolean isIdAvailable(String accountId) {
        return !accountRepository.existsByAccountId(accountId);
    }

    // 3. accountId로 조회 (DTO로 반환)
    public Optional<AccountDTO> findByAccountId(String accountId) {
        return accountRepository.findByAccountId(accountId)
                .map(this::toDTO);
    }

    // 4. 로그인 (AuthController에서 사용)
    public AccountDTO login(String accountId, String password) {
        Optional<Account> opt = accountRepository.findByAccountId(accountId);
        if (opt.isEmpty()) {
            return null;
        }

        Account account = opt.get();

        // 평문 비교 (TODO: BCrypt 사용 시 변경)
        if (!account.getPassword().equals(password)) {
            return null;
        }

        // 비활성화된 계정 체크
        if (!"ACTIVE".equals(account.getStatus())) {
            return null;
        }

        return toDTO(account);
    }

    // 5. 회원정보 수정 (이메일/이름/생년월일) + 현재 비밀번호 검증
    public AccountDTO update(String accountId, AccountUpdateRequest req) {
        Account account = accountRepository.findByAccountId(accountId)
                .orElseThrow(() -> new IllegalArgumentException("계정을 찾을 수 없습니다."));

        // 비밀번호 검증
        if (req.getCurrentPassword() == null ||
                !req.getCurrentPassword().equals(account.getPassword())) {
            throw new SecurityException("비밀번호가 일치하지 않습니다.");
        }

        // 생년월일 형식 검증
        if (req.getBirth() != null && !req.getBirth().isBlank()) {
            String birth = normalizeBirth(req.getBirth());
            if (!BIRTH_PATTERN.matcher(birth).matches()) {
                throw new IllegalArgumentException("생년월일은 YYYYMMDD 형식이어야 합니다.");
            }
            account.setBirth(birth);
        }

        // 수정 가능한 필드만 변경
        account.setEmail(req.getEmail());
        account.setDisplayName(req.getDisplayName());

        Account saved = accountRepository.save(account);
        return toDTO(saved);
    }

    // 6. 회원 삭제 / 비활성화 (Soft delete) + 비밀번호 검증
    public void deleteByAccountId(String accountId, String currentPassword) {
        Account account = accountRepository.findByAccountId(accountId)
                .orElseThrow(() -> new IllegalArgumentException("계정을 찾을 수 없습니다."));

        // 비밀번호 검증
        if (currentPassword == null || !currentPassword.equals(account.getPassword())) {
            throw new SecurityException("비밀번호가 일치하지 않습니다.");
        }

        // 실제 삭제 대신 상태만 변경
        account.setStatus("INACTIVE");
        accountRepository.save(account);
    }

    // 7. 비밀번호 변경
    public void changePassword(String accountId, String currentPassword, String newPassword) {
        Account account = accountRepository.findByAccountId(accountId)
                .orElseThrow(() -> new IllegalArgumentException("계정을 찾을 수 없습니다."));

        // 현재 비밀번호 검증
        if (currentPassword == null || !currentPassword.equals(account.getPassword())) {
            throw new SecurityException("현재 비밀번호가 일치하지 않습니다.");
        }

        if (newPassword == null || newPassword.isBlank()) {
            throw new IllegalArgumentException("새 비밀번호를 입력해 주세요.");
        }

        if (newPassword.length() < 8) {
            throw new IllegalArgumentException("새 비밀번호는 8자 이상이어야 합니다.");
        }

        // 새 비밀번호가 기존 비밀번호와 동일한지 체크
        if (newPassword.equals(account.getPassword())) {
            throw new IllegalArgumentException("새 비밀번호가 기존 비밀번호와 동일합니다.");
        }

        // 실제 비밀번호 변경 (TODO: BCrypt로 암호화)
        account.setPassword(newPassword);
        accountRepository.save(account);
    }

    // 이메일 중복 체크
    public boolean existsByEmail(String email) {
        return accountRepository.existsByEmail(email);
    }

    // 엔티티 ↔ DTO 변환 헬퍼
    private AccountDTO toDTO(Account account) {
        return AccountDTO.builder()
                .accountNo(account.getAccountNo())
                .accountId(account.getAccountId())
                .password(null) // 응답에 비밀번호는 보내지 않음
                .email(account.getEmail())
                .displayName(account.getDisplayName())
                .birth(account.getBirth())
                .status(account.getStatus())
                .build();
    }

    // 생년월일 변환 유틸
    private String normalizeBirth(String birthStr) {
        if (birthStr == null || birthStr.isBlank()) {
            return null;
        }

        String cleaned = birthStr.trim().replaceAll("-", "");
        
        if (cleaned.matches("\\d{8}")) {
            return cleaned;
        }

        return birthStr; // 변환 실패 시 원본 반환 (검증에서 걸러질 것)
    }
}