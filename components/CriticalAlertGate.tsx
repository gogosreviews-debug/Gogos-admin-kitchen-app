import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { io, Socket } from 'socket.io-client';

import { DashboardTheme } from '@/constants/dashboard-theme';
import { getLoggedInRole } from '@/services/auth-jwt';
import { getAccessToken } from '@/services/auth-storage';
import {
  CriticalAlert,
  fetchActiveCriticalAlert,
  respondToCriticalAlert,
} from '@/services/critical-alerts-api';

const FALLBACK_BASE_URL = 'https://gogos-backend-review.onrender.com/api/';
const SOCKET_URL =
  process.env.EXPO_PUBLIC_SOCKET_URL ??
  (process.env.EXPO_PUBLIC_BASE_URL ?? FALLBACK_BASE_URL)
    .replace(/\/api\/?$/, '')
    .replace(/\/$/, '');
const CRITICAL_ALERT_EVENT = process.env.EXPO_PUBLIC_CRITICAL_ALERT_EVENT ?? 'critical-alert';
const CRITICAL_ALERT_CLEARED_EVENT =
  process.env.EXPO_PUBLIC_CRITICAL_ALERT_CLEARED_EVENT ?? 'critical-alert-cleared';
const CRITICAL_ALERT_SUBSCRIBE_EVENT =
  process.env.EXPO_PUBLIC_CRITICAL_ALERT_SUBSCRIBE_EVENT ?? 'subscribe-critical-alerts';
const POLL_INTERVAL_MS = 15000;
const CRITICAL_ALERT_ROLE = 20;

function formatDate(value?: string) {
  if (!value) return '-';

  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
}

function formatValue(value?: string | number | null) {
  if (value === null || value === undefined || value === '') return '-';
  return String(value);
}

function normalizeAlert(payload: any): CriticalAlert | null {
  if (!payload) return null;

  const source = payload.data ?? payload;
  if (!source || !source._id) return null;

  return source as CriticalAlert;
}

function AlertRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export default function CriticalAlertGate() {
  const [role, setRole] = useState<number | null>(null);
  const [alert, setAlert] = useState<CriticalAlert | null>(null);
  const [isResponding, setIsResponding] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refreshActiveAlert = useCallback(async () => {
    try {
      const nextAlert = await fetchActiveCriticalAlert();
      setAlert(nextAlert);
      setLoadError(null);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Failed to load critical alert');
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const setup = async () => {
      const nextRole = await getLoggedInRole();
      if (!isMounted) return;

      setRole(nextRole);

      if (nextRole !== CRITICAL_ALERT_ROLE) {
        setAlert(null);
        return;
      }

      await refreshActiveAlert();

      const token = await getAccessToken();
      if (!isMounted || !token) return;

      const socket = io(SOCKET_URL, {
        transports: ['websocket'],
        auth: { token, role: nextRole },
        query: { role: String(nextRole) },
      });

      socket.on('connect', () => {
        socket.emit(CRITICAL_ALERT_SUBSCRIBE_EVENT, { role: nextRole });
      });

      socket.on(CRITICAL_ALERT_EVENT, async (payload) => {
        const nextAlert = normalizeAlert(payload);
        if (nextAlert) {
          setAlert(nextAlert);
          setLoadError(null);
          return;
        }

        await refreshActiveAlert();
      });

      socket.on(CRITICAL_ALERT_CLEARED_EVENT, async () => {
        await refreshActiveAlert();
      });

      socketRef.current = socket;
      pollRef.current = setInterval(() => {
        refreshActiveAlert();
      }, POLL_INTERVAL_MS);
    };

    setup();

    return () => {
      isMounted = false;

      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }

      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [refreshActiveAlert]);

  const review = useMemo(() => {
    if (!alert) return null;
    return typeof alert.reviewId === 'object' && alert.reviewId ? alert.reviewId : null;
  }, [alert]);

  const title = alert?.message ?? 'A customer submitted a critical review rated 2 stars or below.';
  const reviewerName = formatValue(review?.name ?? alert?.customerName);
  const reviewerEmail = formatValue(review?.email ?? alert?.customerEmail);
  const phone = formatValue(review?.phone ?? alert?.customerPhone);
  const averageRating = formatValue(alert?.averageRating);
  const overallExperience = formatValue(review?.overallExperience);
  const comments = formatValue(review?.additionalComments);
  const whatWentWrong =
    review?.whatWentWrong?.length
      ? review.whatWentWrong.join(', ')
      : '-';
  const whatWentWrongDetails = formatValue(review?.whatWentWrongDetails);
  const createdAt = formatDate(alert?.createdAt ?? review?.createdAt);

  const handleRefresh = useCallback(async () => {
    if (isRefreshing) return;
    try {
      setIsRefreshing(true);
      await refreshActiveAlert();
    } finally {
      setIsRefreshing(false);
    }
  }, [isRefreshing, refreshActiveAlert]);

  const handleAcknowledge = useCallback(async () => {
    if (!alert?._id || isResponding) return;

    try {
      setIsResponding(true);
      await respondToCriticalAlert(alert._id);
      // Clear current alert immediately so the modal closes
      setAlert(null);
      setLoadError(null);
      // Then re-fetch in case another alert is pending
      const next = await fetchActiveCriticalAlert();
      setAlert(next);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Failed to respond to critical alert');
    } finally {
      setIsResponding(false);
    }
  }, [alert?._id, isResponding]);

  if (role !== CRITICAL_ALERT_ROLE) {
    return null;
  }

  return (
    <Modal
      animationType="fade"
      transparent
      visible={Boolean(alert)}
      statusBarTranslucent
      onRequestClose={() => {}}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} />
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.headerBadge}>
              <Ionicons name="warning" size={16} color="#fff" />
              <Text style={styles.headerBadgeText}>Critical Alert</Text>
            </View>
            <View style={styles.headerRight}>
              <Text style={styles.lockText}>Role 20 response required</Text>
              <TouchableOpacity onPress={handleRefresh} disabled={isRefreshing} style={styles.refreshButton}>
                {isRefreshing
                  ? <ActivityIndicator size={14} color="#991b1b" />
                  : <Ionicons name="refresh-outline" size={16} color="#991b1b" />}
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>Other actions stay blocked until this alert is acknowledged.</Text>

          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            <AlertRow label="Reviewer" value={reviewerName} />
            <AlertRow label="Email" value={reviewerEmail} />
            <AlertRow label="Phone" value={phone} />
            <AlertRow label="Average Rating" value={averageRating} />
            <AlertRow label="Overall Experience" value={overallExperience} />
            <AlertRow label="What Went Wrong" value={whatWentWrong} />
            <AlertRow label="Details" value={whatWentWrongDetails} />
            <AlertRow label="Comments" value={comments} />
            <AlertRow label="Submitted At" value={createdAt} />
            {loadError ? <Text style={styles.errorText}>{loadError}</Text> : null}
          </ScrollView>

          <TouchableOpacity
            style={[styles.primaryButton, isResponding && styles.buttonDisabled]}
            onPress={handleAcknowledge}
            disabled={isResponding}>
            {isResponding ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.primaryButtonText}>Acknowledge Alert</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    paddingHorizontal: 18,
  },
  card: {
    maxHeight: '82%',
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#dc2626',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  headerBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lockText: {
    color: '#991b1b',
    fontSize: 12,
    fontWeight: '600',
  },
  refreshButton: {
    padding: 2,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 14,
  },
  scroll: {
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  rowLabel: {
    flex: 1,
    fontSize: 13,
    color: '#6b7280',
  },
  rowValue: {
    flex: 1.5,
    textAlign: 'right',
    fontSize: 13,
    color: '#111827',
    fontWeight: '500',
  },
  errorText: {
    color: DashboardTheme.danger,
    fontSize: 13,
    marginTop: 12,
    textAlign: 'center',
  },
  primaryButton: {
    backgroundColor: DashboardTheme.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
});
