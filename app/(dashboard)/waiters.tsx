import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { DashboardTheme } from '@/constants/dashboard-theme';
import { getLoggedInRole } from '@/services/auth-jwt';
import { createWaiter, deleteWaiter, fetchWaiters, updateWaiter, Waiter, WaiterPayload } from '@/services/waiters-api';

function WaiterDetailModal({ waiter, onClose }: { waiter: Waiter; onClose: () => void }) {
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(48)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(sheetTranslateY, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [backdropOpacity, sheetTranslateY]);

  return (
    <Modal visible animationType="none" transparent statusBarTranslucent onRequestClose={onClose}>
      <View style={modal.container}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose}>
          <Animated.View style={[modal.backdrop, { opacity: backdropOpacity }]} />
        </Pressable>

        <Animated.View style={[modal.sheetWrap, { transform: [{ translateY: sheetTranslateY }] }]}>
        <View style={modal.sheet}>
          <View style={modal.header}>
            <Text style={modal.title}>Waiter Detail</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={DashboardTheme.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Row label="Full Name" value={waiter.fullName} />
            <Row label="Phone" value={waiter.phone} />
            <Row label="Average Rating" value={waiter.averageWaiterRating.toFixed(1)} />
            <Row label="Total Rating Score" value={String(waiter.totalRatingScore)} />
            <Row label="Total Rating Count" value={String(waiter.totalRatingCount)} />
          </ScrollView>
        </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={modal.row}>
      <Text style={modal.rowLabel}>{label}</Text>
      <Text style={modal.rowValue}>{value}</Text>
    </View>
  );
}

function Stars({ rating }: { rating: number }) {
  const rounded = Math.round(rating);

  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons
          key={i}
          name={i <= rounded ? 'star' : 'star-outline'}
          size={13}
          color={i <= rounded ? '#f59e0b' : '#d1d5db'}
        />
      ))}
    </View>
  );
}

