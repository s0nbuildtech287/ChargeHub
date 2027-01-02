import { useRouter } from 'expo-router';
import { Moon, Search, Sun, User, Zap } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/lib/ThemeContext';

export function ChargeHubHeader({ onSearchPress }: { onSearchPress?: () => void }) {
  const { theme, colors, toggleTheme } = useTheme();
  const router = useRouter();

  return (
    <View
      style={[
        styles.header,
        { backgroundColor: colors.bg, borderBottomColor: colors.border },
      ]}
    >
      <Pressable
        onPress={() => router.push('/(tabs)')}
        style={styles.brandRow}
      >
        <View style={styles.logoBadge}>
          <Zap color="#ffffff" size={16} fill="#ffffff" />
        </View>
        <Text style={[styles.brandText, { color: colors.text }]}>
          Charge<Text style={{ color: '#10b981' }}>Hub</Text>
        </Text>
      </Pressable>

      <View style={styles.actions}>
        {onSearchPress && (
          <Pressable
            onPress={onSearchPress}
            style={[
              styles.iconBtn,
              { backgroundColor: colors.cardAlt, borderColor: colors.border },
            ]}
          >
            <Search color={colors.textMuted} size={17} />
          </Pressable>
        )}
        <Pressable
          onPress={toggleTheme}
          style={[
            styles.iconBtn,
            { backgroundColor: colors.cardAlt, borderColor: colors.border },
          ]}
        >
          {theme === 'dark' ? (
            <Sun color="#fbbf24" size={17} />
          ) : (
            <Moon color="#334155" size={17} />
          )}
        </Pressable>
        <Pressable
          onPress={() => router.push('/modal')}
          style={[styles.userBtn, { backgroundColor: '#059669' }]}
        >
          <User color="#ffffff" size={17} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 46,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoBadge: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: '#059669',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
