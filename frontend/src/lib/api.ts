export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";

export type SourceType = "CHARGEHUB" | "VGREEN" | "PUBLIC_OTHER" | "COMMUNITY";
export type VehicleSupport = "SCOOTER" | "CAR" | "BOTH";
export type CrowdStatus = "AVAILABLE" | "BUSY" | "BROKEN" | "UNKNOWN";
export type PortStatus = "IDLE" | "CHARGING" | "MAINTENANCE" | "FAULT";

export interface PortItem {
  id: number;
  portCode: string;
  label: string;
  status: PortStatus;
  maxPowerWatts: number;
  currentWatts: number;
  sessionKwh: number;
  relayClosed: boolean;
}

export interface Station {
  id: number;
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  sourceType: SourceType;
  vehicleSupport: VehicleSupport;
  crowdStatus: CrowdStatus;
  hostName?: string;
  hostPhone?: string;
  amenities?: string;
  pricePerKwhVnd: number;
  lastReportedAt?: string;
  ports: PortItem[];
}

export interface StationStats {
  total: number;
  chargehub: number;
  vgreen: number;
  publicOther: number;
  community: number;
}

export interface StatusReport {
  id: number;
  stationId: number;
  reportedStatus: CrowdStatus;
  note?: string;
  reporterPhone?: string;
  createdAt: string;
}

export interface ChargingSession {
  id: number;
  portCode: string;
  stationId: number;
  driverPhone: string;
  status:
    | "PENDING_PAYMENT"
    | "ACTIVE"
    | "COMPLETED_FULL"
    | "COMPLETED_BUDGET"
    | "STOPPED_BY_USER"
    | "STOPPED_BY_HOST";
  prepaidVnd: number;
  spentVnd: number;
  refundedVnd: number;
  pricePerKwhVnd: number;
  kwhDelivered: number;
  currentWatts: number;
  simulatedSocPercent: number;
  paymentRef: string;
  startedAt?: string;
  endedAt?: string;
}

export interface VietQrInitResponse {
  session: ChargingSession;
  vietQrImageUrl: string;
  qrContent: string;
  port: PortItem;
  station: Station;
}

export interface TransactionRecord {
  id: number;
  driverPhone: string;
  sessionId?: number;
  stationId?: number;
  type: "VIETQR_TOPUP" | "WALLET_CHARGE" | "REFUND_UNUSED" | "HOST_PAYOUT";
  amountVnd: number;
  referenceCode: string;
  createdAt: string;
}

export interface StationNewsLead {
  id: number;
  title: string;
  sourceUrl: string;
  publisher: string;
  publishedAt?: string;
  detectedPlace?: string;
  category?: string;
  status: "PENDING" | "APPROVED" | "DISMISSED";
  createdAt: string;
}

export interface AgentStatus {
  lastRunAt?: string;
  lastOsmAdded: number;
  lastNewsAdded: number;
}

export interface EvBrand {
  id: number;
  slug: string;
  name: string;
  country: string;
}

export interface EvVariant {
  id: number;
  name: string;
  priceVnd: number;
  batteryKwh: number;
  rangeKm: number;
  motorKw: number;
  chargeTimeLabel: string;
  connectorTypes: string;
  batteryType: string;
  compatibleNetwork: string;
  sourceUrl: string;
  verifiedAt: string;
}

export interface EvModel {
  id: number;
  slug: string;
  name: string;
  brand: EvBrand;
  vehicleType: "CAR" | "SCOOTER";
  segment: string;
  releaseYear: number;
  summary: string;
  highlights: string;
  variants: EvVariant[];
}

export function getHostToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("chargehub_host_token");
}

export function setHostToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem("chargehub_host_token", token);
  else localStorage.removeItem("chargehub_host_token");
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const hostToken = path.startsWith("/host") ? getHostToken() : null;
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(hostToken ? { "X-Host-Token": hostToken } : {}),
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data as T;
}

