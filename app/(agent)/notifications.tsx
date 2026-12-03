import React, { useEffect, useState } from 'react';
import {
  View, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl, Alert
} from 'react-native';
import { BrandText as Text } from '../../src/components/BrandText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { api } from '../../src/lib/api';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'TRANSACTION' | 'GENERAL' | 'PROMOTION' | 'SYSTEM' | 'SECURITY';
  isRead: boolean;
  createdAt: string;
}

export default function NotificationsScreen() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState<'ALL' | 'TRANSACTION' | 'GENERAL' | 'SYSTEM'>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function loadNotifications(showSpinner = true) {
    if (showSpinner) setLoading(true);
    try {
      const typeParam = filter !== 'ALL' ? `&type=${filter}` : '';
      const res = await api.get<any>(`/api/notifications?limit=50${typeParam}`);
      if (res) {
        // Handle paginated notifications wrapper structure
        const list = res.notifications?.data || res.data?.notifications?.data || [];
        setNotifications(list);
        setUnreadCount(res.unreadCount ?? 0);
      }
    } catch (err) {
      console.warn('Failed to fetch notifications', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadNotifications();
  }, [filter]);

  async function handleMarkAllRead() {
    try {
      // DELETE /api/notifications marks all as read
      await api.delete('/api/notifications');
      Alert.alert('Success', 'All notifications marked as read.');
      loadNotifications(false);
    } catch (err) {
      Alert.alert('Error', 'Failed to mark notifications as read.');
    }
  }

  function getNotificationIcon(type: NotificationItem['type']) {
    switch (type) {
      case 'TRANSACTION':
        return { name: 'swap-horizontal' as const, color: Colors.success, bg: Colors.successLight };
      case 'SECURITY':
        return { name: 'shield-checkmark' as const, color: Colors.error, bg: Colors.errorLight };
      case 'SYSTEM':
        return { name: 'settings' as const, color: Colors.info, bg: Colors.infoLight };
      case 'PROMOTION':
        return { name: 'gift' as const, color: Colors.warning, bg: Colors.warningLight };
      default:
        return { name: 'notifications' as const, color: Colors.primary, bg: Colors.accentLight };
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.back} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.title}>Notifications</Text>
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeTxt}>{unreadCount}</Text>
            </View>
          )}
        </View>
        
        {notifications.length > 0 && (
          <TouchableOpacity onPress={handleMarkAllRead}>
            <Text style={styles.markReadTxt}>Mark all read</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Tabs */}
      <View style={styles.tabBar}>
        {[
          { label: 'All', value: 'ALL' as const },
          { label: 'Transactions', value: 'TRANSACTION' as const },
          { label: 'System', value: 'SYSTEM' as const },
          { label: 'General', value: 'GENERAL' as const },
        ].map((t) => (
          <TouchableOpacity
            key={t.value}
            style={[styles.tab, filter === t.value && styles.tabActive]}
            onPress={() => setFilter(t.value)}
          >
            <Text style={[styles.tabTxt, filter === t.value && styles.tabTxtActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadNotifications(false);
              }}
              tintColor={Colors.primary}
            />
          }
        >
          {notifications.length > 0 ? (
            <View style={styles.listContainer}>
              {notifications.map((item) => {
                const iconMeta = getNotificationIcon(item.type);
                return (
                  <View key={item.id} style={[styles.notiCard, !item.isRead && styles.notiUnread]}>
                    <View style={[styles.iconFrame, { backgroundColor: iconMeta.bg }]}>
                      <Ionicons name={iconMeta.name} size={20} color={iconMeta.color} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={styles.titleRow}>
                        <Text style={[styles.notiTitle, !item.isRead && { fontWeight: FontWeight.bold }]}>
                          {item.title}
                        </Text>
                        {!item.isRead && <View style={styles.unreadDot} />}
                      </View>
                      <Text style={styles.notiMessage}>{item.message}</Text>
                      <Text style={styles.notiTime}>
                        {new Date(item.createdAt).toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyInbox}>
              <View style={[styles.emptyCircle, Shadow.sm]}>
                <Ionicons name="notifications-off-outline" size={40} color={Colors.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>Inbox is Empty</Text>
              <Text style={styles.emptySub}>
                We will notify you here when transactions occur or important system updates roll out.
              </Text>
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  back: { padding: 4 },
  title: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  badge: {
    backgroundColor: Colors.error,
    borderRadius: Radius.full,
    paddingHorizontal: 6,
    paddingVertical: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeTxt: { color: '#FFFFFF', fontSize: 10, fontWeight: FontWeight.bold },
  markReadTxt: { fontSize: FontSize.xs, color: Colors.primary, fontWeight: FontWeight.bold },
  
  // Tabs
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderBottomWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: Colors.primary },
  tabTxt: { fontSize: FontSize.xs + 1, fontWeight: FontWeight.semiBold, color: Colors.textSecondary },
  tabTxtActive: { color: Colors.primary, fontWeight: FontWeight.bold },

  // Scroll Content
  scrollContent: { padding: Spacing.lg, flexGrow: 1 },
  loadingWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContainer: { gap: Spacing.md },
  notiCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  notiUnread: {
    borderColor: `${Colors.primary}33`,
    backgroundColor: `${Colors.primary}04`,
  },
  iconFrame: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  notiTitle: { fontSize: FontSize.sm + 1, fontWeight: FontWeight.semiBold, color: Colors.text },
  unreadDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.primary },
  notiMessage: { fontSize: FontSize.xs + 1, color: Colors.textSecondary, lineHeight: 18, marginTop: 2 },
  notiTime: { fontSize: 10, color: Colors.textMuted, marginTop: 4 },

  // Empty Inbox
  emptyInbox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.xxxl,
    gap: Spacing.md,
  },
  emptyCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text },
  emptySub: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: Spacing.xxl,
    lineHeight: 18,
  },
});
