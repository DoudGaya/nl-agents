import React from 'react';
import { View, StyleSheet, TouchableOpacity, Share } from 'react-native';
import { BrandText as Text } from './BrandText';
import QRCode from 'react-native-qrcode-svg';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../theme';
import { environment } from '../config/environment';

interface Props {
  agentCode: string;
  agentName: string;
}

export function AgentQRCode({ agentCode, agentName }: Props) {
  const url = `${environment.webAppBaseUrl}/signup?agent=${encodeURIComponent(agentCode)}`;

  async function shareCode() {
    await Share.share({ message: `Sign up on Nillar using my agent code: ${agentCode}\n${url}`, url });
  }

  return (
    <View style={styles.container}>
      <View style={[styles.qrBox, Shadow.md]}>
        <QRCode value={url} size={180} color={Colors.text} backgroundColor={Colors.card} />
      </View>
      <Text style={styles.code}>{agentCode}</Text>
      <Text style={styles.name}>{agentName}</Text>
      <TouchableOpacity style={styles.shareBtn} onPress={shareCode} activeOpacity={0.75}>
        <Text style={styles.shareTxt}>Share Referral Link</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: Spacing.md },
  qrBox: { backgroundColor: Colors.card, borderRadius: Radius.xl, padding: Spacing.lg },
  code: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, letterSpacing: 2, color: Colors.text },
  name: { fontSize: FontSize.sm, color: Colors.textSecondary },
  shareBtn: { backgroundColor: Colors.primary, borderRadius: Radius.lg, paddingHorizontal: Spacing.xxl, paddingVertical: Spacing.md, marginTop: Spacing.sm },
  shareTxt: { color: Colors.primaryFg, fontWeight: FontWeight.semiBold, fontSize: FontSize.base },
});
