package com.chargehub.web;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;

@RestController
@RequestMapping("/api/voice")
public class VoiceController {

    public record VoiceParseRequest(String transcript) {}

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(8))
            .build();

    @GetMapping("/tts")
    public ResponseEntity<byte[]> tts(
            @RequestParam String text,
            @RequestParam(defaultValue = "Hải Đăng") String voice
    ) {
        String clean = text == null ? "" : text.trim();
        if (clean.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        try {
            String url = "http://127.0.0.1:8091/tts?text="
                    + URLEncoder.encode(clean, StandardCharsets.UTF_8)
                    + "&voice="
                    + URLEncoder.encode(voice, StandardCharsets.UTF_8);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(15))
                    .GET()
                    .build();
            HttpResponse<byte[]> res = httpClient.send(req, HttpResponse.BodyHandlers.ofByteArray());
            if (res.statusCode() == 200 && res.body() != null && res.body().length > 100) {
                return ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_TYPE, "audio/wav")
                        .body(res.body());
            }
        } catch (Exception ignored) {
        }
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).build();
    }

    @PostMapping("/parse")
    public Map<String, Object> parse(@RequestBody VoiceParseRequest req) {
        String transcript = req.transcript() == null ? "" : req.transcript().trim();
        if (transcript.isEmpty()) {
            return Map.of("rawTranscript", "", "mode", "LOCAL");
        }

        String geminiKey = System.getenv("GEMINI_API_KEY");
        if (geminiKey != null && !geminiKey.isBlank()) {
            Map<String, Object> aiResult = callGeminiIntent(geminiKey, transcript);
            if (aiResult != null) {
                aiResult.put("rawTranscript", transcript);
                aiResult.put("mode", "GEMINI");
                return aiResult;
            }
        }

        Map<String, Object> fallback = parseLocally(transcript);
        fallback.put("rawTranscript", transcript);
        fallback.put("mode", "LOCAL");
        return fallback;
    }

    private Map<String, Object> callGeminiIntent(String apiKey, String transcript) {
        try {
            String instruction = """
                    Bạn là bộ phân tích câu lệnh tìm kiếm trạm sạc xe điện tại Việt Nam.
                    Hãy phân tích câu nói tiếng Việt và trả về DUY NHẤT 1 JSON object hợp lệ với các trường sau (không giải thích thêm):
                    {
                      "serviceFilter": "CHARGING_CAR" | "CHARGING_SCOOTER" | "BATTERY_SWAP" | null,
                      "city": "Hanoi" | "HCMC" | "Da Nang" | "Hai Phong" | "Can Tho" | "Nam Dinh" | "ALL" | null,
                      "nearby": boolean,
                      "radiusKm": 1 | 3 | 5 | 10 | null,
                      "autoRoute": boolean,
                      "query": string | null
                    }
                    Quy tắc:
                    - Nếu nhắc tới ô tô / xe hơi / VF3..VF9 -> "CHARGING_CAR".
                    - Nếu nhắc tới xe máy / xe 2 bánh -> "CHARGING_SCOOTER".
                    - Nếu nhắc tới đổi pin / tủ đổi pin -> "BATTERY_SWAP".
                    - "query" CHỈ chứa tên đường, khu vực, quận/huyện, địa danh hoặc tên trạm cốt lõi (VD: "tìm trạm sạc linh đàm cho tao" -> "query": "Linh Đàm"; "tìm trạm sạc gần đây" -> "query": null, "nearby": true).
                    - Bỏ toàn bộ từ đệm như "cho tao", "cho mình", "giúp tôi", "nhé", "với", "tìm trạm sạc", "ở đâu".
                    """;

            Map<String, Object> body = Map.of(
                    "contents", List.of(Map.of(
                            "parts", List.of(Map.of("text", instruction + "\nCâu nói: \"" + transcript + "\""))
                    )),
                    "generationConfig", Map.of(
                            "responseMimeType", "application/json",
                            "temperature", 0.1
                    )
            );
            String json = objectMapper.writeValueAsString(body);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" + apiKey))
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(10))
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() == 200) {
                JsonNode root = objectMapper.readTree(res.body());
                String text = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
                if (!text.isBlank()) {
                    // Strip markdown code fences if any
                    String cleanJson = text.replaceAll("(?s)```json|```", "").trim();
                    JsonNode parsed = objectMapper.readTree(cleanJson);
                    Map<String, Object> out = new LinkedHashMap<>();
                    if (!parsed.path("serviceFilter").isMissingNode() && !parsed.path("serviceFilter").isNull()) {
                        out.put("serviceFilter", parsed.path("serviceFilter").asText());
                    }
                    if (!parsed.path("city").isMissingNode() && !parsed.path("city").isNull()) {
                        out.put("city", parsed.path("city").asText());
                    }
                    out.put("nearby", parsed.path("nearby").asBoolean(false));
                    if (!parsed.path("radiusKm").isMissingNode() && !parsed.path("radiusKm").isNull()) {
                        out.put("radiusKm", parsed.path("radiusKm").asInt());
                    }
                    out.put("autoRoute", parsed.path("autoRoute").asBoolean(false));
                    if (!parsed.path("query").isMissingNode() && !parsed.path("query").isNull()) {
                        String q = parsed.path("query").asText("").trim();
                        if (!q.isEmpty()) out.put("query", q);
                    }
                    return out;
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private Map<String, Object> parseLocally(String transcript) {
        String lower = transcript.toLowerCase(Locale.ROOT).trim();
        Map<String, Object> out = new LinkedHashMap<>();

        if (lower.matches(".*(đổi pin|tủ đổi pin|thay pin).*")) {
            out.put("serviceFilter", "BATTERY_SWAP");
        } else if (lower.matches(".*(xe máy|xe hai bánh|xe 2 bánh).*")) {
            out.put("serviceFilter", "CHARGING_SCOOTER");
        } else if (lower.matches(".*(ô tô|xe hơi|xe con|vf\\s?[356789e]).*")) {
            out.put("serviceFilter", "CHARGING_CAR");
        }

        if (lower.contains("hà nội")) out.put("city", "Hanoi");
        else if (lower.contains("hồ chí minh") || lower.contains("sài gòn") || lower.contains("hcm")) out.put("city", "HCMC");
        else if (lower.contains("đà nẵng")) out.put("city", "Da Nang");
        else if (lower.contains("hải phòng")) out.put("city", "Hai Phong");
        else if (lower.contains("cần thơ")) out.put("city", "Can Tho");
        else if (lower.contains("nam định")) out.put("city", "Nam Dinh");
        else if (lower.contains("toàn quốc")) out.put("city", "ALL");

        boolean nearby = lower.matches(".*(gần đây|gần tôi|gần nhất|quanh đây|xung quanh).*");
        out.put("nearby", nearby);
        out.put("autoRoute", lower.matches(".*(chỉ đường|dẫn đường|đi tới|đến trạm).*"));

        String cleaned = lower
                .replaceAll("(tìm kiếm|tìm|kiếm|cho tao|cho mình|cho tôi|giúp tôi|giùm|nhé|nha|với|đi|ạ|kiểm tra|xem|mở|ở đâu)", " ")
                .replaceAll("(trạm sạc|điểm sạc|trụ sạc|tủ đổi pin|trạm đổi pin|trạm)", " ")
                .replaceAll("(ô tô điện|ô tô|xe hơi|xe máy điện|xe máy|vinfast|v-green|v green)", " ")
                .replaceAll("(gần đây|gần tôi|gần nhất|quanh đây|xung quanh|đang hoạt động|còn trống)", " ")
                .replaceAll("(chỉ đường|dẫn đường|đi tới|đến|trên đường đi|trên đường|tại|ở|khu vực|bán kính)", " ")
                .replaceAll("(hà nội|hồ chí minh|tp\\.?\\s*hcm|sài gòn|đà nẵng|hải phòng|cần thơ|nam định|toàn quốc)", " ")
                .replaceAll("[.,!?]+", " ")
                .replaceAll("\\s+", " ")
                .trim();

        if (cleaned.length() >= 2) {
            out.put("query", cleaned);
        }
        return out;
    }
}
