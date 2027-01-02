package com.chargehub.web;

import com.chargehub.domain.ChargingSession;
import com.chargehub.domain.Port;
import com.chargehub.domain.Station;
import com.chargehub.domain.StationNewsLead;
import com.chargehub.domain.TransactionRecord;
import com.chargehub.iot.ChargerController;
import com.chargehub.repository.ChargingSessionRepository;
import com.chargehub.repository.StationNewsLeadRepository;
import com.chargehub.repository.StationRepository;
import com.chargehub.repository.TransactionRepository;
import com.chargehub.service.ChargingService;
import com.chargehub.sync.DailySyncAgentService;
import com.chargehub.sync.VehicleSyncService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/host")
public class HostController {

    public record MaintenanceRequest(boolean maintenance) {}
    public record FaultRequest(boolean fault) {}
    public record ApproveLeadRequest(
            String name,
            String address,
            String city,
            Station.VehicleSupport vehicleSupport
    ) {}

    private final StationRepository stationRepository;
    private final ChargingSessionRepository sessionRepository;
    private final TransactionRepository transactionRepository;
    private final StationNewsLeadRepository leadRepository;
    private final ChargingService chargingService;
    private final ChargerController chargerController;
    private final DailySyncAgentService dailySyncAgentService;
    private final VehicleSyncService vehicleSyncService;

    public HostController(
            StationRepository stationRepository,
            ChargingSessionRepository sessionRepository,
            TransactionRepository transactionRepository,
            StationNewsLeadRepository leadRepository,
            ChargingService chargingService,
            ChargerController chargerController,
            DailySyncAgentService dailySyncAgentService,
            VehicleSyncService vehicleSyncService
    ) {
        this.stationRepository = stationRepository;
        this.sessionRepository = sessionRepository;
        this.transactionRepository = transactionRepository;
        this.leadRepository = leadRepository;
        this.chargingService = chargingService;
        this.chargerController = chargerController;
        this.dailySyncAgentService = dailySyncAgentService;
        this.vehicleSyncService = vehicleSyncService;
    }

    @GetMapping("/overview")
    public Map<String, Object> overview() {
        List<Station> chargeHubStations = stationRepository.findBySourceTypeIn(
                List.of(Station.SourceType.CHARGEHUB, Station.SourceType.COMMUNITY)
        );
        List<ChargingSession> activeSessions = sessionRepository.findByStatus(ChargingSession.SessionStatus.ACTIVE);
        List<TransactionRecord> recentTxs = transactionRepository.findTop20ByOrderByCreatedAtDesc();
        List<StationNewsLead> pendingLeads = leadRepository.findTop25ByStatusOrderByCreatedAtDesc(StationNewsLead.LeadStatus.PENDING);
        long totalRevenueVnd = recentTxs.stream()
                .filter(t -> t.getType() == TransactionRecord.TxType.VIETQR_TOPUP)
                .mapToLong(TransactionRecord::getAmountVnd)
                .sum();
        long totalRefundVnd = recentTxs.stream()
                .filter(t -> t.getType() == TransactionRecord.TxType.REFUND_UNUSED)
                .mapToLong(TransactionRecord::getAmountVnd)
                .sum();

        return Map.of(
                "stations", chargeHubStations,
                "activeSessions", activeSessions,
                "recentTransactions", recentTxs,
                "netRevenueVnd", totalRevenueVnd - totalRefundVnd,
                "newsLeads", pendingLeads,
                "agentStatus", dailySyncAgentService.getStatus()
        );
    }

    @PostMapping("/agent/scan")
    public DailySyncAgentService.AgentStatus runAgentScan() {
        return dailySyncAgentService.runDailyScanNow();
    }

    @PostMapping("/leads/{id}/approve")
    public Station approveLead(@PathVariable Long id, @RequestBody(required = false) ApproveLeadRequest req) {
        return dailySyncAgentService.approveLead(
                id,
                req != null ? req.name() : null,
                req != null ? req.address() : null,
                req != null ? req.city() : null,
                req != null ? req.vehicleSupport() : null
        );
    }

    @PostMapping("/leads/{id}/dismiss")
    public Map<String, Object> dismissLead(@PathVariable Long id) {
        dailySyncAgentService.dismissLead(id);
        return Map.of("dismissed", id);
    }

    @PostMapping("/leads/approve-all")
    public Map<String, Object> approveAllLeads() {
        return Map.of("approved", dailySyncAgentService.approveAllPendingLeads());
    }

    @PostMapping("/leads/dismiss-all")
    public Map<String, Object> dismissAllLeads() {
        return Map.of("dismissed", dailySyncAgentService.dismissAllPendingLeads());
    }

    @PostMapping("/ports/{portCode}/maintenance")
    public Port toggleMaintenance(@PathVariable String portCode, @RequestBody MaintenanceRequest req) {
        return chargingService.toggleMaintenance(portCode, req.maintenance());
    }

    @PostMapping("/ports/{portCode}/simulate-fault")
    public Map<String, Object> simulateFault(@PathVariable String portCode, @RequestBody FaultRequest req) {
        chargerController.injectFault(portCode, req.fault());
        return Map.of("portCode", portCode, "faultInjected", req.fault());
    }

    @PostMapping("/sessions/{id}/stop")
    public ChargingSession stopByHost(@PathVariable Long id) {
        return chargingService.stopSession(id, true);
    }

    @PostMapping("/vehicles/sync")
    public Map<String, Object> syncVehicles(@RequestParam(defaultValue = "false") boolean allBrands) {
        return vehicleSyncService.syncFromOpenEvData(allBrands);
    }
}
