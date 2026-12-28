# Task Plan: ChargeHub MVP

## Goal
Build **ChargeHub**, a unified EV charging map (public V-Green/third-party stations + crowdsourced driver status) and private/micro-host QR charging & billing platform, powered by a **Java 21 Spring Boot** backend and **Next.js** mobile-first frontend.

## Constraints
- Backend: Java 21 + Spring Boot + Maven (cleanly decoupled `ChargerController` interface for future MQTT/Tuya hardware).
- Frontend: Next.js + TypeScript + Tailwind + Leaflet (OpenStreetMap).
- Zero-install driver flow: scan QR -> VietQR top-up (with webhook simulator) -> live charging meter -> auto-stop.

## Phases

### Phase 1: Architecture & Alignment
**Status:** complete
- [x] Complete Grilling Round 1 & select Java 21 Spring Boot + Next.js
- [x] Write `docs/DESIGN.md`

### Phase 2: Backend Java Spring Boot & IoT Simulator
**Status:** complete
- [x] Create Maven project (`pom.xml`), JPA entities, and repositories
- [x] Implement `ChargerController` & `SimulatedChargerController`
- [x] Implement `ChargingService`, `StationService`, `OsmSyncService` & REST controllers
- [x] Write & run JUnit 5 unit tests for billing and simulator state machine

### Phase 3: Frontend Next.js (Map, QR Charge, Host Dashboard)
**Status:** complete
- [x] Scaffold Next.js app in `frontend/`
- [x] Build unified EV map (`/`) with filters, pins, and 1-tap driver reports
- [x] Build QR charging & live telemetry view (`/charge/[portCode]`)
- [x] Build Host Dashboard (`/host`) with QR generator & simulator controls

### Phase 4: Integration & Browser Verification
**Status:** complete
- [x] Start backend + frontend and verify all flows end-to-end in browser

## Next Step
MVP is live and verified. Ready for field pilot or connecting physical IoT hardware (`ChargerController` adapter).
