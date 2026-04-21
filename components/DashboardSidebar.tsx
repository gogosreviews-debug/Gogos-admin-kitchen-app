import React from 'react';
import {
  Platform,
  StatusBar,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { DashboardTheme } from '@/constants/dashboard-theme';
import { clearTokens } from '@/services/auth-storage';

type NavItem = {
  label: string;
  iconLib: 'Ionicons' | 'MaterialCommunityIcons';
  iconName: string;
  route: string;
};

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard',          iconLib: 'Ionicons',                iconName: 'grid-outline',              route: '/(dashboard)' },
  { label: 'Waiters',            iconLib: 'Ionicons',                iconName: 'restaurant-outline',        route: '/(dashboard)/waiters' },
//   { label: 'Users',              iconLib: 'Ionicons',                iconName: 'people-outline',            route: '/(dashboard)/users' },
//   { label: 'Events',             iconLib: 'Ionicons',                iconName: 'mail-outline',              route: '/(dashboard)/events' },
    { label: 'Reviews',            iconLib: 'Ionicons',                iconName: 'star-half-outline',         route: '/(dashboard)/reviews' },
//   { label: 'Templates',          iconLib: 'MaterialCommunityIcons',  iconName: 'view-dashboard-outline',    route: '/(dashboard)/templates' },
//   { label: 'Background Color',   iconLib: 'Ionicons',                iconName: 'color-palette-outline',     route: '/(dashboard)/background-colors' },
//   { label: 'Stickers',           iconLib: 'MaterialCommunityIcons',  iconName: 'sticker-emoji',             route: '/(dashboard)/stickers' },
//   { label: 'Audio Library',      iconLib: 'Ionicons',                iconName: 'musical-notes-outline',     route: '/(dashboard)/audio-library' },
//   { label: 'Event Categories',   iconLib: 'Ionicons',                iconName: 'settings-outline',          route: '/(dashboard)/event-categories' },
//   { label: 'Popular Categories', iconLib: 'Ionicons',                iconName: 'star-outline',              route: '/(dashboard)/popular-category' },
//   { label: 'Invitation Packages',iconLib: 'Ionicons',                iconName: 'gift-outline',              route: '/(dashboard)/invitation-packages' },
//   { label: 'Pages',              iconLib: 'Ionicons',                iconName: 'document-text-outline',     route: '/(dashboard)/pages' },
//   { label: 'FAQs',               iconLib: 'Ionicons',                iconName: 'help-circle-outline',       route: '/(dashboard)/faqs' },
];

function NavIcon({ item, color }: { item: NavItem; color: string }) {
  if (item.iconLib === 'MaterialCommunityIcons') {
    return <MaterialCommunityIcons name={item.iconName as any} size={20} color={color} />;
  }
  return <Ionicons name={item.iconName as any} size={20} color={color} />;
}

type Props = {
  onClose?: () => void;
};

export default function DashboardSidebar({ onClose }: Props) {
  const router = useRouter();
  const pathname = usePathname();

  function navigate(route: string) {
    onClose?.();
    router.push(route as never);
  }

  function handleLogout() {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await clearTokens();
          onClose?.();
          router.replace('/login');
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.appName}>Gogos Admin</Text>
      </View>

      <ScrollView style={styles.nav} showsVerticalScrollIndicator={false}>
        {NAV_ITEMS.map((item) => {
          // usePathname() strips route groups like (dashboard), so /=(dashboard)/users → /users
          // and /(dashboard) → /
          const normalizedRoute = item.route.replace(/\/\([^)]+\)/g, '') || '/';
          const isActive = pathname === normalizedRoute;
          return (
          <TouchableOpacity
            key={item.label}
            style={[styles.navItem, isActive ? styles.navItemActive : null]}
            onPress={isActive ? undefined : () => navigate(item.route)}
            disabled={isActive}
            activeOpacity={isActive ? 1 : 0.7}>
            <View style={styles.navIcon}>
              <NavIcon item={item} color={isActive ? DashboardTheme.primary : DashboardTheme.text} />
            </View>
            <Text style={[styles.navLabel, isActive ? styles.navLabelActive : null]}>
              {item.label}
            </Text>
          </TouchableOpacity>
          );
        })}
      </ScrollView>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={20} color="#ef4444" />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

const STATUS_BAR_HEIGHT = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#faf8f9',
  },
  header: {
    backgroundColor: DashboardTheme.primary,
    paddingTop: STATUS_BAR_HEIGHT + 18,
    paddingBottom: 22,
    paddingHorizontal: 20,
  },
  appName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  nav: {
    flex: 1,
    paddingTop: 10,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 14,
  },
  navItemActive: {
    backgroundColor: DashboardTheme.primarySoft,
    borderLeftWidth: 4,
    borderLeftColor: DashboardTheme.primary,
  },
  navIcon: {
    width: 26,
    alignItems: 'center',
  },
  navLabel: {
    fontSize: 14,
    color: DashboardTheme.text,
    fontWeight: '500',
  },
  navLabelActive: {
    color: DashboardTheme.primary,
    fontWeight: '700',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  logoutText: {
    fontSize: 14,
    fontWeight: '600',
    color: DashboardTheme.danger,
  },
});
