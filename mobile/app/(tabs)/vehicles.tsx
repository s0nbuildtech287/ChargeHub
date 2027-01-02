import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ChargeHubHeader } from '@/components/ChargeHubHeader';
import { mobileApi } from '@/lib/api';
import { WEB_BASE } from '@/lib/config';
import { useTheme } from '@/lib/ThemeContext';
import type { Vehicle } from '@/lib/types';

function getBrandName(v: Vehicle): string {
  return typeof v.brand === 'string' ? v.brand : v.brand?.name || 'VinFast';
}

function resolveImageUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${WEB_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

export default function VehiclesScreen() {
  const { colors } = useTheme();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'CAR' | 'SCOOTER'>('ALL');
  const [query, setQuery] = useState('');

  useEffect(() => {
    mobileApi
      .listVehicles()
      .then((list) => setVehicles(list))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (filter !== 'ALL' && v.vehicleType !== filter) return false;
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        getBrandName(v).toLowerCase().includes(q)
      );
    });
  }, [vehicles, filter, query]);

  const formatPrice = (v: Vehicle) => {
    const prices = (v.variants || [])
      .map((vr) => vr.priceVnd || 0)
      .filter((p) => p > 0);
    if (prices.length === 0) return 'Tham khảo hãng';
    const minVnd = Math.min(...prices);
    if (minVnd >= 1_000_000_000) {
      return `Từ ${(minVnd / 1_000_000_000).toFixed(2)} tỷ`;
    }
    return `Từ ${Math.round(minVnd / 1_000_000)} triệu`;
  };

  const getSpecs = (v: Vehicle) => {
    const vars = v.variants || [];
    const ranges = vars.map((x) => x.rangeKm || 0).filter((n) => n > 0);
    const bats = vars.map((x) => x.batteryKwh || 0).filter((n) => n > 0);
    const motors = vars.map((x) => x.motorKw || 0).filter((n) => n > 0);
    return {
      range: ranges.length ? `${Math.max(...ranges)} km` : '—',
      battery: bats.length ? `${Math.max(...bats)} kWh` : '—',
      motor: motors.length ? `${Math.max(...motors)} kW` : '—',
    };
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <ChargeHubHeader />
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.title, { color: colors.text }]}>Ô tô &amp; Xe máy điện</Text>
        <TextInput
          style={[styles.search, { backgroundColor: colors.cardAlt, color: colors.text }]}
          placeholder="Tìm mẫu xe (VF 5, Evo, Feliz...)"
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={setQuery}
        />
        <View style={styles.tabs}>
          {(
            [
              { key: 'ALL', label: 'Tất cả' },
              { key: 'CAR', label: 'Ô tô điện' },
              { key: 'SCOOTER', label: 'Xe máy điện' },
            ] as const
          ).map((t) => (
            <Pressable
              key={t.key}
              onPress={() => setFilter(t.key)}
              style={[
                styles.tabBtn,
                { backgroundColor: filter === t.key ? '#059669' : colors.cardAlt },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: filter === t.key ? '#ffffff' : colors.textMuted,
                }}
              >
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#059669" />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: 90 }}
          renderItem={({ item }) => {
            const specs = getSpecs(item);
            const imgUri = resolveImageUrl(item.imageUrl);
            return (
              <View
                style={[
                  styles.card,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                {imgUri ? (
                  <Image source={{ uri: imgUri }} style={styles.image} resizeMode="cover" />
                ) : null}
                <View style={styles.cardBody}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.brand, { color: colors.textMuted }]}>
                      {getBrandName(item)}
                    </Text>
                    <Text
                      style={[
                        styles.badge,
                        { backgroundColor: colors.accentSoft, color: colors.accentText },
                      ]}
                    >
                      {item.vehicleType === 'CAR' ? 'Ô tô điện' : 'Xe máy điện'}
                    </Text>
                  </View>
                  <Text style={[styles.model, { color: colors.text }]}>{item.name}</Text>
                  <Text style={styles.price}>{formatPrice(item)}</Text>
                  <View style={[styles.specsRow, { borderColor: colors.border }]}>
                    <Text style={[styles.spec, { color: colors.textMuted }]}>
                      Tầm chạy: <Text style={{ color: colors.text }}>{specs.range}</Text>
                    </Text>
                    <Text style={[styles.spec, { color: colors.textMuted }]}>
                      Pin: <Text style={{ color: colors.text }}>{specs.battery}</Text>
                    </Text>
                    <Text style={[styles.spec, { color: colors.textMuted }]}>
                      Động cơ: <Text style={{ color: colors.text }}>{specs.motor}</Text>
                    </Text>
                  </View>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: 14, gap: 10, borderBottomWidth: 1 },
  title: { fontSize: 18, fontWeight: '800' },
  search: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  tabs: { flexDirection: 'row', gap: 8 },
  tabBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 16, overflow: 'hidden', borderWidth: 1 },
  image: { width: '100%', height: 150, backgroundColor: '#1e293b' },
  cardBody: { padding: 12, gap: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { fontSize: 11, fontWeight: '700' },
  badge: { fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  model: { fontSize: 16, fontWeight: '800' },
  price: { fontSize: 14, fontWeight: '700', color: '#10b981' },
  specsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, paddingTop: 8, borderTopWidth: 1 },
  spec: { fontSize: 12, fontWeight: '600' },
});
