export type Station = {
  id: number;
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  operatorName?: string | null;
  sourceType?: string | null;
  facilityType?: string | null;
  vehicleSupport?: string | null;
  connectorTypes?: string | null;
  maxPowerKw?: number | null;
  pricePerKwhVnd: number;
  crowdStatus?: string | null;
  distanceKm?: number | null;
};

export type RouteStep = {
  instruction: string;
  distanceKm: number;
  durationMinutes: number;
  name?: string;
};

export type RouteResponse = {
  distanceKm: number;
  durationMinutes: number;
  mode: 'CAR' | 'SCOOTER';
  coordinates: [number, number][]; // [lat, lng]
  steps?: RouteStep[];
};

export type VehicleVariant = {
  id: number;
  name: string;
  priceVnd?: number | null;
  batteryKwh?: number | null;
  rangeKm?: number | null;
  motorKw?: number | null;
  chargeTimeLabel?: string | null;
  connectorTypes?: string | null;
};

export type VehicleBrand = {
  id: number;
  slug: string;
  name: string;
  country?: string | null;
};

export type Vehicle = {
  id: number;
  slug: string;
  name: string;
  brand: VehicleBrand | string;
  vehicleType: string;
  segment?: string | null;
  summary?: string | null;
  imageUrl?: string | null;
  variants?: VehicleVariant[];
};

export type AppUser = {
  id: number;
  email: string;
  displayName: string;
  role: string;
};

export type ChatResponse = {
  reply: string;
  mode?: string;
};

export type StationStats = {
  total: number;
  vgreen: number;
  publicOther: number;
  community: number;
};

export type ForumPost = {
  id: number;
  title: string;
  content: string;
  category: string;
  authorId: number;
  authorName: string;
  likeCount: number;
  commentCount: number;
  createdAt: string;
};
