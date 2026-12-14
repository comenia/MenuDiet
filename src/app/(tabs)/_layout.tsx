import { Tabs } from 'expo-router/js-tabs';
import { Text, type ColorValue } from 'react-native';

import { Colors } from '@/constants/theme';

function TabIcon({ glyph, color }: { glyph: string; color: ColorValue }) {
  return <Text style={{ fontSize: 18, color }}>{glyph}</Text>;
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarStyle: { backgroundColor: Colors.card },
      }}>
      <Tabs.Screen
        name="index"
        options={{ title: '오늘', tabBarIcon: ({ color }) => <TabIcon glyph="◉" color={color} /> }}
      />
      <Tabs.Screen
        name="journal"
        options={{ title: '기록', tabBarIcon: ({ color }) => <TabIcon glyph="☰" color={color} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: '내 정보', tabBarIcon: ({ color }) => <TabIcon glyph="◎" color={color} /> }}
      />
    </Tabs>
  );
}