export const api = {
  getStationStats: () => request<StationStats>("/stations/stats"),
  listStationsViewport: (params: {
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
    sourceType?: string;
    vehicleSupport?: string;
    limit?: number;
  }) => {
    const sp = new URLSearchParams({
      minLat: String(params.minLat),
      maxLat: String(params.maxLat),
      minLng: String(params.minLng),
      maxLng: String(params.maxLng),
      limit: String(params.limit ?? 450),
    });
    if (params.sourceType && params.sourceType !== "ALL")
      sp.set("sourceType", params.sourceType);
    if (params.vehicleSupport && params.vehicleSupport !== "ALL")
      sp.set("vehicleSupport", params.vehicleSupport);
    return request<Station[]>(`/stations/viewport?${sp.toString()}`);
  },
  listStations: (params?: {
    city?: string;
    sourceType?: string;
    vehicleSupport?: string;
    q?: string;
  }) => {
    const sp = new URLSearchParams();
    if (params?.city && params.city !== "ALL") sp.set("city", params.city);
    if (params?.sourceType && params.sourceType !== "ALL")
      sp.set("sourceType", params.sourceType);
    if (params?.vehicleSupport && params.vehicleSupport !== "ALL")
      sp.set("vehicleSupport", params.vehicleSupport);
    if (params?.q) sp.set("q", params.q);
    const qs = sp.toString();
    return request<Station[]>(`/stations${qs ? `?${qs}` : ""}`);
  },
  getStation: (id: number) => request<Station>(`/stations/${id}`),
  getReports: (stationId: number) =>
    request<StatusReport[]>(`/stations/${stationId}/reports`),
  submitReport: (
    stationId: number,
    payload: { status: CrowdStatus; note?: string; reporterPhone?: string }
  ) =>
    request<StatusReport>(`/stations/${stationId}/reports`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  createStation: (payload: {
    name: string;
    address: string;
    city: string;
    lat: number;
    lng: number;
    sourceType: SourceType;
    vehicleSupport: VehicleSupport;
    amenities?: string;
    pricePerKwhVnd?: number;
    initialPorts?: number;
  }) =>
    request<Station>("/stations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  syncOsm: () =>
    request<{ added: number }>("/stations/sync-osm", { method: "POST" }),

  // Vehicles
  listBrands: () => request<EvBrand[]>("/vehicles/brands"),
  listVehicles: (params?: {
    vehicleType?: string;
    brandSlug?: string;
    maxPriceVnd?: number;
    q?: string;
  }) => {
    const sp = new URLSearchParams();
    if (params?.vehicleType && params.vehicleType !== "ALL")
      sp.set("vehicleType", params.vehicleType);
    if (params?.brandSlug && params.brandSlug !== "ALL")
      sp.set("brandSlug", params.brandSlug);
    if (params?.maxPriceVnd) sp.set("maxPriceVnd", String(params.maxPriceVnd));
    if (params?.q) sp.set("q", params.q);
    const qs = sp.toString();
    return request<EvModel[]>(`/vehicles${qs ? `?${qs}` : ""}`);
  },
  getVehicleDetail: (slug: string) =>
    request<{ model: EvModel; compatibleStationsCount: number }>(
      `/vehicles/${encodeURIComponent(slug)}`
    ),
  compareVehicles: (slugs: string[]) =>
    request<EvModel[]>(
      `/vehicles/compare?slugs=${encodeURIComponent(slugs.join(","))}`
    ),

  // News
  listNews: (params?: { category?: string; q?: string }) => {
    const sp = new URLSearchParams();
    if (params?.category && params.category !== "ALL")
      sp.set("category", params.category);
    if (params?.q) sp.set("q", params.q);
    const qs = sp.toString();
    return request<StationNewsLead[]>(`/news${qs ? `?${qs}` : ""}`);
  },

  // Charging
  getPortInfo: (portCode: string) =>
    request<{ port: PortItem; station: Station }>(
      `/charging/ports/${encodeURIComponent(portCode)}`
    ),
  initiateCharge: (payload: {
    portCode: string;
    driverPhone?: string;
    amountVnd: number;
  }) =>
    request<VietQrInitResponse>("/charging/initiate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  simulateWebhook: (paymentRef: string) =>
    request<ChargingSession>("/charging/webhook/simulate", {
      method: "POST",
      body: JSON.stringify({ paymentRef }),
    }),
  getSession: (id: number) =>
    request<ChargingSession>(`/charging/sessions/${id}`),
  stopSession: (id: number) =>
    request<ChargingSession>(`/charging/sessions/${id}/stop`, {
      method: "POST",
    }),
  getWallet: (phone: string) =>
    request<{ driverPhone: string; balanceVnd: number }>(
      `/charging/wallets/${encodeURIComponent(phone)}`
    ),

  // Host Auth & Dashboard
  hostLogin: (accessCode: string) =>
    request<{ token: string; role: string }>("/auth/host/login", {
      method: "POST",
      body: JSON.stringify({ accessCode }),
    }),
  getHostOverview: () =>
    request<{
      stations: Station[];
      activeSessions: ChargingSession[];
      recentTransactions: TransactionRecord[];
      netRevenueVnd: number;
      newsLeads: StationNewsLead[];
      agentStatus: AgentStatus;
    }>("/host/overview"),
  runAgentScan: () =>
    request<AgentStatus>("/host/agent/scan", { method: "POST" }),
  approveLead: (
    id: number,
    payload?: {
      name?: string;
      address?: string;
      city?: string;
      vehicleSupport?: VehicleSupport;
    }
  ) =>
    request<Station>(`/host/leads/${id}/approve`, {
      method: "POST",
      body: JSON.stringify(payload || {}),
    }),
  dismissLead: (id: number) =>
    request<{ dismissed: number }>(`/host/leads/${id}/dismiss`, {
      method: "POST",
    }),
  approveAllLeads: () =>
    request<{ approved: number }>("/host/leads/approve-all", {
      method: "POST",
    }),
  dismissAllLeads: () =>
    request<{ dismissed: number }>("/host/leads/dismiss-all", {
      method: "POST",
    }),
  toggleMaintenance: (portCode: string, maintenance: boolean) =>
    request<PortItem>(
      `/host/ports/${encodeURIComponent(portCode)}/maintenance`,
      {
        method: "POST",
        body: JSON.stringify({ maintenance }),
      }
    ),
  simulateFault: (portCode: string, fault: boolean) =>
    request<{ portCode: string; faultInjected: boolean }>(
      `/host/ports/${encodeURIComponent(portCode)}/simulate-fault`,
      {
        method: "POST",
        body: JSON.stringify({ fault }),
      }
    ),
  hostStopSession: (id: number) =>
    request<ChargingSession>(`/host/sessions/${id}/stop`, { method: "POST" }),
};

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(Math.round(amount)) + "đ";
}

export function formatTrieu(amount: number): string {
  if (amount >= 1_000_000_000) {
    return (amount / 1_000_000_000).toFixed(2).replace(/\.00$/, "") + " tỷ";
  }
  return Math.round(amount / 1_000_000) + " triệu";
}
