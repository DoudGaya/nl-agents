import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme';
import { Copy, ui } from './Workspace';
import {
  CustomerProgress,
  isFollowUpDue,
  nextSteps,
} from '../lib/customer-progress';

export function CustomerCard({
  customer,
  onPress,
}: {
  customer: CustomerProgress;
  onPress: () => void;
}) {
  const p = customer.progress;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View ${customer.name}, ${nextSteps[customer.nextStep].title}`}
      onPress={onPress}
      style={[ui.panel, { gap: 12 }]}
    >
      <View style={ui.between}>
        <View style={{ flex: 1 }}>
          <Copy style={ui.strong}>{customer.name}</Copy>
          <Copy style={ui.caption}>
            {customer.phone
              ? `+${customer.phone}`
              : `Phone ending ${customer.phoneLastFour || '—'}`}
          </Copy>
        </View>
        <Ionicons name="arrow-forward" size={20} color={Colors.textSecondary} />
      </View>
      <View style={{ flexDirection: 'row', gap: 5 }}>
        {[p.invited, !!p.acceptedAt, p.registered, p.kycComplete, p.funded].map(
          (done, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                height: 4,
                borderRadius: 4,
                backgroundColor: done ? Colors.success : Colors.surfaceAlt,
              }}
            />
          ),
        )}
      </View>
      <View style={ui.between}>
        <Copy
          style={[
            ui.caption,
            {
              color:
                customer.nextStep === 'COMPLETE' ? Colors.success : Colors.text,
            },
          ]}
        >
          {nextSteps[customer.nextStep].title}
        </Copy>
        {isFollowUpDue(customer.followUpAt) && (
          <Copy
            style={[ui.caption, { color: Colors.warning, fontWeight: '600' }]}
          >
            Follow-up due
          </Copy>
        )}
      </View>
    </Pressable>
  );
}
export function CustomerJourney({ customer }: { customer: CustomerProgress }) {
  const p = customer.progress;
  const steps = [
    {
      title: 'Invitation created',
      done: p.invited,
      detail: p.invited
        ? 'Your invitation is ready.'
        : 'Joined through a referral; no individual invitation was recorded.',
    },
    {
      title: 'Invitation accepted',
      done: !!p.acceptedAt,
      detail: p.acceptedAt
        ? new Date(p.acceptedAt).toLocaleDateString()
        : p.registered
          ? 'No acceptance event was recorded for this referral.'
          : 'Waiting for them to accept the personal invitation.',
    },
    {
      title: 'Account registered',
      done: p.registered,
      detail: p.registered
        ? 'Account created and phone verification completed.'
        : 'They create their account and verify their phone.',
    },
    {
      title: 'Identity verified',
      done: p.kycComplete,
      detail: p.kycComplete
        ? 'Identity checks completed.'
        : customer.trackingUnavailable
          ? 'Private'
          : `Status: ${p.kycStatus.toLowerCase().replace(/_/g, ' ')}. Completed in their own account.`,
    },
    {
      title: 'Wallet funded',
      done: p.funded,
      detail: p.funded
        ? 'First wallet funding recorded.'
        : customer.trackingUnavailable
          ? 'Private'
          : 'Waiting for their first wallet funding.',
    },
  ];
  return (
    <View>
      {steps.map((step, i) => (
        <View key={step.title} style={{ flexDirection: 'row', gap: 14 }}>
          <View style={{ alignItems: 'center', width: 28 }}>
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: step.done ? Colors.success : Colors.surfaceAlt,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {step.done ? (
                <Ionicons name="checkmark" size={16} color="#FFF" />
              ) : (
                <Copy style={[ui.caption, { fontWeight: '600' }]}>{i + 1}</Copy>
              )}
            </View>
            {i < steps.length - 1 && (
              <View
                style={{
                  flex: 1,
                  width: 1,
                  minHeight: 28,
                  backgroundColor: Colors.border,
                }}
              />
            )}
          </View>
          <View style={{ flex: 1, paddingBottom: 23 }}>
            <Copy style={ui.strong}>{step.title}</Copy>
            <Copy style={ui.caption}>{step.detail}</Copy>
          </View>
        </View>
      ))}
    </View>
  );
}
