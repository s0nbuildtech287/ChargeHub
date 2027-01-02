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

export type Vehicle = {
  id: number;
  brand: string;
  modelName: string;
  vehicleType: string;
  priceFromMillionVnd?: number | null;
  rangeKm?: number | null;
  batteryKwh?: number | null;
  maxChargeKw?: number | null;
  imageUrl?: string | null;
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
