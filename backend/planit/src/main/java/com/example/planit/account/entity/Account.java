package com.example.planit.account.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "ACCOUNT")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Account {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "ACCOUNT_NO")
    private Long accountNo;

    @Column(name = "ACCOUNT_ID", length = 50, nullable = false, unique = true)
    private String accountId;

    @Column(name = "PASSWORD", length = 255, nullable = false)
    private String password;

    @Column(name = "EMAIL", length = 100, nullable = false, unique = true)
    private String email;

    @Column(name = "DISPLAY_NAME", length = 50, nullable = false)
    private String displayName;

    @Column(name = "BIRTH", length = 8)
    private String birth;   // YYYYMMDD 형식 문자열

    @Column(name = "STATUS", length = 10)
    private String status;  // ACTIVE / INACTIVE / LOCKED

    @Column(name = "CREATED_AT")
    private LocalDateTime createdAt;

    @Column(name = "UPDATED_AT")
    private LocalDateTime updatedAt;

    @PrePersist
    public void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.status == null) {
            this.status = "ACTIVE";
        }
    }

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}