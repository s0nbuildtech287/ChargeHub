import React, { useEffect, useState } from 'react';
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
import { mobileApi } from '@/lib/api';
import { API_BASE } from '@/lib/config';
import { useTheme } from '@/lib/ThemeContext';
import type { AppUser } from '@/lib/types';

export default function AccountModalScreen() {
  const { colors } = useTheme();
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    mobileApi
      .me()
      .then((u) => setUser(u))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const submit = async () => {
    const rawEmail = email.trim();
    if (!rawEmail || !password) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tài khoản và mật khẩu.');
      return;
    }
    const normalizedEmail = rawEmail.includes('@') ? rawEmail : `${rawEmail}@chargehub.vn`;
    setSubmitting(true);
    try {
      const u =
        mode === 'login'
          ? await mobileApi.login(normalizedEmail, password)
          : await mobileApi.register(
              normalizedEmail,
              password,
              displayName.trim() || rawEmail
            );
      setUser(u);
    } catch (e) {
      Alert.alert('Thất bại', e instanceof Error ? e.message : 'Đăng nhập thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const logout = async () => {
    await mobileApi.logout();
    setUser(null);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Tài khoản ChargeHub</Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>API: {API_BASE}</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#059669" />
        </View>
      ) : user ? (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.name, { color: colors.text }]}>{user.displayName}</Text>
          <Text style={[styles.email, { color: colors.textMuted }]}>{user.email}</Text>
          <Text style={styles.role}>Vai trò: {user.role}</Text>
          <Pressable onPress={() => void logout()} style={styles.logoutBtn}>
            <Text style={styles.logoutText}>Đăng xuất</Text>
          </Pressable>
        </View>
      ) : (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.formTitle, { color: colors.text }]}>
            {mode === 'login' ? 'Đăng nhập' : 'Đăng ký tài khoản'}
          </Text>
          {mode === 'register' && (
            <TextInput
              style={[styles.input, { backgroundColor: colors.cardAlt, color: colors.text }]}
              placeholder="Tên hiển thị"
              placeholderTextColor={colors.textMuted}
              value={displayName}
              onChangeText={setDisplayName}
            />
          )}
          <TextInput
            style={[styles.input, { backgroundColor: colors.cardAlt, color: colors.text }]}
            placeholder="Email hoặc username (VD: user1)"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={[styles.input, { backgroundColor: colors.cardAlt, color: colors.text }]}
            placeholder="Mật khẩu"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          <Pressable
            disabled={submitting}
            onPress={() => void submit()}
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryText}>
              {submitting
                ? 'Đang xử lý...'
                : mode === 'login'
                ? 'Đăng nhập'
                : 'Tạo tài khoản'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setMode((m) => (m === 'login' ? 'register' : 'login'))}
          >
            <Text style={styles.switchText}>
              {mode === 'login'
                ? 'Chưa có tài khoản? Đăng ký ngay'
                : 'Đã có tài khoản? Đăng nhập'}
            </Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  header: { marginBottom: 16 },
  title: { fontSize: 22, fontWeight: '800' },
  sub: { fontSize: 12, marginTop: 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    borderRadius: 16,
    padding: 18,
    gap: 12,
    borderWidth: 1,
  },
  formTitle: { fontSize: 18, fontWeight: '700' },
  input: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  primaryBtn: {
    backgroundColor: '#059669',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  switchText: { textAlign: 'center', color: '#10b981', fontSize: 13, fontWeight: '600', marginTop: 4 },
  name: { fontSize: 20, fontWeight: '800' },
  email: { fontSize: 14 },
  role: { fontSize: 13, fontWeight: '700', color: '#10b981' },
  logoutBtn: {
    marginTop: 8,
    backgroundColor: 'rgba(225, 29, 72, 0.16)',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  logoutText: { color: '#fb7185', fontSize: 14, fontWeight: '700' },
});
