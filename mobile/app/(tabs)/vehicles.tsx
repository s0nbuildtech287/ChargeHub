import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { mobileApi } from '@/lib/api';
import { WEB_BASE } from '@/lib/config';
import type { Vehicle } from '@/lib/types';

function resolveImageUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${WEB_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

function getBrandName(v: Vehicle): string {
  return typeof v.brand === 'string' ? v.brand : v.brand?.name || 'VinFast';
}

export default function VehiclesScreen() {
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
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Xe điện VinFast</Text>
        <TextInput
          style={styles.search}
          placeholder="Tìm mẫu xe (VF 5, Evo, Feliz...)"
          placeholderTextColor="#94a3b8"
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
              style={[styles.tabBtn, filter === t.key && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, filter === t.key && styles.tabTextActive]}>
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
          contentContainerStyle={{ padding: 14, gap: 12 }}
          renderItem={({ item }) => {
            const specs = getSpecs(item);
            const imgUri = resolveImageUrl(item.imageUrl);
            return (
              <View style={styles.card}>
                {imgUri ? (
                  <Image source={{ uri: imgUri }} style={styles.image} resizeMode="cover" />
                ) : null}
                <View style={styles.cardBody}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.brand}>{getBrandName(item)}</Text>
                    <Text style={styles.badge}>
                      {item.vehicleType === 'CAR' ? 'Ô tô điện' : 'Xe máy điện'}
                    </Text>
                  </View>
                  <Text style={styles.model}>{item.name}</Text>
                  <Text style={styles.price}>{formatPrice(item)}</Text>
                  <View style={styles.specsRow}>
                    <Text style={styles.spec}>Tầm chạy: {specs.range}</Text>
                    <Text style={styles.spec}>Pin: {specs.battery}</Text>
                    <Text style={styles.spec}>Động cơ: {specs.motor}</Text>
                  </View>
                </View>
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: {
    backgroundColor: '#fff',
    padding: 14,
    paddingTop: 48,
    gap: 10,
    borderBottomWidth: 1,
    borderColor: '#e2e8f0',
  },
  title: { fontSize: 20, fontWeight: '800', color: '#0f172a' },
  search: {
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
  },
  tabs: { flexDirection: 'row', gap: 8 },
  tabBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#f1f5f9' },
  tabBtnActive: { backgroundColor: '#059669' },
  tabText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  tabTextActive: { color: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  image: { width: '100%', height: 150, backgroundColor: '#e2e8f0' },
  cardBody: { padding: 12, gap: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { fontSize: 11, fontWeight: '700', color: '#64748b' },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  model: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  price: { fontSize: 14, fontWeight: '700', color: '#059669' },
  specsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderColor: '#f1f5f9',
  },
  spec: { fontSize: 12, color: '#475569', fontWeight: '600' },
});
