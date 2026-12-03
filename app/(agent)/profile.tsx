import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../src/store/useAuthStore';
import { AgentQRCode } from '../../src/components/AgentQRCode';
import {
  Button,
  Copy,
  Heading,
  Panel,
  Row,
  Screen,
  ui,
} from '../../src/components/Workspace';
import { Colors } from '../../src/theme';
export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [showCode, setShowCode] = useState(false);
  const [busy, setBusy] = useState(false);
  const agent = user?.agentProfile;
  function signOut() {
    Alert.alert(
      'Sign out of Nillar Agent?',
      'You can sign in again when you’re ready.',
      [
        { text: 'Stay signed in', style: 'cancel' },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await logout();
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  }
  return (
    <Screen>
      <Heading
        eyebrow="NILLAR / AGENT"
        title="Your account"
        subtitle="The essentials, all in one place."
      />
      <Panel>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <View
            style={{
              width: 52,
              height: 52,
              borderRadius: 26,
              backgroundColor: Colors.surfaceAlt,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Copy style={ui.sectionTitle}>
              {[user?.firstName?.[0], user?.lastName?.[0]]
                .filter(Boolean)
                .join('')
                .toUpperCase()}
            </Copy>
          </View>
          <View style={{ flex: 1 }}>
            <Copy style={ui.sectionTitle}>
              {user?.firstName} {user?.lastName}
            </Copy>
            <Copy style={ui.caption}>{user?.email}</Copy>
          </View>
        </View>
        <Copy style={ui.caption}>
          {agent?.agentCode || 'Application in progress'} ·{' '}
          {agent?.tier?.toLowerCase()} agent · {agent?.status?.toLowerCase()}
        </Copy>
      </Panel>
      <Panel>
        <Copy style={ui.eyebrow}>YOUR WORK</Copy>
        <Row
          title="Earnings"
          detail="Commission history and status"
          icon="receipt-outline"
          onPress={() => router.push('/(agent)/commissions')}
        />
        <Row
          title="Commission wallet"
          detail="Balance and wallet activity"
          icon="wallet-outline"
          onPress={() => router.push('/(agent)/wallet')}
        />
        <Row
          title="Referral centre"
          detail="Your shared referral links"
          icon="link-outline"
          onPress={() => router.push('/(agent)/referrals')}
        />
        {agent?.agentType === 'SUPER_AGENT' &&
          agent.capabilities?.networkManagement && (
            <Row
              title="Agent network"
              detail="Support the agents in your network"
              icon="git-network-outline"
              onPress={() => router.push('/(agent)/network')}
            />
          )}
      </Panel>
      <Panel>
        <Copy style={ui.eyebrow}>ACCOUNT & HELP</Copy>
        <Row
          title="Your verification"
          detail={
            'Identity status: ' +
            (agent?.kycStatus || 'not started').toLowerCase().replace(/_/g, ' ')
          }
          icon="shield-checkmark-outline"
          onPress={() => router.push('/(auth)/kyc')}
        />
        <Row
          title="Notifications"
          icon="notifications-outline"
          onPress={() => router.push('/(agent)/notifications')}
        />
        <Row
          title="Support"
          detail="Ask a question or report a problem"
          icon="help-circle-outline"
          onPress={() => router.push('/(agent)/support')}
        />
      </Panel>
      <Button
        secondary
        label={showCode ? 'Hide agent QR code' : 'Show agent QR code'}
        icon="qr-code-outline"
        onPress={() => setShowCode(!showCode)}
      />
      {showCode && agent && (
        <Panel>
          <AgentQRCode
            agentCode={agent.agentCode}
            agentName={[user?.firstName, user?.lastName]
              .filter(Boolean)
              .join(' ')}
          />
        </Panel>
      )}
      <Button
        secondary
        label="Sign out"
        icon="log-out-outline"
        busy={busy}
        onPress={signOut}
      />
    </Screen>
  );
}
