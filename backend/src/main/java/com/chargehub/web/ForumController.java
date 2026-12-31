package com.chargehub.web;

import com.chargehub.domain.AppUser;
import com.chargehub.domain.DirectMessage;
import com.chargehub.domain.ForumComment;
import com.chargehub.domain.ForumPost;
import com.chargehub.repository.AppUserRepository;
import com.chargehub.repository.DirectMessageRepository;
import com.chargehub.repository.ForumCommentRepository;
import com.chargehub.repository.ForumPostRepository;
import com.chargehub.service.RateLimitService;
import com.chargehub.service.UserAuthService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/forum")
public class ForumController {

    public record CreatePostRequest(String title, String content, String category) {}
    public record CreateCommentRequest(String content) {}
    public record SendMessageRequest(Long recipientId, String content) {}
    public record MemberSummary(Long id, String displayName) {}
    public record ConversationSummary(Long partnerId, String partnerName, String lastMessage, Instant lastAt) {}

    private static final Set<String> ALLOWED_CATEGORIES = Set.of(
            "KINH_NGHIEM", "DANH_GIA_XE", "HOI_DAP", "TRAM_SAC", "HANH_TRINH"
    );

    private final ForumPostRepository postRepository;
    private final ForumCommentRepository commentRepository;
    private final DirectMessageRepository messageRepository;
    private final AppUserRepository userRepository;
    private final UserAuthService authService;
    private final RateLimitService rateLimitService;

    public ForumController(
            ForumPostRepository postRepository,
            ForumCommentRepository commentRepository,
            DirectMessageRepository messageRepository,
            AppUserRepository userRepository,
            UserAuthService authService,
            RateLimitService rateLimitService
    ) {
        this.postRepository = postRepository;
        this.commentRepository = commentRepository;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
        this.authService = authService;
        this.rateLimitService = rateLimitService;
    }

    @GetMapping("/posts")
    public List<ForumPost> listPosts(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q
    ) {
        List<ForumPost> posts = (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category))
                ? postRepository.findByCategoryOrderByCreatedAtDesc(category.trim().toUpperCase())
                : postRepository.findAllByOrderByCreatedAtDesc();

        if (q == null || q.isBlank()) return posts;
        String lower = q.trim().toLowerCase();
        return posts.stream()
                .filter(p -> p.getTitle().toLowerCase().contains(lower)
                        || p.getContent().toLowerCase().contains(lower)
                        || p.getAuthorName().toLowerCase().contains(lower))
                .toList();
    }

    @GetMapping("/posts/{id}")
    public Map<String, Object> getPostDetail(@PathVariable Long id) {
        ForumPost post = postRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy bài viết."));
        List<ForumComment> comments = commentRepository.findByPostIdOrderByCreatedAtAsc(id);
        return Map.of("post", post, "comments", comments);
    }

    @PostMapping("/posts")
    public ForumPost createPost(@RequestBody CreatePostRequest req, HttpServletRequest httpReq) {
        AppUser user = authService.requireUser(httpReq);
        rateLimitService.checkLimit("forum_post:" + user.getId(), 10, 300);

        String title = req.title() == null ? "" : req.title().trim();
        String content = req.content() == null ? "" : req.content().trim();
        if (title.length() < 5 || content.length() < 10) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tiêu đề tối thiểu 5 ký tự và nội dung tối thiểu 10 ký tự.");
        }
        String cat = req.category() == null ? "KINH_NGHIEM" : req.category().trim().toUpperCase();
        if (!ALLOWED_CATEGORIES.contains(cat)) cat = "KINH_NGHIEM";

        ForumPost post = new ForumPost();
        post.setTitle(title);
        post.setContent(content);
        post.setCategory(cat);
        post.setAuthorId(user.getId());
        post.setAuthorName(user.getDisplayName());
        post.setCreatedAt(Instant.now());
        return postRepository.save(post);
    }

    @PostMapping("/posts/{id}/like")
    public ForumPost likePost(@PathVariable Long id, HttpServletRequest httpReq) {
        authService.requireUser(httpReq);
        ForumPost post = postRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy bài viết."));
        post.setLikeCount(post.getLikeCount() + 1);
        return postRepository.save(post);
    }

    @PostMapping("/posts/{id}/comments")
    public ForumComment addComment(
            @PathVariable Long id,
            @RequestBody CreateCommentRequest req,
            HttpServletRequest httpReq
    ) {
        AppUser user = authService.requireUser(httpReq);
        rateLimitService.checkLimit("forum_comment:" + user.getId(), 20, 300);

        ForumPost post = postRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy bài viết."));

        String content = req.content() == null ? "" : req.content().trim();
        if (content.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nội dung bình luận không được để trống.");
        }

        ForumComment comment = new ForumComment();
        comment.setPostId(id);
        comment.setAuthorId(user.getId());
        comment.setAuthorName(user.getDisplayName());
        comment.setContent(content);
        comment.setCreatedAt(Instant.now());
        ForumComment saved = commentRepository.save(comment);

        post.setCommentCount(post.getCommentCount() + 1);
        postRepository.save(post);
        return saved;
    }

    @GetMapping("/members")
    public List<MemberSummary> listMembers(HttpServletRequest httpReq) {
        AppUser me = authService.requireUser(httpReq);
        return userRepository.findAll().stream()
                .filter(u -> !Objects.equals(u.getId(), me.getId()))
                .map(u -> new MemberSummary(u.getId(), u.getDisplayName()))
                .toList();
    }

    @GetMapping("/messages")
    public List<ConversationSummary> listConversations(HttpServletRequest httpReq) {
        AppUser me = authService.requireUser(httpReq);
        List<DirectMessage> all = messageRepository.findBySenderIdOrRecipientIdOrderByCreatedAtDesc(me.getId(), me.getId());
        Map<Long, ConversationSummary> grouped = new LinkedHashMap<>();
        for (DirectMessage m : all) {
            boolean iAmSender = Objects.equals(m.getSenderId(), me.getId());
            Long partnerId = iAmSender ? m.getRecipientId() : m.getSenderId();
            String partnerName = iAmSender ? m.getRecipientName() : m.getSenderName();
            grouped.putIfAbsent(partnerId, new ConversationSummary(partnerId, partnerName, m.getContent(), m.getCreatedAt()));
        }
        return new ArrayList<>(grouped.values());
    }

    @GetMapping("/messages/{partnerId}")
    public List<DirectMessage> getConversation(@PathVariable Long partnerId, HttpServletRequest httpReq) {
        AppUser me = authService.requireUser(httpReq);
        return messageRepository.findConversation(me.getId(), partnerId);
    }

    @PostMapping("/messages")
    public DirectMessage sendMessage(@RequestBody SendMessageRequest req, HttpServletRequest httpReq) {
        AppUser me = authService.requireUser(httpReq);
        rateLimitService.checkLimit("forum_dm:" + me.getId(), 30, 300);

        if (req.recipientId() == null || Objects.equals(req.recipientId(), me.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Người nhận không hợp lệ.");
        }
        String content = req.content() == null ? "" : req.content().trim();
        if (content.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nội dung tin nhắn không được để trống.");
        }

        AppUser recipient = userRepository.findById(req.recipientId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy người nhận."));

        DirectMessage dm = new DirectMessage();
        dm.setSenderId(me.getId());
        dm.setSenderName(me.getDisplayName());
        dm.setRecipientId(recipient.getId());
        dm.setRecipientName(recipient.getDisplayName());
        dm.setContent(content);
        dm.setCreatedAt(Instant.now());
        return messageRepository.save(dm);
    }
}
