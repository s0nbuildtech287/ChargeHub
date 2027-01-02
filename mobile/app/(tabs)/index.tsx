import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Bot,
  Calculator,
  Car,
  LocateFixed,
  MapPin,
  MessageSquare,
  Navigation,
  Search,
  ShieldCheck,
  Zap,
} from 'lucide-react-native';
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
import type { StationStats, Vehicle } from '@/lib/types';

export default function DiscoverScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [stats, setStats] = useState<StationStats | null>(null);
  const [featuredVehicles, setFeaturedVehicles] = useState<Vehicle[]>([]);
  const [kmPerMonth, setKmPerMonth] = useState(1000);

  useEffect(() => {
    mobileApi.getStats().then(setStats).catch(() => {});
    mobileApi
      .listVehicles()
      .then((list) => setFeaturedVehicles(list.slice(0, 4)))
      .catch(() => {});
  }, []);

  const evCostVnd = Math.round((kmPerMonth / 100) * 14 * 3858);
  const gasCostVnd = Math.round((kmPerMonth / 100) * 6.5 * 22500);
  const savedVnd = Math.max(0, gasCostVnd - evCostVnd);

  const formatVehiclePrice = (v: Vehicle) => {
    const prices = (v.variants || []).map((x) => x.priceVnd || 0).filter((p) => p > 0);
    if (prices.length === 0) return 'Tham khảo hãng';
    const minVnd = Math.min(...prices);
    if (minVnd >= 1_000_000_000) return `Từ ${(minVnd / 1_000_000_000).toFixed(2)} tỷ`;
    return `Từ ${Math.round(minVnd / 1_000_000)} triệu`;
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <ChargeHubHeader onSearchPress={() => router.push('/(tabs)/stations')} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* 1. Hero + 63-Province Vietnam Map */}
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

        {/* 2. Storytelling Chapter 1: Bản đồ & Dẫn đường thông minh */}
        <View style={styles.section}>
          <Text style={styles.chapterTag}>01 · BẢN ĐỒ &amp; DẪN ĐƯỜNG</Text>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Không bao giờ lo hết pin giữa hành trình
          </Text>
          <View
            style={[
              styles.storyCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.storyIconRow}>
              <View style={[styles.storyIcon, { backgroundColor: colors.accentSoft }]}>
                <MapPin color="#10b981" size={20} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.storyTitle, { color: colors.text }]}>
                  Phủ sóng 63 tỉnh thành
                </Text>
                <Text style={[styles.storyDesc, { color: colors.textMuted }]}>
                  Phân tách rõ trạm sạc Ô tô điện, Xe máy điện (V-Green &amp; Tư nhân) và Tủ đổi pin.
                </Text>
              </View>
            </View>
            <View style={styles.storyIconRow}>
              <View style={[styles.storyIcon, { backgroundColor: 'rgba(14,165,233,0.14)' }]}>
                <Navigation color="#38bdf8" size={20} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.storyTitle, { color: colors.text }]}>
                  Dẫn đường riêng cho Ô tô &amp; Xe máy
                </Text>
                <Text style={[styles.storyDesc, { color: colors.textMuted }]}>
                  Xe máy tự động tránh cao tốc, đọc chỉ dẫn rẽ bằng giọng nói tiếng Việt theo GPS thời gian thực.
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => router.push('/(tabs)/stations')}
              style={styles.linkBtn}
            >
              <Text style={styles.linkBtnText}>Mở bản đồ trạm sạc</Text>
              <ArrowRight color="#10b981" size={15} />
            </Pressable>
          </View>
        </View>

        {/* 3. Storytelling Chapter 2: Danh mục Xe điện nổi bật */}
        <View style={styles.section}>
          <Text style={styles.chapterTag}>02 · HỆ SINH THÁI XE ĐIỆN</Text>
          <View style={styles.rowBetween}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Thông số xe chính hãng
            </Text>
            <Pressable onPress={() => router.push('/(tabs)/vehicles')}>
              <Text style={{ color: '#10b981', fontSize: 12.5, fontWeight: '700' }}>
                Xem tất cả →
              </Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 10, paddingVertical: 4 }}
          >
            {featuredVehicles.map((v) => {
              const range = Math.max(0, ...(v.variants || []).map((x) => x.rangeKm || 0));
              return (
                <Pressable
                  key={v.id}
                  onPress={() => router.push('/(tabs)/vehicles')}
                  style={[
                    styles.vehCard,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <Text style={{ color: '#10b981', fontSize: 11, fontWeight: '700' }}>
                    {v.vehicleType === 'CAR' ? 'Ô tô điện' : 'Xe máy điện'}
                  </Text>
                  <Text style={[styles.vehName, { color: colors.text }]} numberOfLines={1}>
                    {v.name}
                  </Text>
                  <Text style={{ color: '#34d399', fontSize: 13, fontWeight: '700' }}>
                    {formatVehiclePrice(v)}
                  </Text>
                  <Text style={{ color: colors.textMuted, fontSize: 11.5, marginTop: 4 }}>
                    Tầm chạy: {range > 0 ? `${range} km` : 'Đang cập nhật'}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* 4. Storytelling Chapter 3: Mini Calculator Điện vs Xăng */}
        <View style={styles.section}>
          <Text style={styles.chapterTag}>03 · TỐI ƯU CHI PHÍ</Text>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Ước tính chi phí Điện vs Xăng
          </Text>
          <View
            style={[
              styles.calcCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Calculator color="#10b981" size={16} />
              <Text style={[styles.calcSub, { color: colors.textMuted }]}>
                Quãng đường/tháng:{' '}
                <Text style={{ color: colors.text, fontWeight: '700' }}>{kmPerMonth} km</Text>
              </Text>
            </View>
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

        {/* 5. Storytelling Chapter 4: Cộng đồng & Trợ lý AI */}
        <View style={styles.section}>
          <Text style={styles.chapterTag}>04 · CỘNG ĐỒNG &amp; TRỢ LÝ AI</Text>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Kết nối tài xế xe điện toàn quốc
          </Text>
          <View
            style={[
              styles.storyCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.storyIconRow}>
              <View style={[styles.storyIcon, { backgroundColor: colors.accentSoft }]}>
                <MessageSquare color="#10b981" size={20} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.storyTitle, { color: colors.text }]}>
                  Diễn đàn &amp; Báo trạm cộng đồng
                </Text>
                <Text style={[styles.storyDesc, { color: colors.textMuted }]}>
                  Cập nhật tình trạng trạm sạc trống/đông, đánh giá thực tế và đóng góp trạm mới.
                </Text>
              </View>
            </View>
            <View style={styles.storyIconRow}>
              <View style={[styles.storyIcon, { backgroundColor: 'rgba(139,92,246,0.16)' }]}>
                <Bot color="#a78bfa" size={20} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.storyTitle, { color: colors.text }]}>
                  Trợ lý ChargeHub AI 24/7
                </Text>
                <Text style={[styles.storyDesc, { color: colors.textMuted }]}>
                  Hỏi nhanh trạm sạc theo tỉnh/đường hoặc tư vấn chọn xe phù hợp nhu cầu.
                </Text>
              </View>
            </View>
            <View style={styles.storyIconRow}>
              <View style={[styles.storyIcon, { backgroundColor: 'rgba(56,189,248,0.14)' }]}>
                <ShieldCheck color="#38bdf8" size={20} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.storyTitle, { color: colors.text }]}>
                  Dữ liệu xác thực minh bạch
                </Text>
                <Text style={[styles.storyDesc, { color: colors.textMuted }]}>
                  Tách biệt rõ nguồn V-Green chính hãng, trạm tư nhân và ước tính giá tham khảo.
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => router.push('/(tabs)/forum')}
              style={styles.linkBtn}
            >
              <Text style={styles.linkBtnText}>Tham gia Diễn đàn</Text>
              <ArrowRight color="#10b981" size={15} />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { paddingBottom: 95 },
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
  section: { paddingHorizontal: 16, paddingTop: 20, gap: 10 },
  chapterTag: { fontSize: 11, fontWeight: '800', color: '#10b981', letterSpacing: 0.6 },
  sectionTitle: { fontSize: 18, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  storyCard: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 14 },
  storyIconRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  storyIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyTitle: { fontSize: 14.5, fontWeight: '700' },
  storyDesc: { fontSize: 12.5, lineHeight: 18, marginTop: 2 },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148,163,184,0.18)',
  },
  linkBtnText: { color: '#10b981', fontSize: 13.5, fontWeight: '700' },
  vehCard: {
    width: 175,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 3,
  },
  vehName: { fontSize: 14.5, fontWeight: '800' },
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
