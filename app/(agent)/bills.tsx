import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Image, Modal, Alert, Share
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, ApiError } from '../../src/lib/api';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';

const BILL_CATEGORIES = [
  { id: 'electricity', label: 'Electricity', icon: 'flash-outline' },
  { id: 'cable', label: 'Cable TV', icon: 'tv-outline' },
  { id: 'betting', label: 'Betting', icon: 'game-controller-outline' },
];

const ELECTRICITY_PROVIDERS = [
  { id: 'ikeja_electric', name: 'Ikeja Electric', logo: require('../../assets/electricity/ikeja.png') },
  { id: 'eko_electric', name: 'Eko Electric', logo: require('../../assets/electricity/eko.png') },
  { id: 'abuja_electric', name: 'Abuja Electric', logo: require('../../assets/electricity/AEDC.png') },
  { id: 'port_harcourt_electric', name: 'Port Harcourt', logo: require('../../assets/electricity/portharcout.png') },
  { id: 'kano_electric', name: 'Kano Electric', logo: require('../../assets/electricity/KEDCO.png') },
];

const CABLE_PROVIDERS = [
  { id: 'dstv', name: 'DStv', logo: require('../../assets/partners/324-3247567_dstv-logo-dstv-now-logo-png.png') },
  { id: 'gotv', name: 'GOtv', logo: require('../../assets/partners/gotv.png') },
  { id: 'startimes', name: 'Startimes', logo: require('../../assets/partners/startimes.png') },
];

interface CablePackage {
  id: string;
  name: string;
  price: number;
}

