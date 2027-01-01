export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api";

export type SourceType = "CHARGEHUB" | "VGREEN" | "PUBLIC_OTHER" | "COMMUNITY";
export type VehicleSupport = "SCOOTER" | "CAR" | "BOTH";
export type CrowdStatus = "AVAILABLE" | "BUSY" | "BROKEN" | "UNKNOWN";
export type FacilityType = "CHARGING" | "BATTERY_SWAP";
export type VerificationStatus = "UNVERIFIED" | "VERIFIED" | "OPERATIONAL" | "INACTIVE";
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
  operatorName?: string;
  connectorTypes?: string;
  maxPowerKw?: number;
  portCount?: number;
  openingHours?: string;
  dataSource?: string;
  priceEstimated?: boolean;
  addressResolved?: boolean;
  facilityType?: FacilityType;
  verificationStatus?: VerificationStatus;
  sourceUrl?: string;
  lastVerifiedAt?: string;
  googlePlaceId?: string;
  googleRating?: number;
  googleReviewCount?: number;
  photosJson?: string;
  externalReviewsJson?: string;
  placesSyncedAt?: string;
  distanceKm?: number;
  lastReportedAt?: string;
  createdAt?: string;
  ports: PortItem[];
}

export interface StationStats {
  total: number;
  chargehub: number;
  vgreen: number;
  publicOther: number;
  community: number;
}

export interface RouteStep {
  instruction: string;
  distanceKm: number;
  durationMinutes: number;
}

export interface RouteResponse {
  distanceKm: number;
  durationMinutes: number;
  mode: "CAR" | "SCOOTER";
  avoidHighways: boolean;
  provider: string;
  coordinates: [number, number][];
  steps: RouteStep[];
}

