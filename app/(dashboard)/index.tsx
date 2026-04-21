import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { DashboardTheme } from '@/constants/dashboard-theme';
import { fetchDashboardStats, DashboardData } from '@/services/dashboard-api';

type StatCardProps = {
  label: string;
  value: number;
  icon: React.ReactNode;
  accent: string;
  compact?: boolean;
};

function StatCard({ label, value, icon, accent, compact = false }: StatCardProps) {
  return (
    <View style={[styles.card, compact ? styles.cardCompact : null, { borderLeftColor: accent }]}>
      <View style={[styles.cardIconWrap, { backgroundColor: accent + '22' }]}>{icon}</View>
      <View style={styles.cardBody}>
        <Text style={[styles.cardValue, compact ? styles.cardValueCompact : null]}>{value}</Text>
        <Text style={styles.cardLabel}>{label}</Text>
      </View>
    </View>
  );
}

export default function DashboardScreen() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const result = await fetchDashboardStats();
      setData(result);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load dashboard.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={DashboardTheme.primary} />
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error ?? 'No data found.'}</Text>
      </View>
    );
  }

  const { totalReviews, overallAverageRating, averageRatingBreakdown } = data;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => load(true)}
          colors={[DashboardTheme.primary]}
          tintColor={DashboardTheme.primary}
        />
      }>
      <Text style={styles.sectionTitle}>Overview</Text>
      <View style={styles.cardsRow}>
        <StatCard
          label="Total Reviews"
          value={totalReviews}
          accent={DashboardTheme.primary}
          icon={<Ionicons name="star" size={22} color={DashboardTheme.primary} />}
        />
        <StatCard
          label="Avg Rating"
          value={overallAverageRating}
          accent={DashboardTheme.primaryAccent}
          icon={<Ionicons name="bar-chart" size={22} color={DashboardTheme.primaryAccent} />}
        />
      </View>

      <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Rating Breakdown</Text>
      <View style={styles.breakdownGrid}>
        <StatCard
          label="Overall Experience"
          value={averageRatingBreakdown.overallExperience}
          accent={DashboardTheme.primary}
          compact
          icon={<Ionicons name="happy-outline" size={20} color={DashboardTheme.primary} />}
        />
        <StatCard
          label="Food Quality"
          value={averageRatingBreakdown.foodQuality}
          accent={DashboardTheme.primary}
          compact
          icon={<Ionicons name="restaurant-outline" size={20} color={DashboardTheme.primary} />}
        />
        <StatCard
          label="Service"
          value={averageRatingBreakdown.service}
          accent={DashboardTheme.primary}
          compact
          icon={<Ionicons name="hand-left-outline" size={20} color={DashboardTheme.primary} />}
        />
        <StatCard
          label="Ambiance"
          value={averageRatingBreakdown.ambiance}
          accent={DashboardTheme.primary}
          compact
          icon={<Ionicons name="sparkles-outline" size={20} color={DashboardTheme.primary} />}
        />
        <StatCard
          label="Environment"
          value={averageRatingBreakdown.environment}
          accent={DashboardTheme.primary}
          compact
          icon={<Ionicons name="leaf-outline" size={20} color={DashboardTheme.primary} />}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: DashboardTheme.background,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: DashboardTheme.background,
  },
  errorText: {
    color: DashboardTheme.danger,
    fontSize: 15,
    textAlign: 'center',
    marginHorizontal: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: DashboardTheme.text,
    marginBottom: 12,
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  card: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  cardCompact: {
    minWidth: '48%',
    flexBasis: '48%',
  },
  cardIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
  },
  cardValue: {
    fontSize: 22,
    fontWeight: '700',
    color: DashboardTheme.text,
  },
  cardValueCompact: {
    fontSize: 18,
  },
  cardLabel: {
    fontSize: 12,
    color: DashboardTheme.subtext,
    marginTop: 2,
  },
  breakdownGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
});
