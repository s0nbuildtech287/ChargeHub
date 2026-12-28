package com.chargehub.service;

import com.chargehub.domain.*;
import com.chargehub.iot.ChargerController;
import com.chargehub.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

@Service
public class ChargingService {

    public record StationSummary(
            Long id,
            String name,
            String address,
            Long pricePerKwhVnd
    ) {}

    public record VietQrResponse(
            ChargingSession session,
            String vietQrImageUrl,
            String qrContent,
            Port port,
            StationSummary station
    ) {}

    private final PortRepository portRepository;
    private final StationRepository stationRepository;
    private final ChargingSessionRepository sessionRepository;
    private final DriverWalletRepository walletRepository;
    private final TransactionRepository transactionRepository;
    private final ChargerController chargerController;

    @Value("${chargehub.vietqr.bank-bin:970422}")
    private String bankBin;

    @Value("${chargehub.vietqr.account-no:0901234567}")
    private String accountNo;

    @Value("${chargehub.vietqr.account-name:CHARGEHUB VIETNAM}")
    private String accountName;

    public ChargingService(
            PortRepository portRepository,
            StationRepository stationRepository,
            ChargingSessionRepository sessionRepository,
            DriverWalletRepository walletRepository,
            TransactionRepository transactionRepository,
            ChargerController chargerController
    ) {
        this.portRepository = portRepository;
        this.stationRepository = stationRepository;
        this.sessionRepository = sessionRepository;
        this.walletRepository = walletRepository;
        this.transactionRepository = transactionRepository;
        this.chargerController = chargerController;
    }

    public Port getPortByCode(String portCode) {
        return portRepository.findByPortCode(portCode)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy ổ sạc " + portCode));
    }

    @Transactional(readOnly = true)
    public java.util.Map<String, Object> getPortDetails(String portCode) {
        Port port = getPortByCode(portCode);
        Station station = port.getStation();
        return java.util.Map.of(
                "port", port,
                "station", java.util.Map.of(
                        "id", station.getId(),
                        "name", station.getName(),
                        "address", station.getAddress(),
                        "pricePerKwhVnd", station.getPricePerKwhVnd(),
                        "amenities", station.getAmenities() != null ? station.getAmenities() : ""
                )
        );
    }

    @Transactional
    public VietQrResponse initiateSession(String portCode, String driverPhone, long amountVnd) {
        if (amountVnd < 5000) {
            throw new IllegalArgumentException("Số tiền nạp tối thiểu là 5.000đ");
        }
        Port port = getPortByCode(portCode);
        if (port.getStatus() == Port.PortStatus.CHARGING) {
            throw new IllegalStateException("Ổ sạc đang có người sử dụng");
        }
        if (port.getStatus() == Port.PortStatus.MAINTENANCE || port.getStatus() == Port.PortStatus.FAULT) {
            throw new IllegalStateException("Ổ sạc đang bảo trì hoặc gặp sự cố");
        }

        Station station = port.getStation();
        String normalizedPhone = (driverPhone == null || driverPhone.isBlank()) ? "GUEST" : driverPhone.trim();
        String paymentRef = "CH" + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();

        ChargingSession session = new ChargingSession();
        session.setPortCode(portCode);
        session.setStationId(station.getId());
        session.setDriverPhone(normalizedPhone);
        session.setPrepaidVnd(amountVnd);
        session.setPricePerKwhVnd(station.getPricePerKwhVnd() != null ? station.getPricePerKwhVnd() : 4000L);
        session.setPaymentRef(paymentRef);
        session.setStatus(ChargingSession.SessionStatus.PENDING_PAYMENT);
        ChargingSession saved = sessionRepository.save(session);

        String qrUrl = String.format(
                "https://img.vietqr.io/image/%s-%s-compact2.png?amount=%d&addInfo=%s&accountName=%s",
                bankBin,
                accountNo,
                amountVnd,
                URLEncoder.encode(paymentRef, StandardCharsets.UTF_8),
                URLEncoder.encode(accountName, StandardCharsets.UTF_8)
        );

        StationSummary stationSummary = new StationSummary(
                station.getId(),
                station.getName(),
                station.getAddress(),
                station.getPricePerKwhVnd()
        );
        return new VietQrResponse(saved, qrUrl, paymentRef, port, stationSummary);
    }

    @Transactional
    public ChargingSession confirmPaymentAndStart(String paymentRef) {
        ChargingSession session = sessionRepository.findByPaymentRef(paymentRef)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy mã thanh toán " + paymentRef));

        if (session.getStatus() == ChargingSession.SessionStatus.ACTIVE) {
            return session;
        }
        if (session.getStatus() != ChargingSession.SessionStatus.PENDING_PAYMENT) {
            throw new IllegalStateException("Phiên sạc không ở trạng thái chờ thanh toán");
        }

        Port port = getPortByCode(session.getPortCode());
        if (port.getStatus() != Port.PortStatus.IDLE) {
            throw new IllegalStateException("Ổ sạc hiện không sẵn sàng");
        }

        session.setStatus(ChargingSession.SessionStatus.ACTIVE);
        session.setStartedAt(Instant.now());
        session.setSimulatedSocPercent(25);
        ChargingSession saved = sessionRepository.save(session);

        port.setStatus(Port.PortStatus.CHARGING);
        port.setRelayClosed(true);
        port.setSessionKwh(0.0);
        port.setCurrentWatts(260.0);
        port.setUpdatedAt(Instant.now());
        portRepository.save(port);

        TransactionRecord tx = new TransactionRecord();
        tx.setDriverPhone(session.getDriverPhone());
        tx.setSessionId(saved.getId());
        tx.setStationId(session.getStationId());
        tx.setType(TransactionRecord.TxType.VIETQR_TOPUP);
        tx.setAmountVnd(session.getPrepaidVnd());
        tx.setReferenceCode(paymentRef);
        transactionRepository.save(tx);

        chargerController.turnOn(port.getPortCode(), port.getMaxPowerWatts());
        return saved;
    }

