# Findings: ChargeHub

## Environment (Verified)
- Project root: `C:\Users\XUAN SON\Downloads\xu4ns0n\ChargeHub_Project`
- Node.js: `v24.12.0`, npm: `11.6.2`
- Python: `3.10.11`
- Docker: `29.1.3`
- Git: `2.48.1.windows.1`

## Market & Data Findings
- V-Green / VinFast has no public OCPI/developer API; static station locations are available via OpenStreetMap Overpass API (`amenity=charging_station`).
- Real-time status for public stations must rely on driver crowdsourcing (`Đang đông / Trống / Hỏng / Trạm mới`).
- Real-time telemetry and billing for ChargeHub private points will use a decoupled `ChargerController` adapter (Virtual Simulator first, real MQTT/Tuya hardware later).
