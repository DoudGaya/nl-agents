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
- **Home** — Commission balance, focused invitation action, and daily workload
- **Customer workspace** — Invitations, registration/KYC/funding progress, next steps, consented Call/WhatsApp actions and follow-up notes/dates
- **Onboard User** — Review and share personal, expiring customer invitations
- **Commissions** — Earnings tracking with filters
- **Tasks** — Start assignments, record completion notes, and track completed work
- **Wallet** — Balance + withdrawal requests
- **Profile** — QR code, tier badge, settings

## Architecture

- `expo-router` for file-based routing
- `zustand` for global state
- `expo-secure-store` for JWT token storage
- Nillar brand: charcoal, white and warm stone, with restrained status colours and local Instrument Sans

## API

Connects to the main Nillar backend. All requests include:
- `Authorization: Bearer <token>`
- `x-app-source: nillar-agent-mobile` header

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

- Customer onboarding uses `/api/agent/onboard-user` and receives a personal `join/customer/<signed-token>` invitation. Explicit acceptance continues to the agent’s referral signup URL.
- Agent QR cards may still share `signup?agent=<agentCode>`; the backend resolves both code types.
- Super-agent recruitment uses `https://pay.nillar.com/agent/join?super=<agentCode>`, which opens `nillar-agent://register?super=<agentCode>` when the app is installed.
- Registration submits `superAgentCode` to `/api/agent/register` when the app is opened from a super-agent invite.
# nl-agents

See [Mobile experience and release notes](docs/MOBILE_EXPERIENCE.md) for progress semantics, contact privacy, backend release scope and verification.

## Clipboard errors in an existing development build

`Cannot find native module 'ExpoClipboard'` means the installed Android/iOS
binary does not contain the native library. `expo-clipboard` is already installed
at the Expo SDK 54-compatible version. Installing JavaScript packages or clearing
Metro cannot add native modules to an existing APK.

The invitation, login and referral screens use an optional Clipboard helper, so
an older client can still load the routes and use manual copying/pasting or the
system share sheet. After updating the code, restart Metro and reload the app:

```bash
npx expo start --dev-client --clear
```

To enable native copy/paste, rebuild using the existing development profile,
install the resulting development APK, and reconnect to Metro:

```bash
npx eas-cli build --platform android --profile development
```

If your local Android toolchain is configured and a device/emulator is connected,
`npx expo run:android` is the local build alternative. A cloud build has not been
queued automatically. See [Expo development builds](https://docs.expo.dev/develop/development-builds/introduction/).

Run `node scripts/check-clipboard.mjs` for the native-module and route-loading
regression checks.
# nillar-agent-mobile
