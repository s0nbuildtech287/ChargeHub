import type { RouteResponse } from "./api";

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function pointToPolylineMetrics(
  lat: number,
  lng: number,
  coordinates: [number, number][]
): { distanceMeters: number; alongKm: number; totalKm: number } {
  if (!coordinates || coordinates.length < 2) {
    return { distanceMeters: 0, alongKm: 0, totalKm: 0 };
  }

  const cumKm: number[] = [0];
  for (let i = 1; i < coordinates.length; i++) {
    const prev = coordinates[i - 1];
    const curr = coordinates[i];
    cumKm.push(cumKm[i - 1] + haversineKm(prev[0], prev[1], curr[0], curr[1]));
  }
  const totalKm = cumKm[cumKm.length - 1];

  let bestKm = Number.MAX_VALUE;
  let bestAlongKm = 0;

  for (let i = 0; i < coordinates.length - 1; i++) {
    const [aLat, aLng] = coordinates[i];
    const [bLat, bLng] = coordinates[i + 1];
    const dLat = bLat - aLat;
    const dLng = bLng - aLng;
    const lenSq = dLat * dLat + dLng * dLng;
    let t =
      lenSq > 1e-12
        ? ((lat - aLat) * dLat + (lng - aLng) * dLng) / lenSq
        : 0;
    t = Math.max(0, Math.min(1, t));
    const projLat = aLat + t * dLat;
    const projLng = aLng + t * dLng;
    const distKm = haversineKm(lat, lng, projLat, projLng);
    if (distKm < bestKm) {
      bestKm = distKm;
      bestAlongKm = cumKm[i] + t * (cumKm[i + 1] - cumKm[i]);
    }
  }

  return {
    distanceMeters: Math.round(bestKm * 1000),
    alongKm: bestAlongKm,
    totalKm,
  };
}

export function estimateCurrentStep(
  alongKm: number,
  route: RouteResponse
): { stepIndex: number; metersToNextTurn: number } {
  const steps = route.steps || [];
  if (steps.length === 0) {
    return { stepIndex: 0, metersToNextTurn: 0 };
  }
  let accKm = 0;
  for (let i = 0; i < steps.length; i++) {
    const nextAcc = accKm + (steps[i].distanceKm || 0);
    if (alongKm <= nextAcc || i === steps.length - 1) {
      const remainingKm = Math.max(0, nextAcc - alongKm);
      return {
        stepIndex: i,
        metersToNextTurn: Math.round(remainingKm * 1000),
      };
    }
    accKm = nextAcc;
  }
  return { stepIndex: steps.length - 1, metersToNextTurn: 0 };
}
