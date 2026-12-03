import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, RefreshControl, Alert} from 'react-native';
import { BrandText as Text } from '../../src/components/BrandText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, ApiError } from '../../src/lib/api';
import { useAuthStore } from '../../src/store/useAuthStore';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';
import { CommissionItem } from '../../src/components/CommissionItem';
import { Copy, Panel, ui } from '../../src/components/Workspace';

interface Beneficiary {
  id: string;
  bankCode: string;
  bankName: string;
  accountName: string;
  maskedAccountNumber: string;
}

interface Withdrawal {
  id: string;
  amount: number;
  status: string;
  bankName: string;
  createdAt: string;
}

interface WalletData {
  wallet: { balance: number; pendingBalance: number };
  withdrawals: Withdrawal[];
  beneficiaries: Beneficiary[];
  ledgerEntries: Array<{ id: string; amount: number; direction: string; type: string; createdAt: string }>;
}

interface Bank { code: string; name: string }

export default function WalletScreen() {
  const router = useRouter();
  const agent = useAuthStore(state => state.user?.agentProfile);
  const payoutsEnabled = agent?.capabilities?.commissionPayouts === true;
  const [data, setData] = useState<WalletData | null>(null);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [loading, setLoading] = useState(true);
  const [hidden, setHidden] = useState(false);
  const [bankSearch, setBankSearch] = useState('');
  const [selectedBank, setSelectedBank] = useState<Bank | null>(null);
  const [selectedBeneficiary, setSelectedBeneficiary] = useState<Beneficiary | null>(null);
  const [accountNumber, setAccountNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  const [validating, setValidating] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const payoutRequestKey = useRef('');

  const visibleBanks = useMemo(() => {
    const query = bankSearch.trim().toLowerCase();
    return banks.filter(bank => !query || bank.name.toLowerCase().includes(query)).slice(0, 30);
  }, [bankSearch, banks]);

  async function load() {
    setLoading(true);
    try {
      const walletRes = await api.get<{ data: WalletData }>('/api/agent/wallet');
      setData(walletRes.data);
      if (payoutsEnabled) {
        const bankRes = await api.get<{ data: Bank[] }>('/api/agent/payout-banks');
        setBanks(bankRes.data);
      }
    } catch (error) {
      Alert.alert('Unable to load wallet', error instanceof ApiError ? error.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [payoutsEnabled]);

  async function verifyBeneficiary() {
    if (!selectedBank) {
      Alert.alert('Select a bank', 'Choose the customer-facing bank name from the verified directory.');
      return;
    }
    if (!/^\d{10}$/.test(accountNumber)) {
      Alert.alert('Invalid account', 'Account number must contain exactly 10 digits.');
      return;
    }
    setValidating(true);
    try {
      const response = await api.post<{ data: Beneficiary }>('/api/agent/payout-beneficiaries', {
        bankCode: selectedBank.code,
        accountNumber,
      });
      setSelectedBeneficiary(response.data);
      setData(current => current ? {
        ...current,
        beneficiaries: [response.data, ...current.beneficiaries.filter(item => item.id !== response.data.id)],
      } : current);
      Alert.alert('Account verified', `${response.data.accountName}\n${response.data.bankName} ${response.data.maskedAccountNumber}`);
    } catch (error) {
      setSelectedBeneficiary(null);
      Alert.alert('Verification failed', error instanceof ApiError ? error.message : 'Unable to verify this account.');
    } finally {
      setValidating(false);
    }
  }

  async function requestWithdrawal() {
    const parsedAmount = Number(amount.replace(/,/g, ''));
    if (!selectedBeneficiary) {
      Alert.alert('Verified account required', 'Select or verify a payout bank account first.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount < 1000) {
      Alert.alert('Invalid amount', 'Minimum payout is ₦1,000.');
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      Alert.alert('PIN required', 'Enter your 4-digit transaction PIN.');
      return;
    }
    setWithdrawing(true);
    try {
      if (!payoutRequestKey.current) {
        payoutRequestKey.current = `agent-payout:${Date.now()}:${Math.random().toString(36).slice(2)}`;
      }
      await api.postIdempotent('/api/agent/withdraw', {
        amount: parsedAmount,
        beneficiaryId: selectedBeneficiary.id,
        pin,
      }, payoutRequestKey.current);
      payoutRequestKey.current = '';
      setAmount('');
      setPin('');
      await load();
      Alert.alert('Payout requested', 'Your request is reserved and awaiting Operations review.');
    } catch (error) {
      if (error instanceof ApiError) payoutRequestKey.current = '';
      Alert.alert('Payout failed', error instanceof ApiError ? error.message : 'Please try again.');
    } finally {
      setWithdrawing(false);
    }
  }

  function selectSavedBeneficiary(beneficiary: Beneficiary) {
    payoutRequestKey.current = '';
    setSelectedBeneficiary(beneficiary);
    setSelectedBank(null);
    setAccountNumber('');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Commission Wallet</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={hidden ? 'Show wallet balance' : 'Hide wallet balance'} onPress={() => setHidden(!hidden)} style={{ padding: 10 }}><Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={21} color={Colors.text} /></TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={Colors.primary} />}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.balanceCard, Shadow.md]}>
          <Text style={styles.balLabel}>Available Commission</Text>
          <Text style={styles.balanceText}>{hidden ? '₦ •••••' : data ? `₦${data.wallet.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : '—'}</Text>
          {(data?.wallet.pendingBalance ?? 0) > 0 && (
            <View style={styles.pendingBadge}>
              <Ionicons name="time-outline" size={12} color={Colors.warning} />
              <Text style={styles.pending}>{hidden ? '••••' : `₦${data!.wallet.pendingBalance.toLocaleString()}`} pending</Text>
            </View>
          )}
        </View>

        {!payoutsEnabled ? (
          <View style={[styles.section, styles.disabledCard, Shadow.sm]}>
            <Ionicons name="shield-checkmark-outline" size={28} color={Colors.textSecondary} />
            <Text style={styles.sectionTitle}>Payouts are not available yet</Text>
            <Text style={styles.helpText}>You can keep track of your earnings here. We’ll let you know when verified-bank payouts are available.</Text>
          </View>
        ) : (
          <View style={[styles.section, Shadow.sm]}>
            <Text style={styles.sectionTitle}>Request Payout</Text>

            {(data?.beneficiaries.length ?? 0) > 0 && (
              <>
                <Text style={styles.label}>Verified accounts</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bankScroll}>
                  {data!.beneficiaries.map(beneficiary => (
                    <TouchableOpacity
                      key={beneficiary.id}
                      style={[styles.savedAccount, selectedBeneficiary?.id === beneficiary.id && styles.bankCardActive]}
                      onPress={() => selectSavedBeneficiary(beneficiary)}
                    >
                      <Text style={styles.savedName}>{beneficiary.accountName}</Text>
                      <Text style={styles.savedMeta}>{beneficiary.bankName} · {beneficiary.maskedAccountNumber}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            <Text style={styles.label}>Add another verified account</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="Search banks"
                placeholderTextColor={Colors.textMuted}
                value={bankSearch}
                onChangeText={setBankSearch}
              />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bankScroll}>
              {visibleBanks.map(bank => (
                <TouchableOpacity
                  key={bank.code}
                  style={[styles.bankCard, selectedBank?.code === bank.code && styles.bankCardActive]}
                  onPress={() => { payoutRequestKey.current = ''; setSelectedBank(bank); setSelectedBeneficiary(null); }}
                >
                  <Text style={[styles.bankNameTxt, selectedBank?.code === bank.code && styles.bankNameActiveTxt]}>{bank.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.inputWrap}>
              <Ionicons name="card-outline" size={18} color={Colors.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="10-digit account number"
                placeholderTextColor={Colors.textMuted}
                value={accountNumber}
                onChangeText={value => { payoutRequestKey.current = ''; setAccountNumber(value.replace(/\D/g, '').slice(0, 10)); setSelectedBeneficiary(null); }}
                keyboardType="number-pad"
                maxLength={10}
              />
              <TouchableOpacity onPress={verifyBeneficiary} disabled={validating || accountNumber.length !== 10 || !selectedBank}>
                {validating ? <ActivityIndicator size="small" color={Colors.primary} /> : <Text style={styles.verifyText}>VERIFY</Text>}
              </TouchableOpacity>
            </View>

            {selectedBeneficiary && (
              <View style={styles.resolvedBox}>
                <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.resolvedTxt}>{selectedBeneficiary.accountName}</Text>
                  <Text style={styles.resolvedMeta}>{selectedBeneficiary.bankName} · {selectedBeneficiary.maskedAccountNumber}</Text>
                </View>
              </View>
            )}

            <Text style={styles.label}>Amount</Text>
            <View style={styles.inputWrap}>
              <Text style={styles.currencyPrefix}>₦</Text>
              <TextInput style={styles.input} placeholder="Minimum ₦1,000" placeholderTextColor={Colors.textMuted} value={amount} onChangeText={value => { payoutRequestKey.current = ''; setAmount(value); }} keyboardType="decimal-pad" />
            </View>

            <Text style={styles.label}>Transaction PIN</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={18} color={Colors.textMuted} />
              <TextInput style={styles.input} placeholder="4-digit PIN" placeholderTextColor={Colors.textMuted} value={pin} onChangeText={value => { payoutRequestKey.current = ''; setPin(value.replace(/\D/g, '').slice(0, 4)); }} keyboardType="number-pad" secureTextEntry maxLength={4} />
            </View>

            <TouchableOpacity style={[styles.btn, Shadow.sm]} onPress={requestWithdrawal} disabled={withdrawing}>
              {withdrawing ? <ActivityIndicator color={Colors.primaryFg} /> : <Text style={styles.btnTxt}>Submit Payout Request</Text>}
            </TouchableOpacity>
          </View>
        )}

        {(data?.withdrawals.length ?? 0) > 0 && (
          <View style={[styles.section, Shadow.sm]}>
            <Text style={styles.sectionTitle}>Payout History</Text>
            <View style={styles.ledgerHistory}>
              {data!.withdrawals.map(withdrawal => (
                <CommissionItem key={withdrawal.id} amount={withdrawal.amount} type="WITHDRAWAL" status={withdrawal.status} label={withdrawal.bankName} createdAt={withdrawal.createdAt} />
              ))}
            </View>
          </View>
        )}
        <Panel><Copy style={ui.sectionTitle}>Wallet activity</Copy><Copy style={ui.caption}>Latest 50 entries</Copy>{data?.ledgerEntries?.length ? data.ledgerEntries.map(entry => <View key={entry.id} style={[ui.between, { borderTopWidth: 1, borderColor: Colors.border, paddingTop: 12 }]}><View style={{ flex: 1 }}><Copy>{entry.type?.toLowerCase().replace(/_/g, ' ') || 'Wallet entry'}</Copy><Copy style={ui.caption}>{new Date(entry.createdAt).toLocaleDateString()}</Copy></View><Copy style={ui.strong}>{hidden ? '••••' : `${entry.direction === 'DEBIT' ? '−' : '+'}₦${entry.amount.toLocaleString('en-NG', { minimumFractionDigits: 2 })}`}</Copy></View>) : <Copy style={ui.muted}>{loading ? 'Loading activity…' : 'Your wallet activity will appear here.'}</Copy>}</Panel>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, borderBottomWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.surface },
  back: { padding: 4 },
  title: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  content: { padding: 20, gap: 24, paddingBottom: 36, maxWidth: 680, width: '100%', alignSelf: 'center' },
  balanceCard: { backgroundColor: Colors.accent, borderRadius: Radius.xxl, padding: Spacing.xl, alignItems: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.06)' },
  balLabel: { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.6)', marginBottom: Spacing.xs, textTransform: 'uppercase', letterSpacing: 0.5 },
  balanceText: { fontSize: FontSize.xxxl + 2, fontWeight: FontWeight.extraBold, color: '#FFFFFF', letterSpacing: -0.5 },
  pendingBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: Spacing.sm, backgroundColor: 'rgba(245, 158, 11, 0.12)', paddingHorizontal: Spacing.md, paddingVertical: 4, borderRadius: Radius.full },
  pending: { fontSize: FontSize.xs, color: Colors.warning, fontWeight: FontWeight.semiBold },
  section: { backgroundColor: Colors.card, borderRadius: Radius.xxl, padding: Spacing.xl, borderWidth: 1.5, borderColor: Colors.border, gap: Spacing.md },
  disabledCard: { alignItems: 'center' },
  sectionTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text },
  helpText: { fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 20, textAlign: 'center' },
  label: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.text },
  bankScroll: { gap: Spacing.sm },
  bankCard: { borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.xl, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, backgroundColor: Colors.surface, maxWidth: 190 },
  bankCardActive: { borderColor: Colors.primary, backgroundColor: `${Colors.primary}0D` },
  bankNameTxt: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.textSecondary },
  bankNameActiveTxt: { color: Colors.primary },
  savedAccount: { borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.xl, padding: Spacing.md, backgroundColor: Colors.surface, width: 220 },
  savedName: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.text },
  savedMeta: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 3 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', height: 52, borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.xl, backgroundColor: Colors.surface, paddingHorizontal: Spacing.md, gap: Spacing.sm },
  input: { flex: 1, fontSize: FontSize.base, color: Colors.text, height: '100%' },
  verifyText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.primary },
  resolvedBox: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.successLight, padding: Spacing.md, borderRadius: Radius.lg },
  resolvedTxt: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.success },
  resolvedMeta: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2 },
  currencyPrefix: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  btn: { backgroundColor: Colors.primary, borderRadius: Radius.xl, height: 52, justifyContent: 'center', alignItems: 'center', marginTop: Spacing.sm },
  btnTxt: { color: Colors.primaryFg, fontWeight: FontWeight.bold, fontSize: FontSize.base },
  ledgerHistory: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.xl, paddingHorizontal: Spacing.md, backgroundColor: Colors.background },
});
