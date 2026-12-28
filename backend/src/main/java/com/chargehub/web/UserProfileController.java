package com.chargehub.web;

import com.chargehub.domain.AppUser;
import com.chargehub.domain.Station;
import com.chargehub.domain.StatusReport;
import com.chargehub.domain.UserFavoriteStation;
import com.chargehub.repository.AppUserRepository;
import com.chargehub.repository.StationRepository;
import com.chargehub.repository.StatusReportRepository;
import com.chargehub.repository.UserFavoriteStationRepository;
import com.chargehub.service.UserAuthService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/me")
public class UserProfileController {

    public record SyncFavoritesRequest(List<Long> stationIds) {}
    public record UpdateProfileRequest(
            String displayName,
            String savedCompareSlugs,
            String savedToolConfigJson
    ) {}

    private final UserAuthService authService;
    private final AppUserRepository userRepository;
    private final UserFavoriteStationRepository favoriteRepository;
    private final StationRepository stationRepository;
    private final StatusReportRepository reportRepository;

    public UserProfileController(
            UserAuthService authService,
            AppUserRepository userRepository,
            UserFavoriteStationRepository favoriteRepository,
            StationRepository stationRepository,
            StatusReportRepository reportRepository
    ) {
        this.authService = authService;
        this.userRepository = userRepository;
        this.favoriteRepository = favoriteRepository;
        this.stationRepository = stationRepository;
        this.reportRepository = reportRepository;
    }

    @GetMapping("/favorites")
    public Map<String, Object> getFavorites(HttpServletRequest req) {
        AppUser user = authService.requireUser(req);
        List<Long> ids = favoriteRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(UserFavoriteStation::getStationId)
                .toList();
        List<Station> stations = ids.isEmpty() ? List.of() : stationRepository.findAllById(ids);
        return Map.of("stationIds", ids, "stations", stations);
    }

    @PostMapping("/favorites/{stationId}")
    @Transactional
    public Map<String, Object> toggleFavorite(@PathVariable Long stationId, HttpServletRequest req) {
        AppUser user = authService.requireUser(req);
        var existing = favoriteRepository.findByUserIdAndStationId(user.getId(), stationId);
        boolean saved;
        if (existing.isPresent()) {
            favoriteRepository.deleteByUserIdAndStationId(user.getId(), stationId);
            saved = false;
        } else {
            UserFavoriteStation fav = new UserFavoriteStation();
            fav.setUserId(user.getId());
            fav.setStationId(stationId);
            favoriteRepository.save(fav);
            saved = true;
        }
        return Map.of("stationId", stationId, "saved", saved);
    }

    @PostMapping("/favorites/sync")
    @Transactional
    public Map<String, Object> syncFavorites(@RequestBody SyncFavoritesRequest body, HttpServletRequest req) {
        AppUser user = authService.requireUser(req);
        if (body != null && body.stationIds() != null) {
            for (Long sid : body.stationIds()) {
                if (sid == null) continue;
                if (favoriteRepository.findByUserIdAndStationId(user.getId(), sid).isEmpty()) {
                    UserFavoriteStation fav = new UserFavoriteStation();
                    fav.setUserId(user.getId());
                    fav.setStationId(sid);
                    favoriteRepository.save(fav);
                }
            }
        }
        return getFavorites(req);
    }

    @GetMapping("/reports")
    public List<Map<String, Object>> myReports(HttpServletRequest req) {
        AppUser user = authService.requireUser(req);
        List<StatusReport> reports = reportRepository.findTop30ByUserIdOrderByCreatedAtDesc(user.getId());
        return reports.stream().map(r -> {
            String stationName = stationRepository.findById(r.getStationId())
                    .map(Station::getName)
                    .orElse("Trạm #" + r.getStationId());
            return Map.<String, Object>of(
                    "id", r.getId(),
                    "stationId", r.getStationId(),
                    "stationName", stationName,
                    "reportedStatus", r.getReportedStatus(),
                    "note", r.getNote() != null ? r.getNote() : "",
                    "createdAt", r.getCreatedAt()
            );
        }).toList();
    }

    @PutMapping("/profile")
    @Transactional
    public AppUser updateProfile(@RequestBody UpdateProfileRequest body, HttpServletRequest req) {
        AppUser user = authService.requireUser(req);
        if (body.displayName() != null && !body.displayName().isBlank()) {
            user.setDisplayName(body.displayName().trim());
        }
        if (body.savedCompareSlugs() != null) {
            user.setSavedCompareSlugs(body.savedCompareSlugs());
        }
        if (body.savedToolConfigJson() != null) {
            user.setSavedToolConfigJson(body.savedToolConfigJson());
        }
        return userRepository.save(user);
    }
}
