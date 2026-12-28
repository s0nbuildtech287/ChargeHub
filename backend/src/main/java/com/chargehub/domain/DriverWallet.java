package com.chargehub.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "driver_wallets")
public class DriverWallet {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String driverPhone;

    private long balanceVnd = 0L;
    private Instant updatedAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getDriverPhone() { return driverPhone; }
    public void setDriverPhone(String driverPhone) { this.driverPhone = driverPhone; }
    public long getBalanceVnd() { return balanceVnd; }
    public void setBalanceVnd(long balanceVnd) { this.balanceVnd = balanceVnd; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
