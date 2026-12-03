import React, { useState } from 'react';
import {
  View, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Linking, Modal, Alert
} from 'react-native';
import { BrandText as Text } from '../../src/components/BrandText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { api, ApiError } from '../../src/lib/api';
import { useAuthStore } from '../../src/store/useAuthStore';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';

const FAQS = [
  {
    q: 'How do I clear my pending commissions?',
    a: 'Check Earnings for the status of each commission. Pending commissions are confirmed according to the applicable commission rules. If something looks wrong, send support the commission reference.'
  },
  {
    q: 'What are the charges for Cash-Out?',
    a: 'Customer cash handling is not enabled in sales-distribution mode. Charges and operating rules will be shown here only after Nillar activates regulated agent-banking services.'
  },
  {
    q: 'How do I upgrade my Agent Level?',
    a: 'Your level (tier) upgrades automatically based on your monthly transaction volume: Level 1 (Bronze) is for standard registrations, Level 2 (Silver) at ₦500k monthly volume, and Level 3 (Gold) at ₦2M+ monthly volume.'
  },
  {
    q: 'A customer deposit failed but they were debited. What should I do?',
    a: 'Ask the customer to report the issue from their own Nillar account and contact the sending bank with the payment reference. Do not promise a reversal or request their PIN, password or OTP. Escalate through support if they need help.'
  }
];

