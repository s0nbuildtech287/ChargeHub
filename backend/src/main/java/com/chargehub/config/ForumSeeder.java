package com.chargehub.config;

import com.chargehub.domain.AppUser;
import com.chargehub.domain.ForumComment;
import com.chargehub.domain.ForumPost;
import com.chargehub.repository.AppUserRepository;
import com.chargehub.repository.ForumCommentRepository;
import com.chargehub.repository.ForumPostRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Component
public class ForumSeeder implements CommandLineRunner {

    private final ForumPostRepository postRepository;
    private final ForumCommentRepository commentRepository;
    private final AppUserRepository userRepository;

    public ForumSeeder(
            ForumPostRepository postRepository,
            ForumCommentRepository commentRepository,
            AppUserRepository userRepository
    ) {
        this.postRepository = postRepository;
        this.commentRepository = commentRepository;
        this.userRepository = userRepository;
    }

    @Override
    public void run(String... args) {
        if (postRepository.count() > 0) return;

        AppUser minh = userRepository.findByEmailIgnoreCase("minh.driver@chargehub.vn").orElseGet(() -> {
            AppUser u = new AppUser();
            u.setEmail("minh.driver@chargehub.vn");
            u.setDisplayName("Minh Tuấn (VF 5)");
            u.setPasswordHash("seeded-demo-account");
            u.setRole(AppUser.Role.DRIVER);
            return userRepository.save(u);
        });

        AppUser hung = userRepository.findByEmailIgnoreCase("hung.scooter@chargehub.vn").orElseGet(() -> {
            AppUser u = new AppUser();
            u.setEmail("hung.scooter@chargehub.vn");
            u.setDisplayName("Hùng Xanh SM 2B");
            u.setPasswordHash("seeded-demo-account");
            u.setRole(AppUser.Role.DRIVER);
            return userRepository.save(u);
        });

        Instant now = Instant.now();

        ForumPost p1 = new ForumPost();
        p1.setTitle("Kinh nghiệm sạc VF 5 chạy dịch vụ sao cho tối ưu thời gian và chi phí?");
        p1.setContent("Mình mới nhận VF 5 chạy khu vực Hà Nội. Thường canh sạc lúc 12h trưa ở trụ 60kW từ 25% lên 80% chỉ mất khoảng 25 phút, vừa kịp ăn trưa. Anh em hay sạc khung giờ nào ít phải xếp hàng nhất?");
        p1.setCategory("KINH_NGHIEM");
        p1.setAuthorId(minh.getId());
        p1.setAuthorName(minh.getDisplayName());
        p1.setLikeCount(18);
        p1.setCommentCount(2);
        p1.setCreatedAt(now.minus(16, ChronoUnit.HOURS));
        p1 = postRepository.save(p1);

        ForumComment c1 = new ForumComment();
        c1.setPostId(p1.getId());
        c1.setAuthorId(hung.getId());
        c1.setAuthorName(hung.getDisplayName());
        c1.setContent("Khu Linh Đàm và Tây Mỗ buổi sáng trước 9h hoặc sau 21h rất thoáng, ít phải chờ trụ 60kW nhé bác.");
        c1.setCreatedAt(now.minus(14, ChronoUnit.HOURS));
        commentRepository.save(c1);

        ForumComment c2 = new ForumComment();
        c2.setPostId(p1.getId());
        c2.setAuthorId(minh.getId());
        c2.setAuthorName(minh.getDisplayName());
        c2.setContent("Cảm ơn bác, để mai mình thử ghé điểm Tây Mỗ xem sao!");
        c2.setCreatedAt(now.minus(12, ChronoUnit.HOURS));
        commentRepository.save(c2);

        ForumPost p2 = new ForumPost();
        p2.setTitle("Review nhanh VinFast Evo Grand bản 2 pin sau 1.000 km đi phố");
        p2.setContent("Cốp 35 lít để vừa 2 mũ nửa đầu + áo mưa rất thoải mái. Lắp 2 pin LFP đi thực tế nội thành được tầm 220–240 km mới phải sạc lại, cực hợp cho ai lười cắm sạc mỗi ngày.");
        p2.setCategory("DANH_GIA_XE");
        p2.setAuthorId(hung.getId());
        p2.setAuthorName(hung.getDisplayName());
        p2.setLikeCount(24);
        p2.setCommentCount(1);
        p2.setCreatedAt(now.minus(8, ChronoUnit.HOURS));
        p2 = postRepository.save(p2);

        ForumComment c3 = new ForumComment();
        c3.setPostId(p2.getId());
        c3.setAuthorId(minh.getId());
        c3.setAuthorName(minh.getDisplayName());
        c3.setContent("Bản 2 pin có nặng đuôi hơn nhiều không bác? Mình đang tính mua thêm cho vợ đi làm.");
        c3.setCreatedAt(now.minus(6, ChronoUnit.HOURS));
        commentRepository.save(c3);

        ForumPost p3 = new ForumPost();
        p3.setTitle("Chia sẻ các trạm nghỉ sạc xe máy điện 24/7 có võng nằm ở Hà Nội");
        p3.setContent("Mình hay ghé 396 Kim Giang (Cầu Dậu), 820 Đường Láng (Doctor Pin) và 146 Nguyễn Chính. Có trà đá, wifi và aptomat riêng từng ổ khá an tâm. Anh em biết thêm điểm nào mới thì bình luận hoặc nhắn tin mình cập nhật lên bản đồ nhé!");
        p3.setCategory("TRAM_SAC");
        p3.setAuthorId(hung.getId());
        p3.setAuthorName(hung.getDisplayName());
        p3.setLikeCount(31);
        p3.setCommentCount(0);
        p3.setCreatedAt(now.minus(3, ChronoUnit.HOURS));
        postRepository.save(p3);

        ForumPost p4 = new ForumPost();
        p4.setTitle("Hỏi đáp: Đi cao tốc Hà Nội - Hải Phòng bằng VF 6 Plus cần lưu ý gì?");
        p4.setContent("Cuối tuần nhà mình định chạy xuống Hải Phòng chơi bằng VF 6 Plus. Nhờ các bác gợi ý điểm sạc nhanh dọc tuyến hoặc ở trung tâm Hải Phòng ổn định nhất.");
        p4.setCategory("HOI_DAP");
        p4.setAuthorId(minh.getId());
        p4.setAuthorName(minh.getDisplayName());
        p4.setLikeCount(9);
        p4.setCommentCount(0);
        p4.setCreatedAt(now.minus(45, ChronoUnit.MINUTES));
        postRepository.save(p4);
    }
}
