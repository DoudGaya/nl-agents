import React, { useState } from 'react';
import {
  View, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Image, Modal, Alert, Share
} from 'react-native';
import { BrandText as Text } from '../../src/components/BrandText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, ApiError } from '../../src/lib/api';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';

const NETWORKS = [
  { id: 'MTN', name: 'MTN', color: '#FFCC00', logo: require('../../assets/network-icons/mtn.png') },
  { id: 'AIRTEL', name: 'Airtel', color: '#E11A22', logo: require('../../assets/network-icons/airtel.png') },
  { id: 'GLO', name: 'GLO', color: '#27A446', logo: require('../../assets/network-icons/glo.png') },
  { id: '9MOBILE', name: '9mobile', color: '#005D50', logo: require('../../assets/network-icons/9mobile.png') },
];

const SUGGESTIONS = [100, 200, 500, 1000, 2000, 5000];

export default function AirtimeScreen() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [network, setNetwork] = useState('');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [successTx, setSuccessTx] = useState<any>(null);

  function validate() {
    if (!network) { Alert.alert('Error', 'Please select a network provider'); return false; }
    if (phone.replace(/\D/g, '').length < 10) { Alert.alert('Error', 'Please enter a valid phone number'); return false; }
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt < 50) { Alert.alert('Error', 'Minimum purchase is ₦50'); return false; }
    return true;
  }

  function handleProceed() {
    if (!validate()) return;
    setShowPinModal(true);
  }

  async function handlePurchase() {
    if (pin.length !== 4) {
      Alert.alert('Error', 'Please enter your 4-digit PIN');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post<{ success: boolean; data: any }>('/api/airtime/purchase', {
        phone: phone.trim(),
        network,
        amount: parseFloat(amount),
        pin,
      });
      if (!res.data?.transaction) throw new Error('Transaction response was incomplete');
      setSuccessTx(res.data.transaction);
      setShowPinModal(false);
    } catch (err: unknown) {
      Alert.alert('Purchase Failed', err instanceof ApiError ? err.message : 'Please check your PIN and balance');
    } finally {
      setLoading(false);
      setPin('');
    }
  }

  async function shareReceipt() {
    if (!successTx) return;
    await Share.share({
      message: `Nillar Agent Airtime Receipt\n-----------------------\nNetwork: ${network.toUpperCase()}\nRecipient: ${phone}\nAmount: ₦${amount}\nReference: ${successTx.reference}\nDate: ${new Date(successTx.timestamp).toLocaleString()}\nStatus: Successful\nThank you for choosing Nillar.`,
    });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Buy Airtime</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Network Selector Cards */}
        <Text style={styles.label}>Select Network</Text>
        <View style={styles.networkRow}>
          {NETWORKS.map(net => (
            <TouchableOpacity
              key={net.id}
              style={[
                styles.networkCard,
                network === net.id && { borderColor: Colors.primary, backgroundColor: `${Colors.primary}0D` }
              ]}
              onPress={() => setNetwork(net.id)}
              activeOpacity={0.8}
            >
              <Image source={net.logo} style={styles.networkCircle} resizeMode="contain" />
              <Text style={styles.networkName}>{net.name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recipient Phone Number */}
        <Text style={styles.label}>Recipient Phone Number</Text>
        <View style={styles.inputWrap}>
          <Ionicons name="call-outline" size={18} color={Colors.textMuted} />
          <TextInput
            style={styles.input}
            placeholder="e.g. 08012345678"
            placeholderTextColor={Colors.textMuted}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
        </View>

        {/* Amount Input */}
        <Text style={styles.label}>Amount (₦)</Text>
        <View style={styles.inputWrap}>
          <Text style={styles.currencyPrefix}>₦</Text>
          <TextInput
            style={styles.input}
            placeholder="Min. 50"
            placeholderTextColor={Colors.textMuted}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
          />
        </View>

        {/* Smart Amount Suggestions */}
        <View style={styles.suggestionGrid}>
          {SUGGESTIONS.map(val => (
            <TouchableOpacity
              key={val}
              style={styles.suggestBtn}
              onPress={() => setAmount(String(val))}
            >
              <Text style={styles.suggestTxt}>₦{val.toLocaleString()}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={[styles.proceedBtn, Shadow.sm]} onPress={handleProceed} activeOpacity={0.85}>
          <Text style={styles.proceedBtnTxt}>Continue</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* PIN entry modal */}
      <Modal visible={showPinModal} transparent animationType="fade" onRequestClose={() => setShowPinModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.pinCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Confirm Purchase</Text>
              <TouchableOpacity onPress={() => setShowPinModal(false)}>
                <Ionicons name="close" size={20} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.previewBox}>
              <View style={styles.previewRow}><Text style={styles.prevKey}>Network</Text><Text style={styles.prevVal}>{network.toUpperCase()}</Text></View>
              <View style={styles.previewRow}><Text style={styles.prevKey}>Recipient</Text><Text style={styles.prevVal}>{phone}</Text></View>
              <View style={styles.previewRow}><Text style={styles.prevKey}>Amount</Text><Text style={styles.prevVal}>₦{amount}</Text></View>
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

            <TouchableOpacity style={styles.confirmBtn} onPress={handlePurchase} disabled={loading}>
              {loading ? <ActivityIndicator color={Colors.primaryFg} /> : <Text style={styles.confirmBtnTxt}>Pay ₦{amount}</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Success receipt modal */}
      <Modal visible={!!successTx} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.receiptCard}>
            <View style={styles.successIconWrap}>
              <Ionicons name="checkmark-circle" size={56} color={Colors.success} />
            </View>
            <Text style={styles.successTitle}>{successTx?.status === 'PENDING' ? 'Transaction Processing' : 'Transaction Successful'}</Text>
            <Text style={styles.successSub}>{successTx?.status === 'PENDING' ? 'Airtime delivery is being confirmed.' : 'Airtime purchase processed successfully.'}</Text>

            <View style={styles.receiptLedger}>
              <View style={styles.receiptRow}><Text style={styles.recKey}>Recipient</Text><Text style={styles.recVal}>{phone}</Text></View>
              <View style={styles.receiptRow}><Text style={styles.recKey}>Network</Text><Text style={styles.recVal}>{network.toUpperCase()}</Text></View>
              <View style={styles.receiptRow}><Text style={styles.recKey}>Amount Paid</Text><Text style={[styles.recVal, { fontWeight: 'bold' }]}>₦{amount}</Text></View>
              <View style={styles.receiptRow}><Text style={styles.recKey}>Reference</Text><Text style={styles.recVal}>{successTx?.reference}</Text></View>
            </View>

            <View style={styles.receiptActions}>
              <TouchableOpacity style={[styles.shareBtn, { flex: 1 }]} onPress={shareReceipt}>
                <Ionicons name="share-social-outline" size={18} color={Colors.primary} />
                <Text style={styles.shareTxt}>Share Receipt</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.doneBtn, { flex: 1 }]} onPress={() => { setSuccessTx(null); setPhone(''); setAmount(''); }}>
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
  label: { fontSize: FontSize.sm, fontWeight: FontWeight.semiBold, color: Colors.text },
  networkRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.xs },
  networkCard: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    backgroundColor: Colors.surface,
    gap: Spacing.sm,
  },
  networkCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  networkLetter: { color: '#FFFFFF', fontWeight: FontWeight.bold, fontSize: FontSize.md },
  networkName: { fontSize: 11, fontWeight: FontWeight.bold, color: Colors.textSecondary },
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
  currencyPrefix: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  suggestionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  suggestBtn: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xs + 2,
    backgroundColor: Colors.surface,
  },
  suggestTxt: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.textSecondary },
  proceedBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    marginTop: Spacing.lg,
  },
  proceedBtnTxt: { color: Colors.primaryFg, fontWeight: FontWeight.bold, fontSize: FontSize.base },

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
