import * as Location from 'expo-location';
import { useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import {
  List,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MapView, { Circle, Marker, Polyline, PROVIDER_DEFAULT } from 'react-native-maps';
import { ChargeHubHeader } from '@/components/ChargeHubHeader';
import { mobileApi } from '@/lib/api';
import { computeRouteProgress, estimateCurrentStep } from '@/lib/geoUtils';
import { useTheme } from '@/lib/ThemeContext';
import type { RouteResponse, Station } from '@/lib/types';

type ServiceFilter = 'CAR' | 'SCOOTER' | 'SWAP';

const HANOI_REGION = {
  latitude: 21.0285,
  longitude: 105.8542,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

export default function StationsScreen() {
  const { colors, theme } = useTheme();
  const params = useLocalSearchParams<{ q?: string }>();
  const mapRef = useRef<MapView | null>(null);
  const watchRef = useRef<Location.LocationSubscription | null>(null);
  const lastSpokenStepRef = useRef<number>(-1);

  const [mobileTab, setMobileTab] = useState<'map' | 'list'>('map');
  const [service, setService] = useState<ServiceFilter>('CAR');
  const [radiusKm, setRadiusKm] = useState<number>(5);
  const [query, setQuery] = useState(params.q || '');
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
    async (lat: number, lng: number, svc: ServiceFilter, rad: number, searchText: string) => {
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
            radius: rad,
            vehicle: svc === 'CAR' ? 'CAR' : 'SCOOTER',
            facilityType: svc === 'SWAP' ? 'BATTERY_SWAP' : 'CHARGING',
            limit: 120,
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
      await loadStations(HANOI_REGION.latitude, HANOI_REGION.longitude, service, radiusKm, query);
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
      500
    );
    await loadStations(loc.lat, loc.lng, service, radiusKm, query);
  }, [loadStations, query, radiusKm, service]);

  useEffect(() => {
    if (params.q) setQuery(params.q);
    void locateMe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const lat = userLoc?.lat ?? HANOI_REGION.latitude;
    const lng = userLoc?.lng ?? HANOI_REGION.longitude;
    void loadStations(lat, lng, service, radiusKm, query);
  }, [service, radiusKm, loadStations, userLoc?.lat, userLoc?.lng, query]);

  const requestRoute = async (target: Station) => {
    setMobileTab('map');
    const origin = userLoc ?? { lat: HANOI_REGION.latitude, lng: HANOI_REGION.longitude };
    setSelected(target);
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
          { edgePadding: { top: 90, right: 40, bottom: 130, left: 40 }, animated: true }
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

  const pinBg = (st: Station) => {
    if (st.facilityType === 'BATTERY_SWAP' || service === 'SWAP') return '#7c3aed';
    if (st.sourceType === 'VGREEN') return '#059669';
    return '#0284c7';
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ChargeHubHeader />

      {/* Mobile Sub-Header: Count + [Bản đồ | Danh sách] */}
      <View
        style={[
          styles.subHeader,
          { backgroundColor: colors.bg, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.countText, { color: colors.textMuted }]}>
          {stations.length} điểm trong {radiusKm} km
        </Text>
        <View
          style={[
            styles.segWrap,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={() => setMobileTab('map')}
            style={[
              styles.segBtn,
              mobileTab === 'map' && { backgroundColor: colors.cardAlt },
            ]}
          >
            <MapIcon color={mobileTab === 'map' ? colors.text : colors.textMuted} size={14} />
            <Text
              style={{
                color: mobileTab === 'map' ? colors.text : colors.textMuted,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              Bản đồ
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setMobileTab('list')}
            style={[
              styles.segBtn,
              mobileTab === 'list' && { backgroundColor: colors.cardAlt },
            ]}
          >
            <List color={mobileTab === 'list' ? colors.text : colors.textMuted} size={14} />
            <Text
              style={{
                color: mobileTab === 'list' ? colors.text : colors.textMuted,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              Danh sách
            </Text>
          </Pressable>
        </View>
      </View>

      {mobileTab === 'map' ? (
        <View style={{ flex: 1 }}>
          {/* FULL MAP */}
          <MapView
            ref={mapRef}
            provider={PROVIDER_DEFAULT}
            userInterfaceStyle={theme}
            style={StyleSheet.absoluteFill}
            initialRegion={HANOI_REGION}
            showsUserLocation
            showsMyLocationButton={false}
          >
            {userLoc && (
              <Circle
                center={{ latitude: userLoc.lat, longitude: userLoc.lng }}
                radius={radiusKm * 1000}
                strokeColor="rgba(16, 185, 129, 0.55)"
                fillColor="rgba(16, 185, 129, 0.08)"
              />
            )}

            {stations.map((st) => {
              const isSwap = st.facilityType === 'BATTERY_SWAP' || service === 'SWAP';
              const isSelected = selected?.id === st.id;
              return (
                <Marker
                  key={st.id}
                  coordinate={{ latitude: st.lat, longitude: st.lng }}
                  onPress={() => setSelected(st)}
                  tracksViewChanges={false}
                >
                  <View
                    style={[
                      styles.customPin,
                      {
                        backgroundColor: pinBg(st),
                        borderColor: isSelected ? '#ffffff' : 'rgba(255,255,255,0.85)',
                        transform: [{ scale: isSelected ? 1.2 : 1 }],
                      },
                    ]}
                  >
                    <Text style={styles.customPinText}>{isSwap ? 'P' : 'V'}</Text>
                  </View>
                </Marker>
              );
            })}

            {route && route.coordinates.length >= 2 && (
              <Polyline
                coordinates={route.coordinates.map(([latitude, longitude]) => ({
                  latitude,
                  longitude,
                }))}
                strokeColor="#0ea5e9"
                strokeWidth={5}
              />
            )}
          </MapView>

          {/* Top Floating Search + Gần tôi (when not routing/navigating) */}
          {!navigating && !route && (
            <View style={styles.floatingTop}>
              <View
                style={[
                  styles.floatingSearch,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Search color={colors.textMuted} size={16} />
                <TextInput
                  style={[styles.searchInput, { color: colors.text }]}
                  placeholder="Tìm tên đường, quận, hãng sạc..."
                  placeholderTextColor={colors.textMuted}
                  value={query}
                  onChangeText={setQuery}
                />
                {query.length > 0 && (
                  <Pressable onPress={() => setQuery('')}>
                    <X color={colors.textMuted} size={16} />
                  </Pressable>
                )}
              </View>
              <Pressable
                onPress={() => void locateMe()}
                style={[
                  styles.floatingGps,
                  { backgroundColor: userLoc ? '#059669' : colors.surface, borderColor: '#059669' },
                ]}
              >
                <LocateFixed color={userLoc ? '#ffffff' : '#10b981'} size={16} />
                <Text
                  style={{
                    color: userLoc ? '#ffffff' : '#10b981',
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  Gần tôi
                </Text>
              </Pressable>
            </View>
          )}

          {/* Floating Route / Navigation HUD */}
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
              <Pressable onPress={() => setVoiceMuted((m) => !m)} style={styles.iconBtnDark}>
                {voiceMuted ? (
                  <VolumeX color="#fff" size={17} />
                ) : (
                  <Volume2 color="#34d399" size={17} />
                )}
              </Pressable>
              <Pressable onPress={() => setNavigating(false)} style={styles.stopBtn}>
                <Text style={styles.stopBtnText}>Dừng</Text>
              </Pressable>
            </View>
          ) : route ? (
            <View
              style={[
                styles.routeBanner,
                { backgroundColor: 'rgba(15,23,42,0.94)', borderColor: '#334155' },
              ]}
            >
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
                <Navigation color="#fff" size={13} />
                <Text style={styles.startBtnText}>Bắt đầu</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setRoute(null);
                  setNavigating(false);
                }}
                style={{ padding: 5 }}
              >
                <X color="#94a3b8" size={17} />
              </Pressable>
            </View>
          ) : null}

          {/* Compact Selected Card OR Destination Bar at bottom of Map */}
          {(route || navigating) && (selected || routeTarget) ? (
            <View
              style={[
                styles.destBar,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={[styles.destIcon, { backgroundColor: colors.accentSoft }]}>
                <MapPin color="#10b981" size={17} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 10, fontWeight: '800', color: '#10b981' }}>ĐIỂM ĐẾN</Text>
                <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }} numberOfLines={1}>
                  {(selected || routeTarget)!.name}
                </Text>
                <Text style={{ fontSize: 11, color: colors.textMuted }} numberOfLines={1}>
                  {(selected || routeTarget)!.address}
                </Text>
              </View>
            </View>
          ) : selected ? (
            <View
              style={[
                styles.floatingCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <Text style={[styles.listTitle, { color: colors.text }]} numberOfLines={1}>
                  {selected.name}
                </Text>
                <Pressable onPress={() => setSelected(null)}>
                  <X color={colors.textMuted} size={17} />
                </Pressable>
              </View>
              <Text style={{ color: colors.textMuted, fontSize: 12 }} numberOfLines={2}>
                {selected.address}
              </Text>
              <View style={styles.listFooter}>
                <Text style={{ color: '#10b981', fontSize: 12, fontWeight: '700' }}>
                  {new Intl.NumberFormat('vi-VN').format(selected.pricePerKwhVnd || 3858)}đ/kWh
                  {selected.distanceKm != null ? ` · ${selected.distanceKm.toFixed(1)} km` : ''}
                </Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Pressable
                    onPress={() => setMobileTab('list')}
                    style={[
                      styles.detailBtn,
                      { borderColor: colors.border, backgroundColor: colors.cardAlt },
                    ]}
                  >
                    <Text style={{ color: colors.text, fontSize: 12, fontWeight: '600' }}>
                      Chi tiết
                    </Text>
                  </Pressable>
                  <Pressable
                    disabled={routeLoading}
                    onPress={() => void requestRoute(selected)}
                    style={styles.goBtn}
                  >
                    <Navigation color="#ffffff" size={13} />
                    <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '700' }}>
                      {routeLoading ? 'Đang tìm...' : 'Chỉ đường'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          ) : null}
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          {/* Full Filters + Station List inside "Danh sách" tab */}
          <View
            style={[
              styles.filterSection,
              { backgroundColor: colors.bg, borderBottomColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.searchBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Search color={colors.textMuted} size={16} />
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Tìm tên đường, quận, hãng sạc..."
                placeholderTextColor={colors.textMuted}
                value={query}
                onChangeText={setQuery}
              />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')}>
                  <X color={colors.textMuted} size={16} />
                </Pressable>
              )}
            </View>

            <View style={styles.pillRow}>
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
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? '#059669' : colors.surface,
                        borderColor: active ? '#059669' : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? '#ffffff' : colors.text,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
              <Pressable
                onPress={() => void locateMe()}
                style={[
                  styles.chip,
                  { backgroundColor: colors.accentSoft, borderColor: '#059669' },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <LocateFixed color="#10b981" size={13} />
                  <Text style={{ color: '#10b981', fontSize: 12, fontWeight: '700' }}>Gần tôi</Text>
                </View>
              </Pressable>
            </View>

            <View
              style={[
                styles.radiusBar,
                { backgroundColor: colors.accentSoft, borderColor: 'rgba(16,185,129,0.25)' },
              ]}
            >
              <Text style={{ color: colors.textMuted, fontSize: 11.5, fontWeight: '600' }}>
                Bán kính:
              </Text>
              {[1, 3, 5, 10].map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setRadiusKm(r)}
                  style={[styles.radChip, radiusKm === r && { backgroundColor: '#059669' }]}
                >
                  <Text
                    style={{
                      color: radiusKm === r ? '#ffffff' : colors.text,
                      fontSize: 11.5,
                      fontWeight: '700',
                    }}
                  >
                    {r} km
                  </Text>
                </Pressable>
              ))}
              {loading && <ActivityIndicator size="small" color="#10b981" />}
            </View>
          </View>

          <FlatList
            data={stations}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={{ padding: 12, gap: 10, paddingBottom: 85 }}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  setSelected(item);
                  setMobileTab('map');
                  mapRef.current?.animateToRegion(
                    {
                      latitude: item.lat,
                      longitude: item.lng,
                      latitudeDelta: 0.015,
                      longitudeDelta: 0.015,
                    },
                    400
                  );
                }}
                style={[
                  styles.listCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <Text style={[styles.listTitle, { color: colors.text }]} numberOfLines={2}>
                    {item.name}
                  </Text>
                  <View style={styles.brandBadge}>
                    <Text style={styles.brandBadgeText}>
                      {item.facilityType === 'BATTERY_SWAP' ? 'Đổi pin' : 'V-Green'}
                    </Text>
                  </View>
                </View>
                <Text style={{ color: colors.textMuted, fontSize: 12 }} numberOfLines={2}>
                  {item.address}
                </Text>
                <View style={styles.listFooter}>
                  <Text style={{ color: '#10b981', fontSize: 12, fontWeight: '700' }}>
                    {item.distanceKm != null ? `Cách ${item.distanceKm.toFixed(1)} km · ` : ''}
                    {new Intl.NumberFormat('vi-VN').format(item.pricePerKwhVnd || 3858)}đ/kWh
                  </Text>
                  <Pressable onPress={() => void requestRoute(item)} style={styles.goBtn}>
                    <Navigation color="#ffffff" size={13} />
                    <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '700' }}>Đi</Text>
                  </Pressable>
                </View>
              </Pressable>
            )}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  countText: { fontSize: 12, fontWeight: '600' },
  segWrap: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 10,
    padding: 2,
    gap: 2,
  },
  segBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  customPin: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customPinText: { color: '#ffffff', fontSize: 12, fontWeight: '900' },
  floatingTop: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  floatingSearch: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 11,
    height: 42,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4,
  },
  floatingGps: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4,
  },
  floatingCard: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 72,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  detailBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  routeBanner: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  routeTitle: { fontSize: 13.5, fontWeight: '800', color: '#ffffff' },
  routeSub: { fontSize: 11.5, color: '#cbd5e1', marginTop: 1 },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0284c7',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
  },
  startBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  navHud: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(2, 6, 23, 0.94)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.45)',
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navHudMeta: { fontSize: 10.5, fontWeight: '800', color: '#34d399' },
  navHudInst: { fontSize: 14, fontWeight: '700', color: '#ffffff', marginTop: 2 },
  iconBtnDark: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  stopBtn: {
    backgroundColor: '#e11d48',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  stopBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  destBar: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 9,
  },
  destIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterSection: { padding: 12, gap: 8, borderBottomWidth: 1 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: { flex: 1, fontSize: 13.5 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 1,
  },
  radiusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  radChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  brandBadge: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  brandBadgeText: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
  listCard: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 6 },
  listTitle: { flex: 1, fontSize: 14.5, fontWeight: '700' },
  listFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  goBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#059669',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
});
