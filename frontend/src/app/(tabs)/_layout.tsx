import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapPin, SlidersHorizontal, User } from 'lucide-react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useResponsive } from '../../hooks/useResponsive';
import { colors, spacing, typography } from '../../constants/theme';

type TabBarRenderer = NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>;

const TAB_LABELS: Record<string, string> = {
  index: 'Explorar',
  gestao: 'Gestão',
  conta: 'Conta',
};

function renderTabIcon(routeName: string, focused: boolean) {
  const color = focused ? colors.primary : colors.inkMuted;
  const strokeWidth = focused ? 2.2 : 1.8;

  switch (routeName) {
    case 'index':
      return <MapPin size={22} color={color} strokeWidth={strokeWidth} />;
    case 'gestao':
      return <SlidersHorizontal size={22} color={color} strokeWidth={strokeWidth} />;
    case 'conta':
      return <User size={22} color={color} strokeWidth={strokeWidth} />;
    default:
      return <MapPin size={22} color={color} strokeWidth={strokeWidth} />;
  }
}

export default function TabsLayout() {
  const { isMobile } = useResponsive();
  const { isAuthenticated, usuario } = useAuth();
  const insets = useSafeAreaInsets();

  const canAccessGestao =
    isAuthenticated && (usuario?.tipo === 'admin' || usuario?.tipo === 'parceiro');

  const renderCustomTabBar: TabBarRenderer = ({
    state,
    emitter,
    navigateToTab,
  }) => {
    if (!isMobile) {
      return null;
    }

    const visibleRoutes = state.routes.filter(
      (route) => route.name !== 'gestao' || canAccessGestao
    );

    return (
      <View
        style={[
          styles.tabBar,
          { paddingBottom: Math.max(insets.bottom, spacing.xs) },
        ]}
        accessibilityRole="tablist"
      >
        {visibleRoutes.map((route) => {
          const routeIndex = state.routes.findIndex((r) => r.key === route.key);
          const isFocused = state.index === routeIndex;
          const label = TAB_LABELS[route.name] ?? route.name;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={label}
              style={({ pressed }) => [
                styles.tabItem,
                pressed && styles.tabItemPressed,
              ]}
            >
              {renderTabIcon(route.name, isFocused)}
              <Text
                numberOfLines={1}
                style={[styles.tabLabel, isFocused && styles.tabLabelActive]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  };

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={renderCustomTabBar}
    >
      <Tabs.Screen name="index" options={{ title: 'Explorar' }} />
      <Tabs.Screen
        name="gestao"
        options={{
          title: 'Gestão',
          href: canAccessGestao ? undefined : null,
        }}
      />
      <Tabs.Screen name="conta" options={{ title: 'Conta' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.xs,
    minHeight: 62,
  },
  tabItem: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: spacing.xs,
  },
  tabItemPressed: {
    opacity: 0.7,
  },
  tabLabel: {
    fontFamily: typography.sans,
    fontSize: 11,
    fontWeight: '500',
    color: colors.inkMuted,
  },
  tabLabelActive: {
    color: colors.primary,
    fontWeight: '700',
  },
});
