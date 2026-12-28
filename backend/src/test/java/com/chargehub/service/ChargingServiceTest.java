package com.chargehub.service;

import com.chargehub.domain.ChargingSession;
import com.chargehub.domain.DriverWallet;
import com.chargehub.domain.Port;
import com.chargehub.domain.Station;
import com.chargehub.iot.ChargerController;
import com.chargehub.repository.PortRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:chargehub_test;DB_CLOSE_DELAY=-1",
        "chargehub.osm.sync-on-startup=false"
})
class ChargingServiceTest {

    @Autowired
    private ChargingService chargingService;

    @Autowired
    private StationService stationService;

    @Autowired
    private PortRepository portRepository;

    @Autowired
    private ChargerController chargerController;

    private String portCode1;
    private String portCode2;

    @BeforeEach
    void setUpStation() {
        Station st = stationService.createCommunityOrHostStation(
                "Test ChargeHub Spot",
                "123 Cau Giay, Hanoi",
                "Hanoi",
                21.03,
                105.79,
                Station.SourceType.CHARGEHUB,
                Station.VehicleSupport.SCOOTER,
                "Test",
                "Host",
                "0900000000",
                4000L,
                2
        );
        portCode1 = st.getPorts().get(0).getPortCode();
        portCode2 = st.getPorts().get(1).getPortCode();
    }

    @Test
    void initiateConfirmTickAndStopShouldRefundUnusedBalance() {
        ChargingService.VietQrResponse init = chargingService.initiateSession(portCode1, "0988111222", 20000L);
        assertEquals(ChargingSession.SessionStatus.PENDING_PAYMENT, init.session().getStatus());
        assertTrue(init.vietQrImageUrl().contains("20000"));

        ChargingSession active = chargingService.confirmPaymentAndStart(init.qrContent());
        assertEquals(ChargingSession.SessionStatus.ACTIVE, active.getStatus());

        Port busyPort = portRepository.findByPortCode(portCode1).orElseThrow();
        assertEquals(Port.PortStatus.CHARGING, busyPort.getStatus());
        assertTrue(busyPort.isRelayClosed());

        chargingService.tickActiveSessions();
        chargingService.tickActiveSessions();

        ChargingSession progressed = chargingService.getSession(active.getId());
        assertTrue(progressed.getKwhDelivered() > 0);
        assertTrue(progressed.getSpentVnd() > 0);

        ChargingSession stopped = chargingService.stopSession(active.getId(), false);
        assertEquals(ChargingSession.SessionStatus.STOPPED_BY_USER, stopped.getStatus());
        assertEquals(20000L - stopped.getSpentVnd(), stopped.getRefundedVnd());

        DriverWallet wallet = chargingService.getWallet("0988111222");
        assertEquals(stopped.getRefundedVnd(), wallet.getBalanceVnd());

        Port idlePort = portRepository.findByPortCode(portCode1).orElseThrow();
        assertEquals(Port.PortStatus.IDLE, idlePort.getStatus());
        assertFalse(idlePort.isRelayClosed());
    }

    @Test
    void faultInjectionStopsSessionAndMarksPortFault() {
        ChargingService.VietQrResponse init = chargingService.initiateSession(portCode2, "0988333444", 10000L);
        ChargingSession active = chargingService.confirmPaymentAndStart(init.qrContent());

        chargerController.injectFault(portCode2, true);
        chargingService.tickActiveSessions();

        ChargingSession ended = chargingService.getSession(active.getId());
        assertEquals(ChargingSession.SessionStatus.STOPPED_BY_HOST, ended.getStatus());

        Port faultPort = portRepository.findByPortCode(portCode2).orElseThrow();
        assertEquals(Port.PortStatus.FAULT, faultPort.getStatus());

        chargingService.toggleMaintenance(portCode2, false);
    }
}
