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
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { DashboardTheme } from '@/constants/dashboard-theme';
import { deleteReview, fetchReviews, Review } from '@/services/reviews-api';
import { getLoggedInRole } from '@/services/auth-jwt';

// ─── Review Detail Modal ────────────────────────────────────────────────────

function ReviewDetailModal({ review, onClose }: { review: Review; onClose: () => void }) {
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
            <Text style={modal.title}>Review Detail</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={DashboardTheme.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Row label="Name" value={review.name} />
            <Row label="Email" value={review.email} />
            <Row label="Phone" value={review.phone} />
            <Row label="Overall Experience" value={String(review.overallExperience)} />
            <Row label="Average Rating" value={String(review.averageRating)} />

            <Text style={modal.sectionTitle}>Ratings</Text>
            <Row label="Food Quality" value={String(review.ratings.foodQuality)} />
            <Row label="Service" value={String(review.ratings.service)} />
            <Row label="Ambiance" value={String(review.ratings.ambiance)} />
            <Row label="Environment" value={String(review.ratings.environment)} />

            {review.likedMost.length > 0 && (
              <Row label="Liked Most" value={review.likedMost.join(', ')} />
            )}
            {review.whatWentWrong.length > 0 && (
              <Row label="What Went Wrong" value={review.whatWentWrong.join(', ')} />
            )}
            {review.whatWentWrongDetails ? (
              <Row label="Details" value={review.whatWentWrongDetails} />
            ) : null}
            {review.additionalComments ? (
              <Row label="Comments" value={review.additionalComments} />
            ) : null}
            <Row label="Submitted At" value={new Date(review.createdAt).toLocaleString()} />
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

// ─── Star Rating Display ─────────────────────────────────────────────────────

function Stars({ rating }: { rating: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons
          key={i}
          name={i <= rating ? 'star' : 'star-outline'}
          size={13}
          color={i <= rating ? '#f59e0b' : '#d1d5db'}
        />
      ))}
    </View>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

const PER_PAGE = 10;

export default function ReviewsScreen() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [role, setRole] = useState<number | null>(null);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Load role once
  useEffect(() => {
    getLoggedInRole().then(setRole);
  }, []);

  const load = useCallback(async (p: number, silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetchReviews(p, PER_PAGE);
      setReviews(res.data);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setTotal(res.total);
    } catch (e: any) {
      setError(e.message ?? 'Failed to load reviews');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    load(page, true);
  }, [load, page]);

  function confirmDelete(review: Review) {
    Alert.alert(
      'Delete Review',
      `Delete review from "${review.name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingId(review._id);
            try {
              await deleteReview(review._id);
              await load(page, true);
            } catch {
              Alert.alert('Error', 'Failed to delete review.');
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
        {/* Header bar */}
        <View style={styles.topBar}>
          <Text style={styles.totalText}>
            {total} review{total !== 1 ? 's' : ''}
          </Text>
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
            {/* Table */}
            <View style={styles.tableWrapper}>
              {/* Table head */}
              <View style={[styles.row, styles.headRow]}>
                <Text style={[styles.cell, styles.headCell, { flex: 2.8 }]}>Email</Text>
                <Text style={[styles.cell, styles.headCell, { flex: 1.1, textAlign: 'center' }]}>Rating</Text>
                <Text style={[styles.cell, styles.headCell, { flex: 1.6, textAlign: 'right' }]}>Actions</Text>
              </View>

              {reviews.length === 0 ? (
                <View style={styles.emptyRow}>
                  <Text style={styles.emptyText}>No reviews found</Text>
                </View>
              ) : (
                reviews.map((review, idx) => (
                  <View
                    key={review._id}
                    style={[styles.row, styles.dataRow, idx % 2 === 1 && styles.rowAlt]}>
                    <Text style={[styles.cell, { flex: 2.8 }]} numberOfLines={1}>
                      {review.email}
                    </Text>
                    <View style={[styles.viewCell, { flex: 1.1, alignItems: 'center' }]}>
                      <Stars rating={review.averageRating} />
                      <Text style={styles.ratingNum}>{review.averageRating}/5</Text>
                    </View>
                    <View style={[styles.viewCell, { flex: 1.6, flexDirection: 'row', justifyContent: 'flex-end', gap: 6 }]}>
                      {/* View button — always visible */}
                      <TouchableOpacity
                        style={styles.viewBtn}
                        onPress={() => setSelectedReview(review)}>
                        <Ionicons name="eye-outline" size={14} color="#fff" />
                        <Text style={styles.btnText}>View</Text>
                      </TouchableOpacity>

                      {/* Delete button — only for role 10 */}
                      {canDelete && (
                        <TouchableOpacity
                          style={[styles.deleteBtn, deletingId === review._id && styles.btnDisabled]}
                          onPress={() => confirmDelete(review)}
                          disabled={deletingId === review._id}>
                          {deletingId === review._id ? (
                            <ActivityIndicator size={12} color="#fff" />
                          ) : (
                            <Ionicons name="trash-outline" size={14} color="#fff" />
                          )}
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                ))
              )}
            </View>

            {/* Pagination */}
            {totalPages > 1 && (
              <View style={styles.pagination}>
                <TouchableOpacity
                  style={[styles.pageBtn, page === 1 && styles.pageBtnDisabled]}
                  onPress={() => load(page - 1)}
                  disabled={page === 1}>
                  <Ionicons name="chevron-back" size={16} color={page === 1 ? '#9ca3af' : DashboardTheme.primary} />
                  <Text style={[styles.pageBtnText, page === 1 && styles.pageBtnTextDisabled]}>Prev</Text>
                </TouchableOpacity>

                <Text style={styles.pageInfo}>
                  Page {page} of {totalPages}
                </Text>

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

      {/* Detail Modal */}
      {selectedReview && (
        <ReviewDetailModal review={selectedReview} onClose={() => setSelectedReview(null)} />
      )}
    </>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DashboardTheme.background,
    padding: 16,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: 12,
  },
  totalText: {
    fontSize: 13,
    color: '#6b7280',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  errorText: {
    color: DashboardTheme.danger,
    fontSize: 14,
    textAlign: 'center',
  },
  retryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: DashboardTheme.primary,
    borderRadius: 6,
  },
  retryText: {
    color: '#fff',
    fontWeight: '600',
  },
  // Table
  tableWrapper: {
    backgroundColor: '#fff',
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: DashboardTheme.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headRow: {
    backgroundColor: DashboardTheme.primary,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  dataRow: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  rowAlt: {
    backgroundColor: '#fafafa',
  },
  cell: {
    fontSize: 12,
    color: DashboardTheme.text,
  },
  viewCell: {
    flex: 1,
    paddingHorizontal: 4,
  },
  headCell: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
  },
  emptyRow: {
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    color: '#9ca3af',
    fontSize: 14,
  },
  ratingNum: {
    fontSize: 10,
    color: '#6b7280',
    marginTop: 2,
  },
  // Buttons
  viewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#166534',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 5,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DashboardTheme.danger,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 5,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  // Pagination
  pagination: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingHorizontal: 4,
  },
  pageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderRadius: 7,
    borderWidth: 1,
    borderColor: DashboardTheme.border,
  },
  pageBtnDisabled: {
    opacity: 0.4,
  },
  pageBtnText: {
    fontSize: 13,
    color: DashboardTheme.primary,
    fontWeight: '600',
  },
  pageBtnTextDisabled: {
    color: '#9ca3af',
  },
  pageInfo: {
    fontSize: 13,
    color: DashboardTheme.text,
  },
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
    maxHeight: '65%',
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
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: DashboardTheme.primary,
    marginTop: 12,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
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
