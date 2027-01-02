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
import type { AppUser } from '@/lib/types';

export default function ProfileScreen() {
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
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Tài khoản ChargeHub</Text>
        <Text style={styles.sub}>API: {API_BASE}</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#059669" />
        </View>
      ) : user ? (
        <View style={styles.card}>
          <Text style={styles.name}>{user.displayName}</Text>
          <Text style={styles.email}>{user.email}</Text>
          <Text style={styles.role}>Vai trò: {user.role}</Text>
          <Pressable onPress={() => void logout()} style={styles.logoutBtn}>
            <Text style={styles.logoutText}>Đăng xuất</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.formTitle}>
            {mode === 'login' ? 'Đăng nhập' : 'Đăng ký tài khoản'}
          </Text>
          {mode === 'register' && (
            <TextInput
              style={styles.input}
              placeholder="Tên hiển thị"
              placeholderTextColor="#94a3b8"
              value={displayName}
              onChangeText={setDisplayName}
            />
          )}
          <TextInput
            style={styles.input}
            placeholder="Email hoặc username (VD: user1)"
            placeholderTextColor="#94a3b8"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={styles.input}
            placeholder="Mật khẩu"
            placeholderTextColor="#94a3b8"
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
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16 },
  header: { paddingTop: 36, marginBottom: 16 },
  title: { fontSize: 22, fontWeight: '800', color: '#0f172a' },
  sub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  formTitle: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  input: {
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0f172a',
  },
  primaryBtn: {
    backgroundColor: '#059669',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  switchText: { textAlign: 'center', color: '#059669', fontSize: 13, fontWeight: '600', marginTop: 4 },
  name: { fontSize: 20, fontWeight: '800', color: '#0f172a' },
  email: { fontSize: 14, color: '#64748b' },
  role: { fontSize: 13, fontWeight: '700', color: '#059669' },
  logoutBtn: {
    marginTop: 8,
    backgroundColor: '#fee2e2',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  logoutText: { color: '#dc2626', fontSize: 14, fontWeight: '700' },
});
