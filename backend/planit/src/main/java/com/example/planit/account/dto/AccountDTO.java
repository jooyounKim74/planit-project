package com.example.planit.account.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AccountDTO {

    private Long accountNo;     // PK (ACCOUNT.ACCOUNT_NO)
    private String accountId;   // ACCOUNT_ID
    private String password;    // PASSWORD (암호화 필요)
    private String email;       // EMAIL
    private String displayName; // DISPLAY_NAME
    private String birth;       // YYYYMMDD 형식 문자열
    private String status;      // ACTIVE / INACTIVE / LOCKED
}