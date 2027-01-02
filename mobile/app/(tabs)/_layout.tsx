import { Tabs } from 'expo-router';
import { Car, Compass, MapPin, MessageSquare } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { FloatingChatbot } from '@/components/ChatbotModal';
import { useTheme } from '@/lib/ThemeContext';

export default function TabLayout() {
  const { colors } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: '#10b981',
          tabBarInactiveTintColor: colors.textMuted,
          headerShown: false,
          tabBarStyle: {
            borderTopColor: colors.border,
            backgroundColor: colors.bg,
            height: 62,
            paddingBottom: 7,
            paddingTop: 6,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Khám phá',
            tabBarIcon: ({ color, size }) => <Compass color={color} size={size} />,
          }}
        />
        <Tabs.Screen
          name="stations"
          options={{
            title: 'Trạm sạc',
            tabBarIcon: ({ color, size }) => <MapPin color={color} size={size} />,
          }}
        />
        <Tabs.Screen
          name="vehicles"
          options={{
            title: 'Xe điện',
            tabBarIcon: ({ color, size }) => <Car color={color} size={size} />,
          }}
        />
        <Tabs.Screen
          name="forum"
          options={{
            title: 'Diễn đàn',
            tabBarIcon: ({ color, size }) => <MessageSquare color={color} size={size} />,
          }}
        />
        <Tabs.Screen name="assistant" options={{ href: null }} />
        <Tabs.Screen name="profile" options={{ href: null }} />
        <Tabs.Screen name="two" options={{ href: null }} />
      </Tabs>
      <FloatingChatbot />
    </View>
  );
}
