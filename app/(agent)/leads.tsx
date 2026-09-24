import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, ApiError } from '../../src/lib/api';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';

interface Lead {
  id: string;
  phoneLastFour: string;
  displayName: string | null;
  status: string;
  consentCapturedAt: string;
  followUpAt: string | null;
  outcomeNote: string | null;
  customer: { firstName: string; lastName: string; hasFundedWallet: boolean } | null;
}

export default function LeadsScreen() {
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get<{ data: { data: Lead[] } }>('/api/agent/leads?limit=100');
      setLeads(response.data.data);
    } catch (error) {
      Alert.alert('Unable to load leads', error instanceof ApiError ? error.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function updateLead(lead: Lead, status: 'CONTACTED' | 'INVITED') {
    setActing(lead.id);
    try {
      await api.patch(`/api/agent/leads/${lead.id}`, {
        status,
      });
      await load();
    } catch (error) {
      Alert.alert('Update failed', error instanceof ApiError ? error.message : 'Please try again.');
    } finally {
      setActing(null);
    }
  }

  function confirmTerminalUpdate(lead: Lead, status: 'DECLINED' | 'INVALID') {
    Alert.alert('Confirm update', `Mark this lead as ${status.toLowerCase()}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', style: 'destructive', onPress: () => updateLeadDirect(lead, status) },
    ]);
  }

  async function updateLeadDirect(lead: Lead, status: 'DECLINED' | 'INVALID') {
    setActing(lead.id);
    try {
      await api.patch(`/api/agent/leads/${lead.id}`, {
        status,
        outcomeNote: status === 'DECLINED' ? 'Customer declined during agent follow-up' : 'Agent marked contact as invalid',
      });
      await load();
    } catch (error) {
      Alert.alert('Update failed', error instanceof ApiError ? error.message : 'Please try again.');
    } finally {
      setActing(null);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}><Ionicons name="arrow-back" size={24} color={Colors.text} /></TouchableOpacity>
        <Text style={styles.title}>Lead Pipeline</Text>
        <TouchableOpacity onPress={load}><Ionicons name="refresh" size={22} color={Colors.primary} /></TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={Colors.primary} />}>
        {leads.length === 0 && !loading ? (
          <View style={styles.empty}><Ionicons name="people-outline" size={42} color={Colors.textMuted} /><Text style={styles.emptyTitle}>No leads yet</Text><Text style={styles.emptyCopy}>Capture customer consent and create an invitation from Onboard Customer.</Text></View>
        ) : leads.map(lead => {
          const terminal = ['REGISTERED', 'CONVERTED', 'DECLINED', 'INVALID'].includes(lead.status);
          const name = lead.customer ? `${lead.customer.firstName} ${lead.customer.lastName}` : lead.displayName || `Customer ••••${lead.phoneLastFour}`;
          return (
            <View key={lead.id} style={[styles.card, Shadow.sm]}>
              <View style={styles.cardHeader}><View><Text style={styles.name}>{name}</Text><Text style={styles.meta}>Phone ending {lead.phoneLastFour}</Text></View><View style={styles.badge}><Text style={styles.badgeText}>{lead.status.replace(/_/g, ' ')}</Text></View></View>
              <Text style={styles.meta}>Consent recorded {new Date(lead.consentCapturedAt).toLocaleDateString()}</Text>
              {lead.customer?.hasFundedWallet && <Text style={styles.funded}>Funded customer</Text>}
              {!terminal && (
                <View style={styles.actions}>
                  {lead.status !== 'CONTACTED' && <TouchableOpacity style={styles.action} disabled={acting === lead.id} onPress={() => updateLead(lead, 'CONTACTED')}><Text style={styles.actionText}>Contacted</Text></TouchableOpacity>}
                  {lead.status !== 'INVITED' && <TouchableOpacity style={styles.action} disabled={acting === lead.id} onPress={() => updateLead(lead, 'INVITED')}><Text style={styles.actionText}>Invited</Text></TouchableOpacity>}
                  <TouchableOpacity style={[styles.action, styles.danger]} disabled={acting === lead.id} onPress={() => confirmTerminalUpdate(lead, 'DECLINED')}><Text style={[styles.actionText, styles.dangerText]}>Declined</Text></TouchableOpacity>
                  <TouchableOpacity style={[styles.action, styles.danger]} disabled={acting === lead.id} onPress={() => confirmTerminalUpdate(lead, 'INVALID')}><Text style={[styles.actionText, styles.dangerText]}>Invalid</Text></TouchableOpacity>
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg, borderBottomWidth: 1, borderColor: Colors.border },
  title: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  content: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border, padding: Spacing.lg, gap: Spacing.sm },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: Spacing.sm },
  name: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.text },
  meta: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2 },
  badge: { backgroundColor: Colors.accentLight, borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 4 },
  badgeText: { fontSize: 10, fontWeight: FontWeight.bold, color: Colors.primary },
  funded: { fontSize: FontSize.xs, color: Colors.success, fontWeight: FontWeight.bold },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: Spacing.xs },
  action: { borderWidth: 1, borderColor: Colors.primary, borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: 7 },
  actionText: { color: Colors.primary, fontSize: FontSize.xs, fontWeight: FontWeight.bold },
  danger: { borderColor: Colors.error },
  dangerText: { color: Colors.error },
  empty: { alignItems: 'center', paddingVertical: Spacing.xxxl, gap: Spacing.sm },
  emptyTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  emptyCopy: { fontSize: FontSize.sm, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
});