    @Scheduled(fixedDelay = 2000)
    @Transactional
    public void tickActiveSessions() {
        List<ChargingSession> activeSessions = sessionRepository.findByStatus(ChargingSession.SessionStatus.ACTIVE);
        for (ChargingSession session : activeSessions) {
            Port port = portRepository.findByPortCode(session.getPortCode()).orElse(null);
            if (port == null) continue;

            ChargerController.TelemetryReading reading = chargerController.pollTelemetry(port.getPortCode());
            if (reading.faultDetected()) {
                finishSession(session, port, ChargingSession.SessionStatus.STOPPED_BY_HOST, Port.PortStatus.FAULT);
                continue;
            }

            double newKwh = Math.round((session.getKwhDelivered() + reading.deltaKwh()) * 1000.0) / 1000.0;
            long newSpent = Math.min(session.getPrepaidVnd(), Math.round(newKwh * session.getPricePerKwhVnd()));

            session.setKwhDelivered(newKwh);
            session.setSpentVnd(newSpent);
            session.setCurrentWatts(reading.currentWatts());
            session.setSimulatedSocPercent(reading.socPercent());

            port.setSessionKwh(newKwh);
            port.setCurrentWatts(reading.currentWatts());
            port.setUpdatedAt(Instant.now());

            if (reading.socPercent() >= 100 || reading.currentWatts() < 10.0) {
                finishSession(session, port, ChargingSession.SessionStatus.COMPLETED_FULL, Port.PortStatus.IDLE);
            } else if (newSpent >= session.getPrepaidVnd()) {
                finishSession(session, port, ChargingSession.SessionStatus.COMPLETED_BUDGET, Port.PortStatus.IDLE);
            } else {
                sessionRepository.save(session);
                portRepository.save(port);
            }
        }
    }

    @Transactional
    public ChargingSession stopSession(Long sessionId, boolean byHost) {
        ChargingSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy phiên sạc #" + sessionId));
        if (session.getStatus() != ChargingSession.SessionStatus.ACTIVE) {
            return session;
        }
        Port port = getPortByCode(session.getPortCode());
        ChargingSession.SessionStatus endStatus = byHost
                ? ChargingSession.SessionStatus.STOPPED_BY_HOST
                : ChargingSession.SessionStatus.STOPPED_BY_USER;
        return finishSession(session, port, endStatus, Port.PortStatus.IDLE);
    }

    private ChargingSession finishSession(
            ChargingSession session,
            Port port,
            ChargingSession.SessionStatus endStatus,
            Port.PortStatus nextPortStatus
    ) {
        chargerController.turnOff(port.getPortCode());

        long refund = Math.max(0L, session.getPrepaidVnd() - session.getSpentVnd());
        session.setRefundedVnd(refund);
        session.setStatus(endStatus);
        session.setCurrentWatts(0.0);
        session.setEndedAt(Instant.now());
        ChargingSession saved = sessionRepository.save(session);

        port.setStatus(nextPortStatus);
        port.setRelayClosed(false);
        port.setCurrentWatts(0.0);
        port.setUpdatedAt(Instant.now());
        portRepository.save(port);

        if (refund > 0 && !"GUEST".equals(session.getDriverPhone())) {
            DriverWallet wallet = walletRepository.findByDriverPhone(session.getDriverPhone())
                    .orElseGet(() -> {
                        DriverWallet w = new DriverWallet();
                        w.setDriverPhone(session.getDriverPhone());
                        return w;
                    });
            wallet.setBalanceVnd(wallet.getBalanceVnd() + refund);
            wallet.setUpdatedAt(Instant.now());
            walletRepository.save(wallet);

            TransactionRecord refundTx = new TransactionRecord();
            refundTx.setDriverPhone(session.getDriverPhone());
            refundTx.setSessionId(saved.getId());
            refundTx.setStationId(session.getStationId());
            refundTx.setType(TransactionRecord.TxType.REFUND_UNUSED);
            refundTx.setAmountVnd(refund);
            refundTx.setReferenceCode("RF-" + saved.getPaymentRef());
            transactionRepository.save(refundTx);
        }

        return saved;
    }

    public ChargingSession getSession(Long id) {
        return sessionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy phiên sạc #" + id));
    }

    public DriverWallet getWallet(String driverPhone) {
        return walletRepository.findByDriverPhone(driverPhone)
                .orElseGet(() -> {
                    DriverWallet w = new DriverWallet();
                    w.setDriverPhone(driverPhone);
                    w.setBalanceVnd(0L);
                    return w;
                });
    }

    @Transactional
    public Port toggleMaintenance(String portCode, boolean maintenance) {
        Port port = getPortByCode(portCode);
        if (port.getStatus() == Port.PortStatus.CHARGING) {
            sessionRepository.findFirstByPortCodeAndStatus(portCode, ChargingSession.SessionStatus.ACTIVE)
                    .ifPresent(s -> stopSession(s.getId(), true));
            port = getPortByCode(portCode);
        }
        port.setStatus(maintenance ? Port.PortStatus.MAINTENANCE : Port.PortStatus.IDLE);
        port.setRelayClosed(false);
        port.setCurrentWatts(0.0);
        port.setUpdatedAt(Instant.now());
        return portRepository.save(port);
    }
}
