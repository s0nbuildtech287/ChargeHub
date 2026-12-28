# ChargeHub — Architecture & Design Document

## 1. Product Overview
**ChargeHub** is an Electric Mobility Ecosystem platform for EV riders and drivers in Vietnam:
1. **Ecosystem Home (`/`):** Unified search, live station counts, featured EVs, and latest EV news.
2. **Charging Network (`/stations` & `/charge/[portCode]`):** Viewport-optimized nationwide charging map (17,796+ stations across V-Green, public providers, and ChargeHub QR micro-hosts), 1-tap crowd status reports, favorites, and zero-install QR charging + VietQR billing.
3. **EV Discovery & Comparison (`/vehicles`, `/vehicles/[slug]`, `/compare`):** Verified specs and reference prices for VinFast, BYD, and Dat Bike with official source URLs and compatible station counts.
4. **EV News (`/news`):** Categorized EV news leads (`HA_TANG`, `XE_MOI`, `PIN_CONG_NGHE`, `CHINH_SACH`) linking directly to original publishers.
5. **EV Tools (`/tools`):** Electricity vs. gasoline cost comparison and charging time/cost estimator.
6. **Charging Partners (`/host`):** Protected host portal (`X-Host-Token`) for managing ChargeHub QR ports, reviewing agent news leads, and viewing live telemetry/revenue.

## 2. Backend Architecture (`backend/src/main/java/com/chargehub/`)
- `config/`: `CorsConfig` (CORS + interceptor registration), `HostAuthInterceptor` (`/api/host/**` auth guard), `DataSeeder`, `VehicleCatalogSeeder`.
- `domain/`: JPA entities (`Station`, `Port`, `StatusReport`, `ChargingSession`, `DriverWallet`, `TransactionRecord`, `StationNewsLead`, `EvBrand`, `EvModel`, `EvVariant`).
- `repository/`: Spring Data JPA repositories (including viewport bounding-box queries in `StationRepository`).
- `service/`: Core business logic (`StationService`, `ChargingService`, `VehicleService`).
- `sync/`: External data ingestion & scheduled agents (`OsmSyncService`, `DilabSyncService`, `DailySyncAgentService`).
- `iot/`: Decoupled hardware interface (`ChargerController`) and MVP simulator (`SimulatedChargerController`).
- `web/`: Thin REST controllers (`StationController`, `ChargingController`, `VehicleController`, `NewsController`, `HostAuthController`, `HostController`, `GlobalExceptionHandler`).

## 3. Frontend Architecture (`frontend/src/`)
- `app/`: Next.js App Router pages (`/`, `/stations`, `/vehicles`, `/vehicles/[slug]`, `/compare`, `/news`, `/tools`, `/charge`, `/charge/[portCode]`, `/host`).
- `components/`:
  - `TopNav.tsx`: Desktop top bar + mobile bottom navigation.
  - `StationMap.tsx`: Leaflet map with viewport bounds callback and custom pins.
  - `stations/ReportStationModal.tsx`: Community new-station submission modal.
  - `host/HostLoginGate.tsx`, `host/HostModals.tsx`: Host auth gate, station creation modal, and QR sticker modal.
- `lib/api.ts`: Shared TypeScript interfaces, VND formatters, host token helpers, and typed API client.
