import type { RouteResponse } from './types';

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function computeRouteProgress(
  lat: number,
  lng: number,
  coordinates: [number, number][]
): {
  alongKm: number;
  totalKm: number;
  distanceToRouteKm: number;
} {
  if (!coordinates || coordinates.length < 2) {
    return { alongKm: 0, totalKm: 0, distanceToRouteKm: 0 };
  }

  let totalKm = 0;
  const cumKm: number[] = [0];
  for (let i = 1; i < coordinates.length; i++) {
    totalKm += haversineKm(
      coordinates[i - 1][0],
      coordinates[i - 1][1],
      coordinates[i][0],
      coordinates[i][1]
    );
    cumKm.push(totalKm);
  }

  let bestIdx = 0;
  let bestDistKm = Infinity;
  for (let i = 0; i < coordinates.length; i++) {
    const d = haversineKm(lat, lng, coordinates[i][0], coordinates[i][1]);
    if (d < bestDistKm) {
      bestDistKm = d;
      bestIdx = i;
    }
  }

  return {
    alongKm: cumKm[bestIdx] || 0,
    totalKm,
    distanceToRouteKm: bestDistKm,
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