// ─── Add / Edit Form Modal ───────────────────────────────────────────────────
function WaiterFormModal({
  visible,
  initial,
  onClose,
  onSaved,
}: {
  visible: boolean;
  initial: Waiter | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!initial;
  const [fullName, setFullName] = useState('');
  const [phone, setPhone]       = useState('');
  const [saving, setSaving]     = useState(false);

  useEffect(() => {
    if (visible) {
      setFullName(initial?.fullName ?? '');
      setPhone(initial?.phone ?? '');
    }
  }, [visible, initial]);

  const handleSave = async () => {
    if (!fullName.trim() || !phone.trim()) {
      Alert.alert('Validation', 'Full name and phone are required.');
      return;
    }
    const payload: WaiterPayload = {
      fullName: fullName.trim(),
      phone: phone.trim()
    };
    try {
      setSaving(true);
      if (isEdit && initial) {
        await updateWaiter(initial._id, payload);
      } else {
        await createWaiter(payload);
      }
      onSaved();
      onClose();
    } catch (e: any) {
      Alert.alert('Error', e.message ?? 'Failed to save waiter.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={form.backdrop} onPress={onClose}>
        <Pressable style={form.card} onPress={() => {}}>
          <Text style={form.title}>{isEdit ? 'Edit Waiter' : 'Add Waiter'}</Text>

          <View style={form.fieldWrap}>
            <Text style={form.label}>Full Name</Text>
            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder="Name"
              style={form.input}
            />
          </View>

          <View style={form.fieldWrap}>
            <Text style={form.label}>Phone</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="03xxxxxxxxx"
              keyboardType="phone-pad"
              style={form.input}
            />
          </View>

          {/* <View style={form.switchRow}>
            <Text style={form.label}>Active</Text>
            <Switch
              value={isActive}
              onValueChange={setIsActive}
              thumbColor={isActive ? DashboardTheme.primary : '#f3f4f6'}
            />
          </View> */}

          <View style={form.actionRow}>
            <TouchableOpacity style={form.cancelBtn} onPress={onClose}>
              <Text style={form.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[form.saveBtn, saving && form.disabledBtn]}
              onPress={handleSave}
              disabled={saving}>
              <Text style={form.saveText}>{saving ? 'Saving...' : 'Save'}</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ─── Screen ──────────────────────────────────────────────────────────────────
const PER_PAGE = 10;

export default function WaitersScreen() {
  const [waiters, setWaiters]         = useState<Waiter[]>([]);
  const [page, setPage]               = useState(1);
  const [totalPages, setTotalPages]   = useState(1);
  const [total, setTotal]             = useState(0);
  const [loading, setLoading]         = useState(true);
  const [refreshing, setRefreshing]   = useState(false);
  const [error, setError]             = useState<string | null>(null);
  const [role, setRole]               = useState<number | null>(null);
  const [selectedWaiter, setSelectedWaiter] = useState<Waiter | null>(null);
  const [editWaiter, setEditWaiter]   = useState<Waiter | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [deletingId, setDeletingId]   = useState<string | null>(null);

  useEffect(() => { getLoggedInRole().then(setRole); }, []);

  const load = useCallback(async (p: number, silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetchWaiters(p, PER_PAGE);
      setWaiters(res.data);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setTotal(res.total);
    } catch (e: any) {
      setError(e.message ?? 'Failed to load waiters');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(1); }, [load]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    load(page, true);
  }, [load, page]);

  const openAdd  = () => { setEditWaiter(null); setFormVisible(true); };
  const openEdit = (w: Waiter) => { setEditWaiter(w); setFormVisible(true); };

  function confirmDelete(waiter: Waiter) {
    Alert.alert(
      'Delete Waiter',
      `Delete "${waiter.fullName}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingId(waiter._id);
            try {
              await deleteWaiter(waiter._id);
              await load(page, true);
            } catch {
              Alert.alert('Error', 'Failed to delete waiter.');
            } finally {
              setDeletingId(null);
            }
          },
        },
      ],
    );
  }

  const canDelete = role === 10;

  return (
    <>
      <View style={styles.container}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <Text style={styles.totalText}>{total} waiter{total !== 1 ? 's' : ''}</Text>
          <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
            <Ionicons name="add" size={16} color="#fff" />
            <Text style={styles.addBtnText}>Add Waiter</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={DashboardTheme.primary} />
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => load(page)}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={[DashboardTheme.primary]}
                tintColor={DashboardTheme.primary}
              />
            }>
            <View style={styles.tableWrapper}>
              {/* Header */}
              <View style={[styles.row, styles.headRow]}>
                <Text style={[styles.cell, styles.headCell, { flex: 1.2 }]}>Full Name</Text>
                <Text style={[styles.cell, styles.headCell, { flex: 1, textAlign: 'center' }]}>Rating</Text>
                <Text style={[styles.cell, styles.headCell, { flex: 1.8, textAlign: 'right' }]}>Actions</Text>
              </View>

              {waiters.length === 0 ? (
                <View style={styles.emptyRow}>
                  <Text style={styles.emptyText}>No waiters found</Text>
                </View>
              ) : (
                waiters.map((waiter, idx) => (
                  <View key={waiter._id} style={[styles.row, styles.dataRow, idx % 2 === 1 && styles.rowAlt]}>
                    <Text style={[styles.cell, { flex: 1.2 }]} numberOfLines={1}>{waiter.fullName}</Text>

                    <View style={{ flex: 1, alignItems: 'center' }}>
                      <Stars rating={waiter.averageWaiterRating} />
                      <Text style={styles.ratingNum}>{waiter.averageWaiterRating.toFixed(1)}/5</Text>
                    </View>

                    <View style={{ flex: 1.8, flexDirection: 'row', justifyContent: 'flex-end', gap: 6 }}>
                      <TouchableOpacity style={styles.viewBtn} onPress={() => setSelectedWaiter(waiter)}>
                        <Ionicons name="eye-outline" size={13} color="#fff" />
                        <Text style={styles.btnText}>View</Text>
                      </TouchableOpacity>

                      <TouchableOpacity style={styles.editBtn} onPress={() => openEdit(waiter)}>
                        <Ionicons name="pencil-outline" size={13} color="#fff" />
                        <Text style={styles.btnText}>Edit</Text>
                      </TouchableOpacity>

                      {canDelete && (
                        <TouchableOpacity
                          style={[styles.deleteBtn, deletingId === waiter._id && styles.btnDisabled]}
                          onPress={() => confirmDelete(waiter)}
                          disabled={deletingId === waiter._id}>
                          {deletingId === waiter._id
                            ? <ActivityIndicator size={12} color="#fff" />
                            : <Ionicons name="trash-outline" size={13} color="#fff" />}
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                ))
              )}
            </View>

            {totalPages > 1 && (
              <View style={styles.pagination}>
                <TouchableOpacity
                  style={[styles.pageBtn, page === 1 && styles.pageBtnDisabled]}
                  onPress={() => load(page - 1)}
                  disabled={page === 1}>
                  <Ionicons name="chevron-back" size={16} color={page === 1 ? '#9ca3af' : DashboardTheme.primary} />
                  <Text style={[styles.pageBtnText, page === 1 && styles.pageBtnTextDisabled]}>Prev</Text>
                </TouchableOpacity>
                <Text style={styles.pageInfo}>Page {page} of {totalPages}</Text>
                <TouchableOpacity
                  style={[styles.pageBtn, page === totalPages && styles.pageBtnDisabled]}
                  onPress={() => load(page + 1)}
                  disabled={page === totalPages}>
                  <Text style={[styles.pageBtnText, page === totalPages && styles.pageBtnTextDisabled]}>Next</Text>
                  <Ionicons name="chevron-forward" size={16} color={page === totalPages ? '#9ca3af' : DashboardTheme.primary} />
                </TouchableOpacity>
              </View>
            )}

            <View style={{ height: 32 }} />
          </ScrollView>
        )}
      </View>

      {selectedWaiter && (
        <WaiterDetailModal waiter={selectedWaiter} onClose={() => setSelectedWaiter(null)} />
      )}

      <WaiterFormModal
        visible={formVisible}
        initial={editWaiter}
        onClose={() => setFormVisible(false)}
        onSaved={() => load(page, true)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: DashboardTheme.background, padding: 16 },
  topBar:          { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  totalText:       { fontSize: 13, color: '#6b7280' },
  addBtn:          { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: DashboardTheme.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  addBtnText:      { color: '#fff', fontSize: 13, fontWeight: '700' },
  center:          { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  errorText:       { color: DashboardTheme.danger, fontSize: 14, textAlign: 'center' },
  retryBtn:        { paddingHorizontal: 20, paddingVertical: 8, backgroundColor: DashboardTheme.primary, borderRadius: 6 },
  retryText:       { color: '#fff', fontWeight: '600' },
  tableWrapper:    { backgroundColor: '#fff', borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: DashboardTheme.border },
  row:             { flexDirection: 'row', alignItems: 'center' },
  headRow:         { backgroundColor: DashboardTheme.primary, paddingVertical: 10, paddingHorizontal: 12 },
  dataRow:         { paddingVertical: 10, paddingHorizontal: 12, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  rowAlt:          { backgroundColor: '#fafafa' },
  cell:            { fontSize: 12, color: DashboardTheme.text },
  headCell:        { color: '#fff', fontWeight: '700', fontSize: 12 },
  emptyRow:        { padding: 24, alignItems: 'center' },
  emptyText:       { color: '#9ca3af', fontSize: 14 },
  ratingNum:       { fontSize: 10, color: '#6b7280', marginTop: 2 },
  viewBtn:         { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#166534', paddingHorizontal: 7, paddingVertical: 5, borderRadius: 5 },
  editBtn:         { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#1d4ed8', paddingHorizontal: 7, paddingVertical: 5, borderRadius: 5 },
  deleteBtn:       { flexDirection: 'row', alignItems: 'center', backgroundColor: DashboardTheme.danger, paddingHorizontal: 7, paddingVertical: 5, borderRadius: 5 },
  btnDisabled:     { opacity: 0.5 },
  btnText:         { color: '#fff', fontSize: 11, fontWeight: '600' },
  pagination:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, paddingHorizontal: 4 },
  pageBtn:         { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: '#fff', borderRadius: 7, borderWidth: 1, borderColor: DashboardTheme.border },
  pageBtnDisabled: { opacity: 0.4 },
  pageBtnText:     { fontSize: 13, color: DashboardTheme.primary, fontWeight: '600' },
  pageBtnTextDisabled: { color: '#9ca3af' },
  pageInfo:        { fontSize: 13, color: DashboardTheme.text },
});

const modal = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheetWrap: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    height: '65%',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: DashboardTheme.text,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    gap: 12,
  },
  rowLabel: {
    fontSize: 13,
    color: '#6b7280',
    flex: 1,
  },
  rowValue: {
    fontSize: 13,
    color: DashboardTheme.text,
    fontWeight: '500',
    flex: 2,
    textAlign: 'right',
  },
});

const form = StyleSheet.create({
  backdrop:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', paddingHorizontal: 20 },
  card:        { backgroundColor: '#fff', borderRadius: 14, padding: 18 },
  title:       { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 16 },
  fieldWrap:   { marginBottom: 14 },
  label:       { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input:       { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 15, backgroundColor: '#fff' },
  switchRow:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  actionRow:   { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  cancelBtn:   { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: '#e5e7eb' },
  cancelText:  { color: '#111827', fontWeight: '600' },
  saveBtn:     { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: DashboardTheme.primary },
  saveText:    { color: '#fff', fontWeight: '700' },
  disabledBtn: { opacity: 0.7 },
});