export default function SupportScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();

  // FAQ Accordion State
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  // Form State
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Emergency Modal State
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [locking, setLocking] = useState(false);

  function toggleFaq(index: number) {
    setExpandedFaq(expandedFaq === index ? null : index);
  }

  async function handleWhatsApp() {
    const supportNumber = process.env.EXPO_PUBLIC_SUPPORT_WHATSAPP?.replace(/\D/g, '');
    if (!supportNumber) {
      Alert.alert('WhatsApp unavailable', 'Please submit a support ticket while the verified WhatsApp channel is being configured.');
      return;
    }
    const whatsappUrl = `https://wa.me/${supportNumber}?text=Hello%20Nillar%20Support,%20I%20am%20an%20agent%20needing%20assistance.`;
    const supported = await Linking.canOpenURL(whatsappUrl);
    if (supported) {
      await Linking.openURL(whatsappUrl);
    } else {
      Alert.alert('Error', 'WhatsApp is not installed on this device.');
    }
  }

  async function handleCall() {
    const supportNumber = process.env.EXPO_PUBLIC_SUPPORT_PHONE;
    if (!supportNumber) {
      Alert.alert('Phone support unavailable', 'Please submit a support ticket while the verified phone channel is being configured.');
      return;
    }
    await Linking.openURL(`tel:${supportNumber}`);
  }

  async function handleSubmitTicket() {
    if (!subject.trim() || !message.trim()) {
      Alert.alert('Validation Error', 'Please fill in both subject and message.');
      return;
    }

    setSubmitting(true);
    try {
      const email = user?.email || 'agent@nillar.com';
      const name = user ? `${user.firstName} ${user.lastName}` : 'Nillar Agent';

      await api.post('/api/support', {
        email,
        name,
        subject: subject.trim(),
        message: message.trim()
      });

      Alert.alert('Ticket Created', 'Your support ticket has been logged successfully. We will email you within 24 hours.');
      setSubject('');
      setMessage('');
    } catch (err: unknown) {
      Alert.alert('Submission Failed', err instanceof ApiError ? err.message : 'Could not submit support ticket. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function triggerEmergencyLock() {
    setLocking(true);
    try {
      await api.post('/api/agent/emergency-lock', {
        reason: 'COERCION_OR_THREAT',
        details: 'Emergency safety lock activated from the Nillar Agent mobile app',
      });
      await logout();
      Alert.alert(
        'Account Locked',
        'Your sessions were revoked and the account was placed on hold. Contact Nillar Agent Operations to restore access.',
        [{ text: 'OK', onPress: () => router.replace('/(auth)/welcome') }]
      );
    } catch (error) {
      Alert.alert('Lock failed', error instanceof ApiError ? error.message : 'Submit a support ticket or use the verified contact channel immediately.');
    } finally {
      setLocking(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Support Center</Text>
        <TouchableOpacity style={styles.emergencyBtnHeader} onPress={() => setShowEmergencyModal(true)}>
          <Ionicons name="shield-outline" size={20} color={Colors.error} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* Contact Options Cards */}
        <View style={styles.contactRow}>
          <TouchableOpacity style={[styles.contactCard, Shadow.sm]} onPress={handleWhatsApp}>
            <Ionicons name="logo-whatsapp" size={28} color="#25D366" />
            <Text style={styles.contactTitle}>WhatsApp</Text>
            <Text style={styles.contactSub}>Chat 24/7</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={[styles.contactCard, Shadow.sm]} onPress={handleCall}>
            <Ionicons name="call-outline" size={28} color={Colors.primary} />
            <Text style={styles.contactTitle}>Phone Support</Text>
            <Text style={styles.contactSub}>{process.env.EXPO_PUBLIC_SUPPORT_PHONE || 'Ticket available'}</Text>
          </TouchableOpacity>
        </View>

        {/* Support Ticket Form */}
        <View style={[styles.formCard, Shadow.sm]}>
          <Text style={styles.sectionHeader}>Log a Support Ticket</Text>
          <Text style={styles.formInstruction}>Need help with a transaction or terminal issue? Let us know below.</Text>
          
          <Text style={styles.label}>Subject</Text>
          <View style={styles.inputWrap}>
            <Ionicons name="create-outline" size={18} color={Colors.textMuted} />
            <TextInput
              style={styles.input}
              placeholder="e.g. Failed POS Deposit payout"
              placeholderTextColor={Colors.textMuted}
              value={subject}
              onChangeText={setSubject}
            />
          </View>
          
          <Text style={styles.label}>Detailed Message</Text>
          <View style={[styles.inputWrap, styles.textAreaWrap]}>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Provide transaction reference numbers, amounts, and dates for faster resolution."
              placeholderTextColor={Colors.textMuted}
              value={message}
              onChangeText={setMessage}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmitTicket} disabled={submitting}>
            {submitting ? <ActivityIndicator color={Colors.primaryFg} /> : <Text style={styles.submitBtnTxt}>Submit Ticket</Text>}
          </TouchableOpacity>
        </View>

        {/* FAQs Section */}
        <Text style={styles.faqSectionTitle}>Frequently Asked Questions</Text>
        <View style={styles.faqContainer}>
          {FAQS.map((faq, index) => {
            const isExpanded = expandedFaq === index;
            return (
              <View key={index} style={styles.faqCard}>
                <TouchableOpacity style={styles.faqHeader} onPress={() => toggleFaq(index)} activeOpacity={0.7}>
                  <Text style={styles.faqQuestion}>{faq.q}</Text>
                  <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
                {isExpanded && (
                  <View style={styles.faqBody}>
                    <Text style={styles.faqAnswer}>{faq.a}</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {/* Duress Panic Banner */}
        <TouchableOpacity style={[styles.panicBanner, Shadow.sm]} onPress={() => setShowEmergencyModal(true)}>
          <View style={styles.panicIconWrap}>
            <Ionicons name="warning-outline" size={24} color={Colors.error} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.panicTitle}>Duress Safety Protocol</Text>
            <Text style={styles.panicSub}>Under attack or forced to make a transaction? Click to lock account.</Text>
          </View>
        </TouchableOpacity>

      </ScrollView>

      {/* Distress Alarm / Lock Modal */}
      <Modal visible={showEmergencyModal} transparent animationType="slide" onRequestClose={() => setShowEmergencyModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.panicCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.panicModalTitle}>Duress Activation</Text>
              <TouchableOpacity onPress={() => setShowEmergencyModal(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.panicWarning}>
              This immediately revokes active sessions, places the account on hold, suspends agent access, and records an Operations security alert. Use it only for a lost device, suspected compromise, coercion, or an active threat.
            </Text>

            <TouchableOpacity style={styles.activateBtn} onPress={triggerEmergencyLock} disabled={locking}>
              {locking ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.activateBtnTxt}>Activate Safety Lock</Text>}
            </TouchableOpacity>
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
  emergencyBtnHeader: { padding: 6 },
  content: { padding: Spacing.lg, gap: Spacing.lg },

  // Contact Row
  contactRow: { flexDirection: 'row', gap: Spacing.md },
  contactCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  contactTitle: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.text, marginTop: 4 },
  contactSub: { fontSize: 10, color: Colors.textSecondary },

  // Form Card
  formCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xxl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  sectionHeader: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text },
  formInstruction: { fontSize: FontSize.xs, color: Colors.textSecondary, marginBottom: Spacing.xs },
  label: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.text },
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
  textAreaWrap: {
    height: 100,
    paddingVertical: Spacing.sm,
  },
  input: { flex: 1, fontSize: FontSize.base, color: Colors.text, height: '100%' },
  textArea: { textAlignVertical: 'top' },
  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  submitBtnTxt: { color: Colors.primaryFg, fontWeight: FontWeight.bold, fontSize: FontSize.base },

  // FAQ
  faqSectionTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text, marginTop: Spacing.sm },
  faqContainer: { gap: Spacing.sm },
  faqCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  faqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
  },
  faqQuestion: { fontSize: FontSize.sm, fontWeight: FontWeight.semiBold, color: Colors.text, flex: 1, paddingRight: Spacing.md },
  faqBody: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  faqAnswer: { fontSize: FontSize.xs + 1, color: Colors.textSecondary, lineHeight: 18, marginTop: Spacing.xs },

  // Panic distress Lock Banner
  panicBanner: {
    flexDirection: 'row',
    backgroundColor: Colors.errorLight,
    borderWidth: 1.5,
    borderColor: Colors.error,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  panicIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  panicTitle: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.error },
  panicSub: { fontSize: 10, color: Colors.textSecondary, marginTop: 2, lineHeight: 14 },

  // Modals panic duress alert
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  panicCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xxl,
    padding: Spacing.xl,
    gap: Spacing.lg,
    borderWidth: 2,
    borderColor: Colors.error,
  },
  modalHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  panicModalTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.error },
  panicWarning: { fontSize: FontSize.xs + 1, color: Colors.textSecondary, lineHeight: 20 },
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
  activateBtn: {
    backgroundColor: Colors.error,
    borderRadius: Radius.xl,
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  activateBtnTxt: { color: '#FFFFFF', fontWeight: FontWeight.bold, fontSize: FontSize.base },
});
