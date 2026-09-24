# Nillar Agent App

Mobile application for Nillar field agents. Built with Expo + React Native.

## Setup

```bash
cd nillar-agent
npm install
cp .env.example .env
# Edit .env with LAN-reachable development URLs
npx expo start
```

## Features

- **Login / Register** — Agent authentication
- **KYC** — Identity verification flow
- **Dashboard** — Wallet balance, stats, quick actions
- **Onboard User** — Generate referral links for customers
- **Commissions** — Earnings tracking with filters
- **Users** — View onboarded customers
- **Wallet** — Balance + withdrawal requests
- **Profile** — QR code, tier badge, settings

## Architecture

- `expo-router` for file-based routing
- `zustand` for global state
- `expo-secure-store` for JWT token storage
- Nillar brand colours: black primary, #10B981 accent

## API

Connects to the main Nillar backend. All requests include:
- `Authorization: Bearer <token>`
- `x-app-source: nillar-agent` header

Agent endpoints: `/api/agent/*`

## Internal Android release candidate

The `preview` EAS profile creates an installable APK with a separate
`com.nillar.agent.preview` application ID. It cannot be configured to use the
production API and it displays a visible staging warning inside the dashboard.

Configure the Expo project's **preview** environment with these public values:

```text
EXPO_PUBLIC_API_URL=https://<staging-api-host>
EXPO_PUBLIC_APP_URL=https://<staging-web-host>
EXPO_PUBLIC_SUPPORT_WHATSAPP=<optional verified number>
EXPO_PUBLIC_SUPPORT_PHONE=<optional verified number>
```

Then validate and build:

```bash
npm run release:check
npm run build:preview:android
```

Never put private API keys in `EXPO_PUBLIC_*` variables. Preview builds keep
assisted banking and payouts disabled through server-side feature flags.

## Growth Links

- Customer onboarding uses `/api/agent/onboard-user` and receives a tracked `signup?ref=<referralCode>` link.
- Agent QR cards may still share `signup?agent=<agentCode>`; the backend resolves both code types.
- Super-agent recruitment uses `https://pay.nillar.com/agent/join?super=<agentCode>`, which opens `nillar-agent://register?super=<agentCode>` when the app is installed.
- Registration submits `superAgentCode` to `/api/agent/register` when the app is opened from a super-agent invite.
# nl-agents
