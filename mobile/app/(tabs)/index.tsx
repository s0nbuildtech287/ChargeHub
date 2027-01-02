import { useRouter } from 'expo-router';
import { Car, LocateFixed, Search, Zap } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ChargeHubHeader } from '@/components/ChargeHubHeader';
import { VietnamHeroMap } from '@/components/VietnamHeroMap';
import { mobileApi } from '@/lib/api';
import { useTheme } from '@/lib/ThemeContext';
import type { StationStats } from '@/lib/types';

export default function DiscoverScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [stats, setStats] = useState<StationStats | null>(null);
  const [kmPerMonth, setKmPerMonth] = useState(1000);

  useEffect(() => {
    mobileApi
      .getStats()
      .then(setStats)
      .catch(() => {});
  }, []);

  const evCostVnd = Math.round((kmPerMonth / 100) * 14 * 3858);
  const gasCostVnd = Math.round((kmPerMonth / 100) * 6.5 * 22500);
  const savedVnd = Math.max(0, gasCostVnd - evCostVnd);

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ChargeHubHeader onSearchPress={() => router.push('/(tabs)/stations')} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Hero */}
        <View style={[styles.hero, { borderBottomColor: colors.border }]}>
          <View
            style={[
              styles.pill,
              { backgroundColor: colors.accentSoft, borderColor: 'rgba(16,185,129,0.35)' },
            ]}
          >
            <Zap color="#10b981" size={13} fill="#10b981" />
            <Text style={[styles.pillText, { color: colors.accentText }]}>
              {new Intl.NumberFormat('vi-VN').format(stats?.total ?? 20552)}+ trạm sạc &amp; tủ đổi pin toàn quốc
            </Text>
          </View>

          <Text style={[styles.h1, { color: colors.text }]}>
            Mạng lưới sạc xe điện{'\n'}
            <Text style={{ color: '#34d399' }}>thông minh tại Việt Nam</Text>
          </Text>

          <Text style={[styles.sub, { color: colors.textMuted }]}>
            Tra cứu trạm sạc ô tô, xe máy điện và tủ đổi pin trên toàn quốc, so sánh thông số xe từ nguồn chính hãng và tính chi phí điện vs xăng trước khi lăn bánh.
          </Text>

          {/* Search box */}
          <View
            style={[
              styles.searchWrap,
              { backgroundColor: colors.cardAlt, borderColor: colors.border },
            ]}
          >
            <Search color={colors.textMuted} size={17} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Nhập tên tỉnh, đường (VD: Nam Định)..."
              placeholderTextColor={colors.textMuted}
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() =>
                router.push({ pathname: '/(tabs)/stations', params: { q: query.trim() } })
              }
            />
          </View>
          <Pressable
            onPress={() =>
              router.push({ pathname: '/(tabs)/stations', params: { q: query.trim() } })
            }
            style={styles.searchBtn}
          >
            <Text style={styles.searchBtnText}>Tìm kiếm</Text>
          </Pressable>

          {/* Quick CTAs */}
          <View style={styles.ctaRow}>
            <Pressable
              onPress={() => router.push('/(tabs)/stations')}
              style={[
                styles.ctaPrimary,
                { backgroundColor: colors.mode === 'dark' ? '#ffffff' : '#059669' },
              ]}
            >
              <LocateFixed
                color={colors.mode === 'dark' ? '#059669' : '#ffffff'}
                size={15}
              />
              <Text
                style={{
                  color: colors.mode === 'dark' ? '#020617' : '#ffffff',
                  fontSize: 12.5,
                  fontWeight: '700',
                }}
              >
                Tìm trạm gần tôi
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/(tabs)/vehicles')}
              style={[
                styles.ctaSecondary,
                { backgroundColor: colors.cardAlt, borderColor: colors.border },
              ]}
            >
              <Car color="#2dd4bf" size={15} />
              <Text style={{ color: colors.text, fontSize: 12.5, fontWeight: '700' }}>
                Khám phá xe điện
              </Text>
            </Pressable>
          </View>

          {/* 3 Live Stats */}
          <View style={styles.statsRow}>
            <View
              style={[
                styles.statCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.statNum, { color: '#34d399' }]}>
                {new Intl.NumberFormat('vi-VN').format(stats?.vgreen ?? 19965)}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                VinFast · V-Green
              </Text>
            </View>
            <View
              style={[
                styles.statCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.statNum, { color: '#2dd4bf' }]}>
                {new Intl.NumberFormat('vi-VN').format(stats?.publicOther ?? 530)}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                Hãng khác &amp; Đổi pin
              </Text>
            </View>
            <View
              style={[
                styles.statCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.statNum, { color: '#38bdf8' }]}>79+</Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                Mẫu xe điện VN
              </Text>
            </View>
          </View>

          <VietnamHeroMap />
        </View>

        {/* Mini EV vs Gas Calculator */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Ước tính chi phí Điện vs Xăng
          </Text>
          <View
            style={[
              styles.calcCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.calcSub, { color: colors.textMuted }]}>
              Quãng đường/tháng: <Text style={{ color: colors.text, fontWeight: '700' }}>{kmPerMonth} km</Text>
            </Text>
            <View style={styles.kmRow}>
              {[500, 1000, 2000, 3000].map((km) => (
                <Pressable
                  key={km}
                  onPress={() => setKmPerMonth(km)}
                  style={[
                    styles.kmChip,
                    {
                      backgroundColor: kmPerMonth === km ? '#059669' : colors.cardAlt,
                      borderColor: kmPerMonth === km ? '#059669' : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: kmPerMonth === km ? '#ffffff' : colors.textMuted,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {km} km
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.costGrid}>
              <View style={[styles.costBox, { backgroundColor: colors.accentSoft }]}>
                <Text style={[styles.costLabel, { color: colors.accentText }]}>Sạc điện</Text>
                <Text style={[styles.costVal, { color: colors.accentText }]}>
                  {new Intl.NumberFormat('vi-VN').format(evCostVnd)}đ
                </Text>
              </View>
              <View style={[styles.costBox, { backgroundColor: colors.cardAlt }]}>
                <Text style={[styles.costLabel, { color: colors.textMuted }]}>Đổ xăng</Text>
                <Text style={[styles.costVal, { color: colors.text }]}>
                  {new Intl.NumberFormat('vi-VN').format(gasCostVnd)}đ
                </Text>
              </View>
            </View>
            <Text style={{ color: '#10b981', fontSize: 13, fontWeight: '700' }}>
              Tiết kiệm ước tính ~{new Intl.NumberFormat('vi-VN').format(savedVnd)}đ/tháng
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { paddingBottom: 90 },
  hero: { padding: 16, gap: 12, borderBottomWidth: 1 },
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  pillText: { fontSize: 11.5, fontWeight: '700' },
  h1: { fontSize: 28, fontWeight: '900', lineHeight: 34, letterSpacing: -0.5 },
  sub: { fontSize: 13.5, lineHeight: 20 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
    marginTop: 4,
  },
  searchInput: { flex: 1, fontSize: 13.5 },
  searchBtn: {
    backgroundColor: '#059669',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  searchBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  ctaRow: { flexDirection: 'row', gap: 10 },
  ctaPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    paddingVertical: 12,
  },
  ctaSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
  },
  statsRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  statCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
    gap: 2,
  },
  statNum: { fontSize: 16, fontWeight: '800' },
  statLabel: { fontSize: 10.5 },
  section: { padding: 16, gap: 10 },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  calcCard: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  calcSub: { fontSize: 13 },
  kmRow: { flexDirection: 'row', gap: 8 },
  kmChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 7,
    alignItems: 'center',
  },
  costGrid: { flexDirection: 'row', gap: 10 },
  costBox: { flex: 1, borderRadius: 12, padding: 10, gap: 2 },
  costLabel: { fontSize: 11, fontWeight: '600' },
  costVal: { fontSize: 15, fontWeight: '800' },
});