export interface StationReviewItem {
  id: number;
  stationId: number;
  userId: number;
  authorName: string;
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface ExternalReviewItem {
  author: string;
  rating: number;
  text: string;
  relativeTime?: string;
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
  imageUrl?: string | null;
  variants: EvVariant[];
}

export interface AppUser {
  id: number;
  email: string;
  displayName: string;
  role: "DRIVER" | "HOST" | "ADMIN";
  savedCompareSlugs?: string;
  savedToolConfigJson?: string;
  createdAt?: string;
}

export interface UserReportItem {
  id: number;
  stationId: number;
  stationName: string;
  reportedStatus: CrowdStatus;
  note: string;
  createdAt: string;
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
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(hostToken ? { "X-Host-Token": hostToken } : {}),
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `HTTP ${res.status}`);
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
    operator?: string;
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
    if (params.operator && params.operator !== "ALL")
      sp.set("operator", params.operator);
    if (params.vehicleSupport && params.vehicleSupport !== "ALL")
      sp.set("vehicleSupport", params.vehicleSupport);
    return request<Station[]>(`/stations/viewport?${sp.toString()}`);
  },
  listNearbyStations: (params: {
    lat: number;
    lng: number;
    radius?: number;
    operator?: string;
    vehicleSupport?: string;
    limit?: number;
  }) => {
    const sp = new URLSearchParams({
      lat: String(params.lat),
      lng: String(params.lng),
      radius: String(params.radius ?? 5),
      limit: String(params.limit ?? 80),
    });
    if (params.operator && params.operator !== "ALL")
      sp.set("operator", params.operator);
    if (params.vehicleSupport && params.vehicleSupport !== "ALL")
      sp.set("vehicleSupport", params.vehicleSupport);
    return request<Station[]>(`/stations/nearby?${sp.toString()}`);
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
  getReviews: (stationId: number) =>
    request<StationReviewItem[]>(`/stations/${stationId}/reviews`),
  submitReview: (
    stationId: number,
    payload: { rating: number; comment?: string }
  ) =>
    request<StationReviewItem>(`/stations/${stationId}/reviews`, {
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
    facilityType?: FacilityType;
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
  getRoute: (params: {
    fromLat: number;
    fromLng: number;
    toLat: number;
    toLng: number;
    mode: "CAR" | "SCOOTER";
  }) => {
    const sp = new URLSearchParams({
      fromLat: String(params.fromLat),
      fromLng: String(params.fromLng),
      toLat: String(params.toLat),
      toLng: String(params.toLng),
      mode: params.mode,
    });
    return request<RouteResponse>(`/route?${sp.toString()}`);
  },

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

  // User Auth & Profile (httpOnly cookie session)
  register: (payload: { email: string; password: string; displayName?: string }) =>
    request<{ user: AppUser }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ user: AppUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  logout: () =>
    request<{ ok: boolean }>("/auth/logout", {
      method: "POST",
    }),
  getMe: () => request<{ user: AppUser }>("/auth/me"),
  getMyFavorites: () =>
    request<{ stationIds: number[]; stations: Station[] }>("/me/favorites"),
  toggleMyFavorite: (stationId: number) =>
    request<{ stationId: number; saved: boolean }>(
      `/me/favorites/${stationId}`,
      { method: "POST" }
    ),
  syncMyFavorites: (stationIds: number[]) =>
    request<{ stationIds: number[]; stations: Station[] }>(
      "/me/favorites/sync",
      {
        method: "POST",
        body: JSON.stringify({ stationIds }),
      }
    ),
  getMyReports: () => request<UserReportItem[]>("/me/reports"),
  updateMyProfile: (payload: {
    displayName?: string;
    savedCompareSlugs?: string;
    savedToolConfigJson?: string;
  }) =>
    request<AppUser>("/me/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  // Forum & Direct Messaging
  listForumPosts: (params?: { category?: string; q?: string }) => {
    const sp = new URLSearchParams();
    if (params?.category && params.category !== "ALL")
      sp.set("category", params.category);
    if (params?.q) sp.set("q", params.q);
    const qs = sp.toString();
    return request<ForumPostItem[]>(`/forum/posts${qs ? `?${qs}` : ""}`);
  },
  getForumPost: (id: number) =>
    request<{ post: ForumPostItem; comments: ForumCommentItem[] }>(
      `/forum/posts/${id}`
    ),
  createForumPost: (payload: {
    title: string;
    content: string;
    category: string;
  }) =>
    request<ForumPostItem>("/forum/posts", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  likeForumPost: (id: number) =>
    request<ForumPostItem>(`/forum/posts/${id}/like`, { method: "POST" }),
  addForumComment: (postId: number, content: string) =>
    request<ForumCommentItem>(`/forum/posts/${postId}/comments`, {
      method: "POST",
      body: JSON.stringify({ content }),
    }),
  listForumMembers: () => request<ForumMember[]>("/forum/members"),
  listConversations: () => request<ConversationSummary[]>("/forum/messages"),
  getConversation: (partnerId: number) =>
    request<DirectMessageItem[]>(`/forum/messages/${partnerId}`),
  sendDirectMessage: (recipientId: number, content: string) =>
    request<DirectMessageItem>("/forum/messages", {
      method: "POST",
      body: JSON.stringify({ recipientId, content }),
    }),

  // Chatbot AI & Voice Intent
  getChatStatus: () =>
    request<{ hasApiKey: boolean; provider: string }>("/chat/status"),
  sendChatMessage: (message: string) =>
    request<{ reply: string; hasApiKey: boolean; mode: string }>("/chat", {
      method: "POST",
      body: JSON.stringify({ message }),
    }),
  parseVoiceIntent: (transcript: string) =>
    request<{
      rawTranscript: string;
      mode?: string;
      serviceFilter?: "CHARGING_CAR" | "CHARGING_SCOOTER" | "BATTERY_SWAP";
      city?: string;
      nearby?: boolean;
      radiusKm?: number;
      autoRoute?: boolean;
      query?: string;
    }>("/voice/parse", {
      method: "POST",
      body: JSON.stringify({ transcript }),
    }),
  planCorridorTrip: (params: {
    from?: string;
    to?: string;
    fromLat?: number;
    fromLng?: number;
    toLat?: number;
    toLng?: number;
    mode?: "CAR" | "SCOOTER";
    corridorKm?: number;
    vehicleSlug?: string;
  }) => {
    const sp = new URLSearchParams();
    if (params.from) sp.set("from", params.from);
    if (params.to) sp.set("to", params.to);
    if (params.fromLat != null) sp.set("fromLat", String(params.fromLat));
    if (params.fromLng != null) sp.set("fromLng", String(params.fromLng));
    if (params.toLat != null) sp.set("toLat", String(params.toLat));
    if (params.toLng != null) sp.set("toLng", String(params.toLng));
    if (params.mode) sp.set("mode", params.mode);
    if (params.corridorKm != null) sp.set("corridorKm", String(params.corridorKm));
    if (params.vehicleSlug) sp.set("vehicleSlug", params.vehicleSlug);
    return request<CorridorTripResult>(`/route/corridor?${sp.toString()}`);
  },
};

export interface CorridorStop {
  station: Station;
  distanceToRouteKm: number;
  distanceAlongRouteKm: number;
  recommended: boolean;
}

export interface CorridorTripResult {
  fromLabel: string;
  toLabel: string;
  fromLat: number;
  fromLng: number;
  toLat: number;
  toLng: number;
  vehicleName: string;
  vehicleRangeKm: number;
  route: RouteResponse;
  stops: CorridorStop[];
}

export interface ForumPostItem {
  id: number;
  title: string;
  content: string;
  category: string;
  authorId: number;
  authorName: string;
  likeCount: number;
  commentCount: number;
  createdAt: string;
}

export interface ForumCommentItem {
  id: number;
  postId: number;
  authorId: number;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface ForumMember {
  id: number;
  displayName: string;
}

export interface ConversationSummary {
  partnerId: number;
  partnerName: string;
  lastMessage: string;
  lastAt: string;
}

export interface DirectMessageItem {
  id: number;
  senderId: number;
  senderName: string;
  recipientId: number;
  recipientName: string;
  content: string;
  createdAt: string;
}

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(Math.round(amount)) + "đ";
}

export function formatTrieu(amount: number): string {
  if (amount >= 1_000_000_000) {
    return (amount / 1_000_000_000).toFixed(2).replace(/\.00$/, "") + " tỷ";
  }
  return Math.round(amount / 1_000_000) + " triệu";
}
