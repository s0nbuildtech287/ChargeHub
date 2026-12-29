package com.chargehub.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class RouteServiceTest {

    @Test
    void decodesValhallaPolyline6Accurately() {
        RouteService service = new RouteService(new ObjectMapper());
        // Standard 2-point polyline6 sample
        List<double[]> pts = service.decodePolyline("_p~iF~ps|U_ulLnnqC", 1e5);
        assertEquals(2, pts.size());
        assertEquals(38.5, pts.get(0)[0], 0.01);
        assertEquals(-120.2, pts.get(0)[1], 0.01);
    }
}
