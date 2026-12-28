package com.chargehub.service;

import com.chargehub.domain.EvModel;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:chargehub_vehicle_test;DB_CLOSE_DELAY=-1",
        "chargehub.osm.sync-on-startup=false"
})
class VehicleServiceTest {

    @Autowired
    private VehicleService vehicleService;

    @Test
    void catalogShouldContainVerifiedCarsAndScooters() {
        List<EvModel> all = vehicleService.listModels("ALL", "ALL", null, null);
        assertTrue(all.size() >= 10);

        List<EvModel> scooters = vehicleService.listModels("SCOOTER", "ALL", null, null);
        assertTrue(scooters.stream().anyMatch(m -> "dat-bike-quantum-s".equals(m.getSlug())));

        List<EvModel> compared = vehicleService.compareModels(List.of("vf-5", "byd-dolphin"));
        assertEquals(2, compared.size());

        VehicleService.VehicleDetailResponse vf5 = vehicleService.getModelDetail("vf-5");
        assertEquals("VinFast VF 5", vf5.model().getName());
        assertFalse(vf5.model().getVariants().isEmpty());
        assertNotNull(vf5.model().getVariants().get(0).getSourceUrl());
    }
}
