export interface CustomerProgress {
  id: string;
  leadId: string | null;
  customerId: string | null;
  name: string;
  phone: string | null;
  phoneLastFour: string | null;
  leadStatus: string | null;
  followUpAt: string | null;
  note: string;
  createdAt: string;
  trackingUnavailable: boolean;
  nextStep:
    | 'ACCEPT_INVITE'
    | 'REGISTER'
    | 'KYC'
    | 'FUND_WALLET'
    | 'COMPLETE'
    | 'CLOSED'
    | 'UNAVAILABLE';
  progress: {
    invited: boolean;
    acceptedAt: string | null;
    registered: boolean;
    registeredAt: string | null;
    kycStatus: string;
    kycComplete: boolean;
    kycVerifiedAt: string | null;
    funded: boolean;
    completed: number;
  };
}
export const nextSteps: Record<
  CustomerProgress['nextStep'],
  { title: string; detail: string }
> = {
  ACCEPT_INVITE: {
    title: 'Waiting for acceptance',
    detail: 'Share the invitation and help them take the first step.',
  },
  REGISTER: {
    title: 'Finish registration',
    detail: 'Ask them to create their account and verify their phone number.',
  },
  KYC: {
    title: 'Complete identity checks',
    detail:
      'Guide them to verification in their own Nillar account. They submit their details privately.',
  },
  FUND_WALLET: {
    title: 'Make a first deposit',
    detail: 'Help them find funding instructions in their Nillar wallet.',
  },
  COMPLETE: {
    title: 'Ready to use Nillar',
    detail: 'Their account is registered, identity verified and wallet funded.',
  },
  CLOSED: {
    title: 'Follow-up closed',
    detail: 'This invitation was marked as declined or invalid.',
  },
  UNAVAILABLE: {
    title: 'Progress is private',
    detail:
      'This account is not attributed to you. Its verification and funding information are unavailable.',
  },
};
export function normalizePhone(value: string): string | null {
  const digits = value.replace(/[\s()+-]/g, '');
  const normalized = digits.startsWith('0') ? `234${digits.slice(1)}` : digits;
  return /^234[789][01]\d{8}$/.test(normalized) ? normalized : null;
}
export function contactUrl(
  channel: 'call' | 'whatsapp',
  phone: string,
  message = '',
) {
  const normalized = normalizePhone(phone);
  if (!normalized)
    throw new Error('A valid Nigerian mobile number is required.');
  return channel === 'call'
    ? `tel:+${normalized}`
    : `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
export function followUpMessage(customer: CustomerProgress, link?: string) {
  const greeting = `Hello ${customer.name.split(' ')[0]}, this is your Nillar agent. Would you like help getting started?`;
  return link && !customer.progress.registered
    ? `${greeting}\nHere is your invitation: ${link}`
    : greeting;
}
export function isFollowUpDue(value: string | null, now = new Date()) {
  return Boolean(value && new Date(value).getTime() <= now.getTime());
}
