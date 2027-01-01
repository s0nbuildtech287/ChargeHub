package com.chargehub.web;

import com.chargehub.repository.EvModelRepository;
import com.chargehub.repository.StationRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    public record ChatMessageDto(String role, String content) {}
    public record ChatRequest(String message, List<ChatMessageDto> history) {}

    private final StationRepository stationRepository;
    private final EvModelRepository modelRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public ChatController(StationRepository stationRepository, EvModelRepository modelRepository) {
        this.stationRepository = stationRepository;
        this.modelRepository = modelRepository;
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        boolean hasGemini = hasText(System.getenv("GEMINI_API_KEY"));
        boolean hasOpenAi = hasText(System.getenv("OPENAI_API_KEY"));
        return Map.of(
                "hasApiKey", hasGemini || hasOpenAi,
                "provider", hasGemini ? "GEMINI" : (hasOpenAi ? "OPENAI" : "LOCAL_FALLBACK")
        );
    }

    @PostMapping
    public Map<String, Object> chat(@RequestBody ChatRequest req) {
        String userMessage = req.message() == null ? "" : req.message().trim();
        if (userMessage.isEmpty()) {
            return Map.of("reply", "Bạn hãy nhập câu hỏi về trạm sạc hoặc xe điện VinFast nhé!", "hasApiKey", false, "mode", "LOCAL_FALLBACK");
        }

        String geminiKey = System.getenv("GEMINI_API_KEY");
        if (hasText(geminiKey)) {
            String aiReply = callGemini(geminiKey, userMessage);
            if (aiReply != null) {
                return Map.of("reply", aiReply, "hasApiKey", true, "mode", "GEMINI");
            }
        }

        String openAiKey = System.getenv("OPENAI_API_KEY");
        if (hasText(openAiKey)) {
            String aiReply = callOpenAi(openAiKey, userMessage);
            if (aiReply != null) {
                return Map.of("reply", aiReply, "hasApiKey", true, "mode", "OPENAI");
            }
        }

        return Map.of(
                "reply", buildLocalFallbackReply(userMessage),
                "hasApiKey", false,
                "mode", "LOCAL_FALLBACK"
        );
    }

    private String callGemini(String apiKey, String prompt) {
        try {
            String systemContext = "Bạn là Trợ lý AI của ChargeHub Việt Nam (nền tảng tra cứu trạm sạc V-Green, tủ đổi pin, trạm sạc xe máy điện và danh mục ô tô/xe máy điện VinFast). Trả lời ngắn gọn, thân thiện bằng tiếng Việt. Trình bày gọn gàng bằng gạch đầu dòng ngắn, hạn chế dùng ký tự markdown ** hoặc * rườm rà.";
            Map<String, Object> body = Map.of(
                    "contents", List.of(Map.of(
                            "parts", List.of(Map.of("text", systemContext + "\n\nNgười dùng: " + prompt))
                    ))
            );
            String json = objectMapper.writeValueAsString(body);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + apiKey))
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(20))
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() == 200) {
                JsonNode root = objectMapper.readTree(res.body());
                JsonNode textNode = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
                if (!textNode.isMissingNode() && !textNode.asText().isBlank()) {
                    return textNode.asText().trim();
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private String callOpenAi(String apiKey, String prompt) {
        try {
            Map<String, Object> body = Map.of(
                    "model", "gpt-4o-mini",
                    "messages", List.of(
                            Map.of("role", "system", "content", "Bạn là Trợ lý AI của ChargeHub Việt Nam (trạm sạc, tủ đổi pin và xe điện VinFast). Trả lời ngắn gọn, rõ ràng bằng tiếng Việt."),
                            Map.of("role", "user", "content", prompt)
                    )
            );
            String json = objectMapper.writeValueAsString(body);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.openai.com/v1/chat/completions"))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + apiKey)
                    .timeout(Duration.ofSeconds(20))
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() == 200) {
                JsonNode root = objectMapper.readTree(res.body());
                JsonNode content = root.path("choices").path(0).path("message").path("content");
                if (!content.isMissingNode() && !content.asText().isBlank()) {
                    return content.asText().trim();
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private String buildLocalFallbackReply(String raw) {
        String q = raw.toLowerCase(Locale.ROOT);
        long stationCount = stationRepository.count();
        long modelCount = modelRepository.count();

        if (q.contains("trạm") || q.contains("gần") || q.contains("sạc") || q.contains("đổi pin")) {
            return String.format(
                    "Hiện ChargeHub đang có %,d điểm sạc & tủ đổi pin trên toàn quốc. Bạn hãy mở tab **Trạm sạc** (/stations), bật nút **Gần tôi** để tìm trong bán kính 1–10 km, hoặc chọn lọc riêng **Trạm sạc ô tô**, **Trạm sạc xe máy điện (VinFast / Tư nhân)** và **Tủ đổi pin** nhé!",
                    stationCount
            );
        }
        if (q.contains("so sánh") || q.contains("vf 5") || q.contains("vf 6") || q.contains("vf 3") || q.contains("vf 7") || q.contains("vf 8") || q.contains("vf 9")) {
            return "Bạn có thể vào tab **Xe điện** (/vehicles) hoặc **So sánh** (/compare) để đặt cạnh nhau tối đa 3 mẫu xe VinFast (từ VF 3, VF 5, VF 6, VF 7, VF 8, VF 9 đến dòng Green) về tầm chạy, dung lượng pin, công suất sạc và giá tham khảo.";
        }
        if (q.contains("xe máy") || q.contains("evo") || q.contains("klara") || q.contains("feliz") || q.contains("motio") || q.contains("xa nhất")) {
            return "Trong nhóm xe máy điện VinFast, dòng **Evo Grand / Max (2 pin)** và **Vero X (2 pin)** có tầm hoạt động lên tới **262 km/lần sạc**; dòng **Evo200** đạt ~203–205 km, còn **Feliz S / Vento Neo** đạt ~194–198 km. Bạn xem đầy đủ ảnh & thông số ở tab **Xe điện** nhé!";
        }
        if (q.contains("chi phí") || q.contains("xăng") || q.contains("tiền")) {
            return "Bạn vào tab **Công cụ** (/tools) để ước tính chi phí sạc theo số km/ngày, so sánh trực tiếp chi phí xe điện vs xe xăng và tính thời gian sạc theo từng loại trụ DC/AC.";
        }
        if (q.contains("diễn đàn") || q.contains("nhắn tin") || q.contains("đăng bài")) {
            return "Bạn có thể vào tab **Diễn đàn** (/forum) để đăng bài hỏi đáp, chia sẻ kinh nghiệm sạc, bình luận và gửi tin nhắn trực tiếp cho các tài xế khác trong cộng đồng.";
        }

        return String.format(
                "Chào bạn! Tôi là Trợ lý ChargeHub (đang chạy chế độ nội bộ vì chưa gắn API key AI). Hiện hệ thống có %,d trạm sạc/đổi pin và %,d mẫu xe điện. Bạn có thể hỏi tôi về **tìm trạm gần tôi**, **xe máy điện VinFast chạy xa nhất**, **so sánh VF 5 vs VF 6**, hoặc **tính chi phí sạc**!",
                stationCount, modelCount
        );
    }

    private boolean hasText(String s) {
        return s != null && !s.isBlank();
    }
}
