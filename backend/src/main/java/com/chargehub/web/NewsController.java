package com.chargehub.web;

import com.chargehub.domain.StationNewsLead;
import com.chargehub.repository.StationNewsLeadRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/news")
public class NewsController {

    private final StationNewsLeadRepository leadRepository;

    public NewsController(StationNewsLeadRepository leadRepository) {
        this.leadRepository = leadRepository;
    }

    @GetMapping
    public List<StationNewsLead> listPublicNews(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q
    ) {
        List<StationNewsLead> approved = leadRepository.findTop25ByStatusOrderByCreatedAtDesc(StationNewsLead.LeadStatus.APPROVED);
        List<StationNewsLead> base = approved.isEmpty()
                ? leadRepository.findTop25ByStatusOrderByCreatedAtDesc(StationNewsLead.LeadStatus.PENDING)
                : approved;

        return base.stream()
                .filter(n -> category == null || category.isBlank() || "ALL".equalsIgnoreCase(category)
                        || category.equalsIgnoreCase(n.getCategory()))
                .filter(n -> {
                    if (q == null || q.isBlank()) return true;
                    String lower = q.toLowerCase();
                    return n.getTitle().toLowerCase().contains(lower)
                            || (n.getDetectedPlace() != null && n.getDetectedPlace().toLowerCase().contains(lower))
                            || (n.getPublisher() != null && n.getPublisher().toLowerCase().contains(lower));
                })
                .toList();
    }
}
