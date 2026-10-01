# Nillar Agent Android Release-Candidate Runbook

**Release channel:** internal preview APK

**Expo project:** `@doudgaya/nillar-agent`

**Application ID:** `com.nillar.agent.preview`

The preview application is intentionally installable beside the production app. It displays a visible staging warning and fails its configuration build if it is pointed at `https://api.nillar.com`, a private address, a local address, or a non-HTTPS host.

## Current status

- Expo project created and linked.
- EAS `preview` build profile configured for internal Android APK distribution.
- Preview and production application identifiers separated.
- Staging/production URL validation is fail-closed.
- Android microphone, external-storage, and screen-overlay permissions blocked.
- Expo SDK dependency health: 18/18 Expo Doctor checks pass.
- Android Hermes bundle export passes.
- Android Continuous Native Generation prebuild passes.
- The isolated staging backend is live at `https://nillar-agent-staging.vercel.app` (Vercel deployment `dpl_GomXhJaztU68zxbVViihPDKSinMy`).
- Neon staging databases are isolated from production and all 24 primary plus 2 identity migrations have been applied.
- The EAS `preview` environment points both public URLs to the staging host. These are public configuration values, not secrets.
- Android preview build `ba2288e3-7cef-4a38-bbb6-42f23615a223` completed successfully from source revision `318c234538308f3fe2303a602c9346ede91d5592` on 25 September 2026.
- The signed APK is available from the [Expo internal install page](https://expo.dev/accounts/doudgaya/projects/nillar-agent/builds/ba2288e3-7cef-4a38-bbb6-42f23615a223). The build record expires on 9 October 2026.
- An authenticated staging smoke test confirms `SALES_DISTRIBUTION` mode: sales onboarding, referral sharing, commissions, and network management are enabled; financial services, assisted transactions, cash-in, and cash-out are disabled.

## Staging infrastructure

The preview build uses these reachable HTTPS endpoints:

1. `EXPO_PUBLIC_API_URL=https://nillar-agent-staging.vercel.app` — isolated backend with isolated primary and identity databases.
2. `EXPO_PUBLIC_APP_URL=https://nillar-agent-staging.vercel.app` — staging web host used for referral, Terms, and Privacy links.

The backend must have these server-side controls:

```text
AGENT_SALES_DISTRIBUTION_ENABLED=true
AGENT_FINANCIAL_SERVICES_ENABLED=false
AGENT_PAYOUTS_ENABLED=false
```

Do not use production database URLs, provider secrets, customer identities, or payment rails in staging. Use a provider sandbox or the approved non-production identity adapter only with synthetic identities.

## Expo preview environment

The environment has been configured with:

```text
EXPO_PUBLIC_API_URL=https://nillar-agent-staging.vercel.app
EXPO_PUBLIC_APP_URL=https://nillar-agent-staging.vercel.app
```

Verified support numbers may be added as `EXPO_PUBLIC_SUPPORT_WHATSAPP` and `EXPO_PUBLIC_SUPPORT_PHONE`. Leave them unset until verified. `EXPO_PUBLIC_*` values are embedded in the application and must never contain secrets.

## Build and distribute

```text
npm ci
npm run release:check
npm run build:preview:android
```

EAS returns a private internal-distribution link for the APK. Share it only with the named pilot testers. Record the EAS build ID, source revision, staging deployment ID, migration versions, tester list, and test window.

Current candidate:

- EAS build: `ba2288e3-7cef-4a38-bbb6-42f23615a223`
- Build profile: `preview`
- Distribution: `INTERNAL`
- Android package: `com.nillar.agent.preview`
- App/build version: `1.0.0 (1)`
- Source revision: `318c234538308f3fe2303a602c9346ede91d5592`
- Artifact verification: HTTP 200, `application/octet-stream`, 108,119,420 bytes
- Install page: `https://expo.dev/accounts/doudgaya/projects/nillar-agent/builds/ba2288e3-7cef-4a38-bbb6-42f23615a223`

## Native acceptance journey

Test with synthetic staging users on at least one current Android device and one lower-spec Android device.

| Journey | Expected result |
| --- | --- |
| First launch | Launcher name is `Nillar Agent Preview`; no production session is visible |
| Registration | OTP/account registration completes with validation and retry handling |
| Agent application | Policy, business location, address, and one identity attribute are required |
| Identity | Consent is explicit; only masked last-four values return to the app |
| Pending state | Applicant cannot reach approved-agent screens |
| Approval | Approved agent reaches dashboard after refreshing/signing in |
| Dashboard | `STAGING TEST BUILD — NO LIVE TRANSACTIONS` and sales-distribution notice are visible |
| Territory and tasks | Assigned territory/task appears; task moves `OPEN → IN_PROGRESS → COMPLETED` |
| Lead capture | Explicit consent is required; lead appears without raw identity data |
| Referral | QR/link uses the staging web host and preserves attribution |
| Commission | One approved event credits once; repeated event does not double-credit |
| Wallet | Balance and ledger reconcile; payout controls remain disabled |
| Financial routes | Assisted transfer and cash-out remain inaccessible |
| Emergency lock | Existing session is revoked and login remains blocked until authorized recovery |
| Recovery | Security administrator unholds; Agent Operations separately reinstates |
| Offline/poor network | Clear retry/error state; no duplicate submission |
| Reinstall/update | Preview app does not overwrite the production application |

Every failure must include the build ID, device/Android version, user ID, timestamp, route, request ID when available, screenshot, and expected versus actual result. Never put raw NIN, BVN, password, PIN, OTP, access token, or bank details in a defect report.

## Pilot release

After the native acceptance journey passes:

1. Select 5–10 named agents in one territory.
2. Provide policy, field-safety, complaint, privacy, and support training.
3. Assign one Operations owner and one Incident owner per pilot day.
4. Reconcile leads, commissions, wallet ledger, tasks, and security events daily.
5. Keep financial services and payouts disabled.
6. Pause the pilot for any unexplained ledger difference, identity/privacy incident, unauthorized financial action, or high-severity account compromise.

## Dependency-security decision

Non-breaking audit remediation reduced the dependency report from 27 to 20 advisories. The remaining 9 high and 11 moderate findings are inherited primarily through Expo SDK 54 build tooling and require a breaking SDK upgrade according to npm. Do not use `npm audit fix --force`.

Expo recommends upgrading SDK versions incrementally. Plan and validate `54 → 55 → 56 → 57` before a public app-store release. A controlled internal pilot may proceed only after the engineering/security owner records acceptance of the remaining build-tool exposure and the EAS build is produced from a trusted source tree.

## Rollback

1. Disable `AGENT_SALES_DISTRIBUTION_ENABLED` if agent activity must stop globally.
2. Revoke affected sessions and hold affected accounts.
3. Remove the internal APK link from the tester group and instruct testers to uninstall the preview package.
4. Preserve logs and audit events; do not delete or rewrite ledger data.
5. Restore only after the incident owner approves the corrected build and staging reconciliation is exact.

This native app is not the agent web portal. Web rendering is useful for limited layout checks, but Expo SecureStore is native-only in this project; do not add a local-storage token fallback. A future `agent.nillar.com` portal must use a dedicated secure browser-session design.
