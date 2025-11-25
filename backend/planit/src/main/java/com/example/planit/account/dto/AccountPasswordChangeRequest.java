package com.example.planit.account.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AccountPasswordChangeRequest {

    private String currentPassword;
    private String newPassword;
}
