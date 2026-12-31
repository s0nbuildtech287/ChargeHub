package com.chargehub.config;

import com.chargehub.domain.AppUser;
import com.chargehub.service.UserAuthService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class UserSeeder implements CommandLineRunner {

    private final UserAuthService authService;

    public UserSeeder(UserAuthService authService) {
        this.authService = authService;
    }

    @Override
    public void run(String... args) {
        // 1 Admin
        authService.seedUserIfMissing("admin@chargehub.vn", "123456", "Admin ChargeHub", AppUser.Role.ADMIN);

        // 2 Charging Station Hosts
        authService.seedUserIfMissing("host1@chargehub.vn", "123456", "Chủ sạc Kim Giang", AppUser.Role.HOST);
        authService.seedUserIfMissing("host2@chargehub.vn", "123456", "Chủ sạc Chùa Láng", AppUser.Role.HOST);

        // 3 Regular Users (Drivers)
        authService.seedUserIfMissing("user1@chargehub.vn", "123456", "Nguyễn Văn An", AppUser.Role.DRIVER);
        authService.seedUserIfMissing("user2@chargehub.vn", "123456", "Trần Minh Bình", AppUser.Role.DRIVER);
        authService.seedUserIfMissing("user3@chargehub.vn", "123456", "Lê Thu Hương", AppUser.Role.DRIVER);
    }
}