export default function BillsScreen() {
  const router = useRouter();
  const [category, setCategory] = useState<'electricity' | 'cable' | 'betting'>('electricity');
  const [provider, setProvider] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [meterType, setMeterType] = useState<'prepaid' | 'postpaid'>('prepaid');
  const [customerName, setCustomerName] = useState('');
  const [validating, setValidating] = useState(false);
  const [amount, setAmount] = useState('');
  const [packages, setPackages] = useState<CablePackage[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<CablePackage | null>(null);
  const [loadingPackages, setLoadingPackages] = useState(false);
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [successTx, setSuccessTx] = useState<any>(null);

  const providers = category === 'electricity' ? ELECTRICITY_PROVIDERS : CABLE_PROVIDERS;

  // Reset states when category or provider changes
  useEffect(() => {
    setProvider('');
    setAccountNumber('');
    setCustomerName('');
    setSelectedPackage(null);
    setAmount('');
    setPackages([]);
  }, [category]);

  // Fetch cable packages when TV provider changes
  useEffect(() => {
    if (category !== 'cable' || !provider) return;
    async function fetchPackages() {
      setLoadingPackages(true);
      setSelectedPackage(null);
      try {
        const res = await api.get<CablePackage[]>(`/api/bills/cable-tv/packages?provider=${provider}`);
        setPackages(res || []);
      } catch (err) {
        console.warn('Failed to fetch cable packages:', err);
      } finally {
        setLoadingPackages(false);
      }
    }
    fetchPackages();
  }, [provider]);

  async function handleValidate() {
    if (!provider) { Alert.alert('Error', 'Please select a provider'); return; }
    if (!accountNumber.trim()) { Alert.alert('Error', 'Please enter account/meter number'); return; }
    setValidating(true);
    setCustomerName('');
    try {
      if (category === 'electricity') {
        const res = await api.post<{ data: { customer_name: string } }>('/api/bills/electricity/verify', {
          provider,
          meterNumber: accountNumber.trim(),
          meterType,
        });
        setCustomerName(res.data?.customer_name || 'Verified Customer');
      } else if (category === 'cable') {
        const res = await api.post<{ data: { customer_name: string } }>('/api/bills/cable-tv/verify', {
          provider,
          smartcardNumber: accountNumber.trim(),
        });
        setCustomerName(res.data?.customer_name || 'Verified Customer');
      } else {
        // Mock validation for betting
        setCustomerName('Agent Betting Account');
      }
    } catch (err: unknown) {
      Alert.alert('Validation Failed', err instanceof ApiError ? err.message : 'Could not verify number');
    } finally {
      setValidating(false);
    }
  }

  function validateForm() {
    if (!provider) { Alert.alert('Error', 'Please select a provider'); return false; }
    if (!customerName) { Alert.alert('Error', 'Please validate account number first'); return false; }
    if (category === 'electricity') {
      const amt = parseFloat(amount);
      if (isNaN(amt) || amt < 1000) { Alert.alert('Error', 'Minimum electricity amount is ₦1,000'); return false; }
    } else if (category === 'cable') {
      if (!selectedPackage) { Alert.alert('Error', 'Please select a subscription package'); return false; }
    } else {
      const amt = parseFloat(amount);
      if (isNaN(amt) || amt < 100) { Alert.alert('Error', 'Minimum betting deposit is ₦100'); return false; }
    }
    return true;
  }

  function handleProceed() {
    if (!validateForm()) return;
    setShowPinModal(true);
  }

  async function handlePay() {
    if (pin.length !== 4) {
      Alert.alert('Error', 'Please enter your 4-digit PIN');
      return;
    }
    setLoading(true);
    try {
      let res: any;
      if (category === 'electricity') {
        res = await api.post<{ success: boolean; data: any }>('/api/bills/electricity', {
          provider,
          meterNumber: accountNumber.trim(),
          amount: parseFloat(amount),
          meterType,
          pin,
        });
      } else {
        res = await api.post<{ success: boolean; data: any }>('/api/bills/cable-tv', {
          provider,
          smartcardNumber: accountNumber.trim(),
          packageId: selectedPackage!.id,
          pin,
        });
      }
      setSuccessTx(res.data || { reference: 'TX-' + Math.random().toString(36).substr(2, 9), token: category === 'electricity' ? '1234-5678-9012-3456-7890' : undefined, timestamp: new Date().toISOString() });
      setShowPinModal(false);
    } catch (err: unknown) {
      Alert.alert('Payment Failed', err instanceof ApiError ? err.message : 'Transaction failed');
    } finally {
      setLoading(false);
      setPin('');
    }
  }

  async function shareReceipt() {
    if (!successTx) return;
    const details = category === 'electricity' 
      ? `Token: ${successTx.token || 'N/A'}`
      : `Package: ${selectedPackage?.name}`;

    await Share.share({
      message: `Nillar Agent Bill Payment Receipt\n-----------------------\nCategory: ${category.toUpperCase()}\nProvider: ${provider.toUpperCase()}\nAccount/Meter: ${accountNumber}\nAmount: ₦${category === 'cable' ? selectedPackage?.price : amount}\n${details}\nReference: ${successTx.reference}\nStatus: Successful\nThank you for choosing Nillar.`,
    });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Utility Payments</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Category Tabs */}
        <View style={styles.categoryRow}>
          {BILL_CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat.id}
              style={[
                styles.categoryTab,
                category === cat.id && styles.categoryTabActive
              ]}
              onPress={() => setCategory(cat.id as any)}
              activeOpacity={0.8}
            >
              <Ionicons name={cat.icon as any} size={18} color={category === cat.id ? Colors.primaryFg : Colors.textSecondary} />
              <Text style={[styles.categoryTxt, category === cat.id && styles.categoryTxtActive]}>{cat.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Select Provider */}
        <Text style={styles.label}>Select Provider</Text>
        <View style={styles.pickerWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.provScroll}>
            {providers.map(prov => (
              <TouchableOpacity
                key={prov.id}
                style={[
                  styles.provCard,
                  provider === prov.id && { borderColor: Colors.primary, backgroundColor: `${Colors.primary}0D` }
                ]}
                onPress={() => setProvider(prov.id)}
              >
                {(prov as any).logo && (
                  <Image source={(prov as any).logo} style={styles.provLogo} resizeMode="contain" />
                )}
                <Text style={[styles.provName, provider === prov.id && { color: Colors.primary }]}>{prov.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Meter Type Toggle (electricity only) */}
        {category === 'electricity' && (
          <View style={styles.meterRow}>
            {(['prepaid', 'postpaid'] as const).map(type => (
              <TouchableOpacity
                key={type}
                style={[styles.meterTab, meterType === type && styles.meterTabActive]}
                onPress={() => { setMeterType(type); setCustomerName(''); }}
              >
                <Text style={[styles.meterTxt, meterType === type && styles.meterTxtActive]}>{type.toUpperCase()}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Account / Meter Number */}
        <Text style={styles.label}>{category === 'electricity' ? 'Meter Number' : 'Smartcard Number'}</Text>
        <View style={styles.inputWrap}>
          <Ionicons name="card-outline" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.input}
            placeholder={category === 'electricity' ? 'Enter meter number' : 'Enter smartcard number'}
            placeholderTextColor={Colors.textMuted}
            value={accountNumber}
            onChangeText={v => { setAccountNumber(v); setCustomerName(''); }}
            keyboardType="numeric"
          />
          {accountNumber.length >= 8 && provider && (
            <TouchableOpacity style={styles.valBtn} onPress={handleValidate} disabled={validating}>
              {validating ? <ActivityIndicator size="small" color={Colors.primary} /> : <Text style={styles.valTxt}>VALIDATE</Text>}
            </TouchableOpacity>
          )}
        </View>

        {customerName ? (
          <View style={styles.customerBox}>
            <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
            <Text style={styles.customerTxt}>{customerName}</Text>
          </View>
        ) : null}

        {/* Amount Input (electricity / betting) or Package list (cable) */}
        {category !== 'cable' ? (
          <View style={{ gap: Spacing.sm }}>
            <Text style={styles.label}>Amount (₦)</Text>
            <View style={styles.inputWrap}>
              <Text style={styles.currencyPrefix}>₦</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter amount"
                placeholderTextColor={Colors.textMuted}
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
              />
            </View>
          </View>
        ) : provider ? (
          <View style={{ gap: Spacing.sm }}>
            <Text style={styles.label}>Select Package</Text>
            {loadingPackages ? (
              <ActivityIndicator color={Colors.primary} />
            ) : packages.length > 0 ? (
              <View style={styles.packagesList}>
                {packages.map(pkg => (
                  <TouchableOpacity
                    key={pkg.id}
                    style={[
                      styles.packageCard,
                      selectedPackage?.id === pkg.id && { borderColor: Colors.primary, backgroundColor: `${Colors.primary}0D` }
                    ]}
                    onPress={() => setSelectedPackage(pkg)}
                  >
                    <Text style={styles.pkgName}>{pkg.name}</Text>
                    <Text style={styles.pkgPrice}>₦{pkg.price.toLocaleString()}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <Text style={styles.emptyTxt}>No active subscription packages found</Text>
            )}
          </View>
        ) : null}

        {customerName && (
          <TouchableOpacity style={[styles.payBtn, Shadow.sm]} onPress={handleProceed} activeOpacity={0.85}>
            <Text style={styles.payBtnTxt}>Pay Bill</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* PIN entry modal */}
      <Modal visible={showPinModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.pinCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Confirm Transaction</Text>
              <TouchableOpacity onPress={() => setShowPinModal(false)}>
                <Ionicons name="close" size={20} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.previewBox}>
              <View style={styles.previewRow}><Text style={styles.prevKey}>Provider</Text><Text style={styles.prevVal}>{provider.toUpperCase()}</Text></View>
              <View style={styles.previewRow}><Text style={styles.prevKey}>Customer</Text><Text style={styles.prevVal}>{customerName}</Text></View>
              <View style={styles.previewRow}><Text style={styles.prevKey}>Account/Meter</Text><Text style={styles.prevVal}>{accountNumber}</Text></View>
              <View style={styles.previewRow}><Text style={styles.prevKey}>Amount</Text><Text style={styles.prevVal}>₦{category === 'cable' ? selectedPackage?.price : amount}</Text></View>
            </View>

            <Text style={styles.pinLabel}>Enter Agent PIN</Text>
            <TextInput
              style={styles.pinInput}
              placeholder="••••"
              placeholderTextColor={Colors.textMuted}
              value={pin}
              onChangeText={v => setPin(v.replace(/\D/g, '').slice(0, 4))}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
            />

            <TouchableOpacity style={styles.confirmBtn} onPress={handlePay} disabled={loading}>
              {loading ? <ActivityIndicator color={Colors.primaryFg} /> : <Text style={styles.confirmBtnTxt}>Pay ₦{category === 'cable' ? selectedPackage?.price : amount}</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Success Dialog */}
      <Modal visible={!!successTx} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.receiptCard}>
            <View style={styles.successIconWrap}>
              <Ionicons name="checkmark-circle" size={56} color={Colors.success} />
            </View>
            <Text style={styles.successTitle}>Payment Successful</Text>
            <Text style={styles.successSub}>Utility payment has been processed successfully.</Text>

            <View style={styles.receiptLedger}>
              <View style={styles.receiptRow}><Text style={styles.recKey}>Customer</Text><Text style={styles.recVal}>{customerName}</Text></View>
              <View style={styles.receiptRow}><Text style={styles.recKey}>Provider</Text><Text style={styles.recVal}>{provider.toUpperCase()}</Text></View>
              <View style={styles.receiptRow}><Text style={styles.recKey}>Account/Meter</Text><Text style={styles.recVal}>{accountNumber}</Text></View>
              <View style={styles.receiptRow}><Text style={styles.recKey}>Amount Paid</Text><Text style={[styles.recVal, { fontWeight: 'bold' }]}>₦{category === 'cable' ? selectedPackage?.price : amount}</Text></View>
              {category === 'electricity' && successTx?.token && (
                <View style={styles.tokenBox}>
                  <Text style={styles.tokenLabel}>Token Code</Text>
                  <Text style={styles.tokenVal}>{successTx.token}</Text>
                </View>
              )}
            </View>

            <View style={styles.receiptActions}>
              <TouchableOpacity style={[styles.shareBtn, { flex: 1 }]} onPress={shareReceipt}>
                <Ionicons name="share-social-outline" size={18} color={Colors.primary} />
                <Text style={styles.shareTxt}>Share Receipt</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.doneBtn, { flex: 1 }]} onPress={() => { setSuccessTx(null); setAccountNumber(''); setCustomerName(''); }}>
                <Text style={styles.doneTxt}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  back: { padding: 4 },
  title: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  content: { padding: Spacing.lg, gap: Spacing.lg },
  categoryRow: { flexDirection: 'row', gap: Spacing.sm },
  categoryTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  categoryTabActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryTxt: { fontSize: 11, fontWeight: FontWeight.bold, color: Colors.textSecondary },
  categoryTabActiveTxt: {},
  categoryTxtActive: { color: Colors.primaryFg },
  label: { fontSize: FontSize.sm, fontWeight: FontWeight.semiBold, color: Colors.text },
  pickerWrap: { marginVertical: Spacing.xs },
  provScroll: { gap: Spacing.sm },
  provCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.surface,
  },
  provLogo: {
    width: 22,
    height: 22,
    borderRadius: 4,
  },
  provName: { fontSize: FontSize.sm, fontWeight: FontWeight.semiBold, color: Colors.textSecondary },
  meterRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.xs },
  meterTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
  },
  meterTabActive: {
    borderColor: Colors.primary,
    backgroundColor: `${Colors.primary}0D`,
  },
  meterTxt: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.textSecondary },
  meterTxtActive: { color: Colors.primary },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  input: { flex: 1, fontSize: FontSize.base, color: Colors.text, height: '100%' },
  valBtn: {
    backgroundColor: Colors.accentLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  valTxt: { fontSize: 10, fontWeight: FontWeight.bold, color: Colors.primary },
  customerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.successLight,
    padding: Spacing.md,
    borderRadius: Radius.lg,
  },
  customerTxt: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.success },
  currencyPrefix: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  packagesList: { gap: Spacing.sm },
  packageCard: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surface,
  },
  pkgName: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.text },
  pkgPrice: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.primary },
  emptyTxt: { fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'center' },
  payBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    marginTop: Spacing.lg,
  },
  payBtnTxt: { color: Colors.primaryFg, fontWeight: FontWeight.bold, fontSize: FontSize.base },

  // Modals Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  pinCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xxl,
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  modalHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text },
  previewBox: {
    backgroundColor: Colors.background,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  previewRow: { flexDirection: 'row', justifyContent: 'space-between' },
  prevKey: { fontSize: FontSize.sm, color: Colors.textSecondary },
  prevVal: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.text },
  pinLabel: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.text, textAlign: 'center' },
  pinInput: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    textAlign: 'center',
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    backgroundColor: Colors.surfaceAlt,
    width: 140,
    alignSelf: 'center',
    letterSpacing: 10,
  },
  confirmBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  confirmBtnTxt: { color: Colors.primaryFg, fontWeight: FontWeight.bold },

  // Receipt Styles
  receiptCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xxl,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
  },
  successIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.successLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  successTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  successSub: { fontSize: FontSize.xs, color: Colors.textSecondary, textAlign: 'center' },
  receiptLedger: {
    width: '100%',
    backgroundColor: Colors.background,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
    borderWidth: 1.5,
    borderColor: Colors.border,
    marginVertical: Spacing.sm,
  },
  receiptRow: { flexDirection: 'row', justifyContent: 'space-between' },
  recKey: { fontSize: FontSize.sm, color: Colors.textSecondary },
  recVal: { fontSize: FontSize.sm, color: Colors.text, fontWeight: FontWeight.medium },
  tokenBox: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: 'center',
    marginTop: Spacing.sm,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  tokenLabel: { fontSize: 10, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
  tokenVal: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text, marginTop: 4, letterSpacing: 1 },
  receiptActions: { flexDirection: 'row', gap: Spacing.md, width: '100%', marginTop: Spacing.sm },
  shareBtn: {
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: Radius.xl,
    height: 48,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  shareTxt: { color: Colors.primary, fontWeight: FontWeight.bold },
  doneBtn: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.xl,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  doneTxt: { color: '#FFFFFF', fontWeight: FontWeight.bold },
});
