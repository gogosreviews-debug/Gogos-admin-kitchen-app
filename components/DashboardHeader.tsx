
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StatusBar,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { DashboardTheme } from '@/constants/dashboard-theme';

type Props = {
  onLogoutPress: () => void;
  title?: string;
};

export default function DashboardHeader({ onLogoutPress, title = 'Dashboard' }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.logoWrap}>
        <Image
          source={require('../public/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>
      <Text style={styles.title}>{title}</Text>
      <TouchableOpacity onPress={onLogoutPress} style={styles.logoutBtn}>
        <Ionicons name="log-out-outline" size={22} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DashboardTheme.primary,
    paddingTop: STATUS_BAR_HEIGHT + 10,
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  logoWrap: {
    width: 46,
    height: 34,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  logo: {
    width: 34,
    height: 34,
    transform: [{ scale: 1.32 }],
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  logoutBtn: {
    width: 46,
    alignItems: 'flex-end',
    paddingVertical: 2,
  },
});
