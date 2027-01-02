import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { API_BASE } from './config';
import type {
  AppUser,
  ChatResponse,
  ForumPost,
  RouteResponse,
  Station,
  StationStats,
  Vehicle,
} from './types';

const TOKEN_KEY = 'ch_mobile_token';

async function getToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
  }
  return SecureStore.getItemAsync(TOKEN_KEY);
}

async function setToken(token: string | null): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    }
    return;
  }
  if (token) {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } else {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  if (!res.ok) {
    let msg = `Lỗi ${res.status}`;
    try {
      const errBody = await res.json();
      if (errBody?.message) msg = errBody.message;
    } catch {
      // ignore non-json error body
    }
    throw new Error(msg);
  }

  return res.json() as Promise<T>;
}

export const mobileApi = {
  listStationsNearby: (params: {
    lat: number;
    lng: number;
    radius?: number;
    vehicle?: string;
    facilityType?: string;
    limit?: number;
  }) => {
    const q = new URLSearchParams({
      lat: String(params.lat),
      lng: String(params.lng),
      radius: String(params.radius ?? 5),
      limit: String(params.limit ?? 80),
    });
    if (params.vehicle) q.set('vehicle', params.vehicle);
    if (params.facilityType) q.set('facilityType', params.facilityType);
    return request<Station[]>(`/api/stations/nearby?${q.toString()}`);
  },

  searchStations: (params: { query?: string; city?: string; vehicleSupport?: string }) => {
    const q = new URLSearchParams();
    if (params.query) q.set('q', params.query);
    if (params.city) q.set('city', params.city);
    if (params.vehicleSupport) q.set('vehicleSupport', params.vehicleSupport);
    return request<Station[]>(`/api/stations?${q.toString()}`);
  },

  getRoute: (params: {
    fromLat: number;
    fromLng: number;
    toLat: number;
    toLng: number;
    mode: 'CAR' | 'SCOOTER';
  }) => {
    const q = new URLSearchParams({
      fromLat: String(params.fromLat),
      fromLng: String(params.fromLng),
      toLat: String(params.toLat),
      toLng: String(params.toLng),
      mode: params.mode,
    });
    return request<RouteResponse>(`/api/route?${q.toString()}`);
  },

  getStats: () => request<StationStats>('/api/stations/stats'),

  listForumPosts: () => request<ForumPost[]>('/api/forum/posts'),

  createForumPost: (title: string, content: string, category = 'CHIA_SE') =>
    request<ForumPost>('/api/forum/posts', {
      method: 'POST',
      body: JSON.stringify({ title, content, category }),
    }),

  listVehicles: (vehicleType?: string) => {
    const q = vehicleType ? `?vehicleType=${encodeURIComponent(vehicleType)}` : '';
    return request<Vehicle[]>(`/api/vehicles${q}`);
  },

  chat: (message: string) =>
    request<ChatResponse>('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),

  login: async (email: string, password: string) => {
    const res = await request<{ user: AppUser; token?: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.token) await setToken(res.token);
    return res.user;
  },

  register: async (email: string, password: string, displayName: string) => {
    const res = await request<{ user: AppUser; token?: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, displayName }),
    });
    if (res.token) await setToken(res.token);
    return res.user;
  },

  me: () => request<{ user: AppUser }>('/api/auth/me').then((r) => r.user),

  logout: async () => {
    try {
      await request('/api/auth/logout', { method: 'POST' });
    } finally {
      await setToken(null);
    }
  },
};
