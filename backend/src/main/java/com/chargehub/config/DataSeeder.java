package com.chargehub.config;

import com.chargehub.service.DilabSyncService;
import com.chargehub.service.OsmSyncService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.concurrent.CompletableFuture;

@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final OsmSyncService osmSyncService;
    private final DilabSyncService dilabSyncService;

    @Value("${chargehub.osm.sync-on-startup:true}")
    private boolean syncOnStartup;

    public DataSeeder(OsmSyncService osmSyncService, DilabSyncService dilabSyncService) {
        this.osmSyncService = osmSyncService;
        this.dilabSyncService = dilabSyncService;
    }

    @Override
    public void run(String... args) {
        if (syncOnStartup) {
            CompletableFuture.runAsync(() -> {
                if (dilabSyncService.isConfigured()) {
                    int dilabCount = dilabSyncService.syncAllVietnam();
                    log.info("DiLab startup sync completed: {} stations synced.", dilabCount);
                }
                int osmCount = osmSyncService.syncVietnamStations();
                log.info("OSM startup sync completed: {} stations synced.", osmCount);
            });
        }
    }
}
