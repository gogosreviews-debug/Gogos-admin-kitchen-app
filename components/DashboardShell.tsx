import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import React, { ReactNode, useEffect, useRef, useState } from 'react';
import {
  Alert,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import CriticalAlertGate from '@/components/CriticalAlertGate';
import DashboardHeader from '@/components/DashboardHeader';
import { DashboardTheme } from '@/constants/dashboard-theme';
import { clearTokens } from '@/services/auth-storage';

type Props = {
  children: ReactNode;
};

const BOTTOM_NAV_ITEMS = [
  { label: 'Dashboard', icon: 'grid-outline', route: '/(dashboard)', normalizedRoute: '/' },
  { label: 'Waiters', icon: 'restaurant-outline', route: '/(dashboard)/waiters', normalizedRoute: '/waiters' },
  { label: 'Reviews', icon: 'star-half-outline', route: '/(dashboard)/reviews', normalizedRoute: '/reviews' },
] as const;

function getHeaderTitle(pathname: string) {
  if (pathname === '/') return 'Dashboard';
  if (pathname === '/waiters') return 'Waiters';
  if (pathname === '/reviews') return 'Reviews';

  const cleaned = pathname.replace(/^\//, '');
  if (!cleaned) return 'Dashboard';

  return cleaned
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export default function DashboardShell({ children }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const normalizedPathname = pathname.replace(/\/\([^)]+\)/g, '') || '/';
  const title = getHeaderTitle(normalizedPathname);
  const [isTabTransitioning, setIsTabTransitioning] = useState(false);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    setIsTabTransitioning(false);
  }, [normalizedPathname]);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  async function handleLogoutConfirm() {
    await clearTokens();
    router.replace('/login');
  }

  function handleLogout() {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: handleLogoutConfirm },
    ]);
  }

  function navigate(route: string, isActive: boolean) {
    if (isActive || isTabTransitioning) return;

    setIsTabTransitioning(true);
    router.replace(route as never);

    transitionTimerRef.current = setTimeout(() => {
      setIsTabTransitioning(false);
      transitionTimerRef.current = null;
    }, 450);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <DashboardHeader onLogoutPress={handleLogout} title={title} />

      <View style={styles.body}>
        <View style={styles.content}>{children}</View>
      </View>

      <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        {BOTTOM_NAV_ITEMS.map((item) => {
          const isActive = normalizedPathname === item.normalizedRoute;
          return (
            <TouchableOpacity
              key={item.label}
              style={styles.bottomNavItem}
              onPress={() => navigate(item.route, isActive)}
              disabled={isActive || isTabTransitioning}
              activeOpacity={isActive ? 1 : 0.75}>
              <Ionicons
                name={item.icon}
                size={20}
                color={isActive ? DashboardTheme.primary : '#6b7280'}
              />
              <Text style={[styles.bottomNavLabel, isActive && styles.bottomNavLabelActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <CriticalAlertGate />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: DashboardTheme.background,
  },
  body: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  bottomNav: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: DashboardTheme.border,
    backgroundColor: '#fff',
    paddingTop: 8,
    paddingHorizontal: 6,
  },
  bottomNavItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  bottomNavLabel: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  bottomNavLabelActive: {
    color: DashboardTheme.primary,
    fontWeight: '700',
  },
});