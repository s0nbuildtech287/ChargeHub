import * as Location from 'expo-location';
import * as Speech from 'expo-speech';
import { LocateFixed, MapPin, Navigation, Search, Volume2, VolumeX, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from 'react-native-maps';
import { mobileApi } from '@/lib/api';
import { computeRouteProgress, estimateCurrentStep } from '@/lib/geoUtils';
import type { RouteResponse, Station } from '@/lib/types';

type ServiceFilter = 'CAR' | 'SCOOTER' | 'SWAP';

const HANOI_REGION = {
  latitude: 21.0285,
  longitude: 105.8542,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

export default function MapScreen() {
  const mapRef = useRef<MapView | null>(null);
  const watchRef = useRef<Location.LocationSubscription | null>(null);
  const lastSpokenStepRef = useRef<number>(-1);

  const [service, setService] = useState<ServiceFilter>('CAR');
  const [query, setQuery] = useState('');
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(false);
  const [userLoc, setUserLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [selected, setSelected] = useState<Station | null>(null);

  const [route, setRoute] = useState<RouteResponse | null>(null);
  const [routeTarget, setRouteTarget] = useState<Station | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [navigating, setNavigating] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [navHud, setNavHud] = useState<{
    instruction: string;
    metersToTurn: number;
    remainingKm: number;
  } | null>(null);

  const loadStations = useCallback(
    async (lat: number, lng: number, svc: ServiceFilter, searchText: string) => {
      setLoading(true);
      try {
        if (searchText.trim().length > 0) {
          const list = await mobileApi.searchStations({
            query: searchText.trim(),
            vehicleSupport: svc === 'CAR' ? 'CAR' : 'SCOOTER',
          });
          setStations(list.slice(0, 80));
        } else {
          const list = await mobileApi.listStationsNearby({
            lat,
            lng,
            radius: 10,
            vehicle: svc === 'CAR' ? 'CAR' : 'SCOOTER',
            facilityType: svc === 'SWAP' ? 'BATTERY_SWAP' : 'CHARGING',
            limit: 80,
          });
          setStations(list);
        }
      } catch (e) {
        Alert.alert('Lỗi kết nối', e instanceof Error ? e.message : 'Không tải được trạm sạc');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const locateMe = useCallback(async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Quyền vị trí', 'Vui lòng cấp quyền GPS để tìm trạm sạc gần bạn.');
      await loadStations(HANOI_REGION.latitude, HANOI_REGION.longitude, service, query);
      return;
    }
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    setUserLoc(loc);
    mapRef.current?.animateToRegion(
      {
        latitude: loc.lat,
        longitude: loc.lng,
        latitudeDelta: 0.04,
        longitudeDelta: 0.04,
      },
      600
    );
    await loadStations(loc.lat, loc.lng, service, query);
  }, [loadStations, query, service]);

  useEffect(() => {
    void locateMe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const lat = userLoc?.lat ?? HANOI_REGION.latitude;
    const lng = userLoc?.lng ?? HANOI_REGION.longitude;
    void loadStations(lat, lng, service, '');
  }, [service, loadStations, userLoc?.lat, userLoc?.lng]);

  const requestRoute = async (target: Station) => {
    const origin = userLoc ?? { lat: HANOI_REGION.latitude, lng: HANOI_REGION.longitude };
    setRouteTarget(target);
    setRouteLoading(true);
    try {
      const res = await mobileApi.getRoute({
        fromLat: origin.lat,
        fromLng: origin.lng,
        toLat: target.lat,
        toLng: target.lng,
        mode: service === 'CAR' ? 'CAR' : 'SCOOTER',
      });
      setRoute(res);
      if (res.coordinates.length >= 2) {
        mapRef.current?.fitToCoordinates(
          res.coordinates.map(([latitude, longitude]) => ({ latitude, longitude })),
          { edgePadding: { top: 110, right: 40, bottom: 160, left: 40 }, animated: true }
        );
      }
    } catch (e) {
      Alert.alert('Lỗi tìm đường', e instanceof Error ? e.message : 'Không tính được tuyến đường');
    } finally {
      setRouteLoading(false);
    }
  };

  useEffect(() => {
    if (!navigating || !route) {
      watchRef.current?.remove();
      watchRef.current = null;
      Speech.stop();
      setNavHud(null);
      return;
    }

    lastSpokenStepRef.current = -1;
    const first = route.steps?.[0];
    if (first) {
      setNavHud({
        instruction: first.instruction,
        metersToTurn: Math.round((first.distanceKm || 0) * 1000),
        remainingKm: route.distanceKm,
      });
      if (!voiceMuted) {
        Speech.speak(first.instruction, { language: 'vi-VN', rate: 1.0 });
      }
    }

    let cancelled = false;
    void Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, distanceInterval: 10, timeInterval: 2500 },
      (pos) => {
        if (cancelled) return;
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setUserLoc({ lat, lng });

        const metrics = computeRouteProgress(lat, lng, route.coordinates);
        const { stepIndex, metersToNextTurn } = estimateCurrentStep(metrics.alongKm, route);
        const step = route.steps?.[stepIndex];
        if (step) {
          const remainingKm = Math.max(0, Math.round((metrics.totalKm - metrics.alongKm) * 10) / 10);
          setNavHud({
            instruction: step.instruction,
            metersToTurn: metersToNextTurn,
            remainingKm,
          });
          if (stepIndex > 0 && stepIndex !== lastSpokenStepRef.current && metersToNextTurn <= 150) {
            lastSpokenStepRef.current = stepIndex;
            if (!voiceMuted) {
              Speech.speak(
                metersToNextTurn > 20
                  ? `Còn ${metersToNextTurn} mét, ${step.instruction}`
                  : step.instruction,
                { language: 'vi-VN', rate: 1.0 }
              );
            }
          }
        }
      }
    ).then((sub) => {
      if (cancelled) sub.remove();
      else watchRef.current = sub;
    });

    return () => {
      cancelled = true;
      watchRef.current?.remove();
      watchRef.current = null;
      Speech.stop();
    };
  }, [navigating, route, voiceMuted]);

  const pinColor = (st: Station) => {
    if (st.facilityType === 'BATTERY_SWAP' || service === 'SWAP') return '#7c3aed';
    if (st.sourceType === 'VGREEN') return '#059669';
    return '#0284c7';
  };

  return (
    <SafeAreaView style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_DEFAULT}
        style={StyleSheet.absoluteFill}
        initialRegion={HANOI_REGION}
        showsUserLocation
        showsMyLocationButton={false}
      >
        {stations.map((st) => (
          <Marker
            key={st.id}
            coordinate={{ latitude: st.lat, longitude: st.lng }}
            pinColor={pinColor(st)}
            title={st.name}
            description={st.address}
            onPress={() => setSelected(st)}
          />
        ))}

        {route && route.coordinates.length >= 2 && (
          <Polyline
            coordinates={route.coordinates.map(([latitude, longitude]) => ({
              latitude,
              longitude,
            }))}
            strokeColor="#0284c7"
            strokeWidth={5}
          />
        )}
      </MapView>

      {/* Top Search & Filters OR Turn-by-turn HUD */}
      {navigating && navHud ? (
        <View style={styles.navHud}>
          <View style={{ flex: 1 }}>
            <Text style={styles.navHudMeta}>
              RẼ SAU ~{navHud.metersToTurn}M · CÒN {navHud.remainingKm.toFixed(1)} KM TỚI ĐÍCH
            </Text>
            <Text style={styles.navHudInst} numberOfLines={2}>
              {navHud.instruction}
            </Text>
          </View>
          <Pressable
            onPress={() => setVoiceMuted((m) => !m)}
            style={styles.iconBtnDark}
          >
            {voiceMuted ? <VolumeX color="#fff" size={18} /> : <Volume2 color="#34d399" size={18} />}
          </Pressable>
          <Pressable onPress={() => setNavigating(false)} style={styles.stopBtn}>
            <Text style={styles.stopBtnText}>Dừng</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.topOverlay}>
          <View style={styles.searchRow}>
            <Search color="#64748b" size={18} />
            <TextInput
              style={styles.searchInput}
              placeholder="Tìm tên đường, quận, hãng sạc..."
              placeholderTextColor="#94a3b8"
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
              onSubmitEditing={() =>
                void loadStations(
                  userLoc?.lat ?? HANOI_REGION.latitude,
                  userLoc?.lng ?? HANOI_REGION.longitude,
                  service,
                  query
                )
              }
            />
            {query.length > 0 && (
              <Pressable
                onPress={() => {
                  setQuery('');
                  void loadStations(
                    userLoc?.lat ?? HANOI_REGION.latitude,
                    userLoc?.lng ?? HANOI_REGION.longitude,
                    service,
                    ''
                  );
                }}
              >
                <X color="#64748b" size={18} />
              </Pressable>
            )}
            <Pressable onPress={() => void locateMe()} style={styles.gpsBtn}>
              <LocateFixed color="#059669" size={18} />
            </Pressable>
          </View>

          <View style={styles.filterRow}>
            {(
              [
                { key: 'CAR', label: 'Ô tô điện' },
                { key: 'SCOOTER', label: 'Xe máy điện' },
                { key: 'SWAP', label: 'Tủ đổi pin' },
              ] as const
            ).map((item) => {
              const active = service === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setService(item.key)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
            {loading && <ActivityIndicator size="small" color="#059669" />}
          </View>

          {route && (
            <View style={styles.routeBanner}>
              <View style={{ flex: 1 }}>
                <Text style={styles.routeTitle}>
                  {route.distanceKm} km · ~{route.durationMinutes} phút
                </Text>
                <Text style={styles.routeSub} numberOfLines={1}>
                  {route.mode === 'SCOOTER' ? 'Xe máy (tránh cao tốc)' : 'Ô tô điện'}
                  {routeTarget ? ` → ${routeTarget.name}` : ''}
                </Text>
              </View>
              <Pressable onPress={() => setNavigating(true)} style={styles.startBtn}>
                <Navigation color="#fff" size={14} />
                <Text style={styles.startBtnText}>Bắt đầu</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setRoute(null);
                  setNavigating(false);
                }}
                style={{ padding: 6 }}
              >
                <X color="#64748b" size={18} />
              </Pressable>
            </View>
          )}
        </View>
      )}

      {/* Bottom Destination Bar while routing/navigating */}
      {(route || navigating) && (selected || routeTarget) && (
        <View style={styles.destBar}>
          <View style={styles.destIcon}>
            <MapPin color="#059669" size={18} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.destLabel}>ĐIỂM ĐẾN</Text>
            <Text style={styles.destName} numberOfLines={1}>
              {(selected || routeTarget)!.name}
            </Text>
            <Text style={styles.destAddr} numberOfLines={1}>
              {(selected || routeTarget)!.address}
            </Text>
          </View>
        </View>
      )}

      {/* Selected Station Card (when not navigating & no active route) */}
      {selected && !route && !navigating && (
        <View style={styles.stationCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle} numberOfLines={2}>
              {selected.name}
            </Text>
            <Pressable onPress={() => setSelected(null)} style={{ padding: 4 }}>
              <X color="#64748b" size={18} />
            </Pressable>
          </View>
          <Text style={styles.cardAddr} numberOfLines={2}>
            {selected.address}
          </Text>
          <View style={styles.cardFooter}>
            <Text style={styles.cardPrice}>
              {new Intl.NumberFormat('vi-VN').format(selected.pricePerKwhVnd || 3858)}đ/kWh
              {selected.distanceKm != null ? ` · Cách ${selected.distanceKm.toFixed(1)} km` : ''}
            </Text>
            <Pressable
              disabled={routeLoading}
              onPress={() => void requestRoute(selected)}
              style={styles.routeBtn}
            >
              <Navigation color="#fff" size={15} />
              <Text style={styles.routeBtnText}>
                {routeLoading ? 'Đang tìm...' : 'Chỉ đường'}
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  topOverlay: { position: 'absolute', top: 48, left: 12, right: 12, gap: 8 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#0f172a' },
  gpsBtn: {
    padding: 6,
    borderRadius: 10,
    backgroundColor: '#ecfdf5',
  },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  chipActive: { backgroundColor: '#059669', borderColor: '#059669' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  chipTextActive: { color: '#ffffff' },
  routeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: 14,
    padding: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  routeTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  routeSub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0284c7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  startBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  navHud: {
    position: 'absolute',
    top: 48,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(2, 6, 23, 0.94)',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navHudMeta: { fontSize: 11, fontWeight: '800', color: '#34d399', letterSpacing: 0.4 },
  navHudInst: { fontSize: 15, fontWeight: '700', color: '#fff', marginTop: 3 },
  iconBtnDark: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  stopBtn: {
    backgroundColor: '#e11d48',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  stopBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  destBar: {
    position: 'absolute',
    bottom: 14,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  destIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#d1fae5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  destLabel: { fontSize: 10, fontWeight: '800', color: '#059669' },
  destName: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
  destAddr: { fontSize: 11, color: '#64748b' },
  stationCard: {
    position: 'absolute',
    bottom: 14,
    left: 12,
    right: 12,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  cardTitle: { flex: 1, fontSize: 15, fontWeight: '700', color: '#0f172a' },
  cardAddr: { fontSize: 12, color: '#64748b', marginTop: 4 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  cardPrice: { fontSize: 12, fontWeight: '700', color: '#059669' },
  routeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#059669',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  routeBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
});
