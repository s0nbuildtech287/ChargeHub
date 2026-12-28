# ChargeHub — Design & Architecture Document (Java Spring Boot + Next.js)

## 1. Product Overview
**ChargeHub** combines two core capabilities for EV riders and drivers in Vietnam (Hanoi & HCMC):
1. **Unified EV Station Map & Crowdsourced Status:** Displays public stations (synced from OpenStreetMap Overpass API, e.g., V-Green, EBoost) alongside ChargeHub partner micro-charging points (local eateries, cafes, boarding houses, parking lots). Drivers can submit 1-tap live status reports (`available`, `busy`, `broken`) or report newly built stations.
2. **Zero-Install QR Charging & Billing (with Virtual IoT Simulator):** Drivers scan a QR code at a ChargeHub port (`/charge/[portCode]`), pick a quick top-up amount (10k / 20k / 50k VND), pay via VietQR (with an instant webhook simulator for MVP testing), and monitor live charging telemetry (Watts, kWh, VND) with automatic cut-off when full or balance exhausted.

## 2. Architecture
- **Backend (`backend/`):** Java 21 + Spring Boot 3.4 + Maven + Spring Data JPA + H2 file DB (PostgreSQL-ready).
  - **Decoupled IoT Layer (`com.chargehub.iot.ChargerController`):** `turnOn(portCode, maxWatts)`, `turnOff(portCode)`, `getTelemetry(portCode)`. MVP uses `SimulatedChargerController` with a scheduled telemetry ticker (`@Scheduled`) that simulates realistic EV charging curves (e.g., ~260W for e-scooters, tapering to <10W at 100% -> triggers auto-stop & refunds remaining balance).
  - **ACID Billing (`ChargingService`):** Handles top-up, per-tick kWh deduction, auto-stop, and wallet balance preservation by driver phone/session token.
  - **OSM Sync (`OsmSyncService`):** Fetches `amenity=charging_station` from OpenStreetMap Overpass API for Hanoi & HCMC (with curated fallback seed if offline).
- **Frontend (`frontend/`):** Next.js App Router (TypeScript) + Tailwind CSS + Leaflet (OpenStreetMap tiles) + `Be Vietnam Pro` typography.

## 3. UI & Aesthetic Direction (per `frontend-design`)
- **Daylight-first outdoor legibility:** `#F8FAFC` canvas, `#FFFFFF` elevated cards/sheets, `#0F172A` primary ink, `#059669` (emerald) for ChargeHub active/available, `#0284C7` (sky blue) for public V-Green/OSM stations, `#D97706` (amber) for busy, `#DC2626` (crimson) for broken/offline.
- **Thumb-zone mobile layout:** Full-bleed map with top filter pills and slide-up station detail sheet on mobile; dedicated `/charge/[portCode]` live meter view with `tabular-nums`; `/host` dashboard for micro-hosts to manage ports, toggle maintenance, and inspect simulator/revenue.
