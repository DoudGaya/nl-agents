# Agent mobile experience

The daily workspace now has four tabs: **Home, Customers, Tasks, Account**. Home prioritises a single invitation action and the agent’s customer and task workload. Earnings, wallet, referrals, support and super-agent network tools sit behind focused links. Financial services and payouts continue to follow server capabilities.

The shared visual language uses charcoal, warm stone, white surfaces, restrained status colours, and the locally bundled Instrument Sans font with its OFL licence. Existing screens use the same typography. Forms, controls and navigation have readable labels and accessible touch targets.

## Customer onboarding

1. Enter a customer’s name and Nigerian mobile number, confirm invitation consent, and optionally confirm consent to follow-up contact.
2. Review the invitation before creating it. The agent can then share, copy or open WhatsApp with a draft message. Nothing is sent automatically.
3. Open the customer’s detail view to see recorded milestones, the next step, and follow-up notes and dates.

Five independent milestones are shown: invitation created, invitation accepted, account registered, identity verified, and first wallet funding. Completing one does not imply another is complete. Generic historical referral links have no acceptance event and are labelled accordingly. Account registration requires the backend’s verified account state; KYC uses the consumer identity assurance projection and honours expiry. Funding uses `hasFundedWallet`. Raw identity identifiers and customer balances are not returned to agents.

Customer details refresh when opened and every 30 seconds while focused. Unsaved notes survive those background refreshes. Lists support search, pagination, explicit retry, and a due follow-up filter. That filter is labelled as applying to loaded records; agents can load more to continue checking.

## Contact handling

Unregistered prospect phone numbers remain hashed in server lead records. If the customer consents, their agent can save the full number in the installed app’s SecureStore, scoped to that agent and lead, with a 30-day expiry. The detail screen includes a removal action. Web rendering uses memory only, including for its authentication storage; browser refresh requires signing in again. No token or prospect phone is persisted to browser localStorage.

Registered contact details are returned only for customers attributed to the authenticated agent. Call opens the dialler; WhatsApp opens a draft in the agent’s messaging app. Agents do not collect customer PINs, passwords, OTPs or identity documents through this flow. Notes are saved to the owned lead record and are visible to Agent Operations.

## Backend release scope

Deploy these backend changes together with the mobile release:

- `app/api/agent/customer-progress/route.ts`: approved-agent customer progress reads and bounded historical link reconciliation.
- `app/join/customer/[token]/route.ts`: private, branded invitation landing page. GET does not record acceptance. Explicit POST upserts one deterministic acceptance event and continues to the correct referral signup URL.
- `lib/agent/customer-progress.ts` and `customer-invites.ts`: safe milestone projection and signed, 14-day invitations.
- `app/api/agent/onboard-user/route.ts`: personal tracked links, with existing-customer details restricted to the owning referrer.
- `app/api/agent/leads/route.ts`: prevents customer information from other referrers being returned.
- `lib/services/ReferralService.ts`: links consented leads to customers when their referral registration is completed.

No new database schema or migration is required. Acceptance events use the existing ActivityLog table. Existing `AGENT_LEAD_HASH_KEY` must be configured server-side; `NEXT_PUBLIC_APP_URL` must point to the public Nillar Pay website serving the invitation route. Never put the signing key in an Expo public variable. Existing approval, account hold, fraud, sales-distribution, assisted-service and payout gates remain effective.

The mobile app and backend have **not been deployed** as part of this work. An Android export validates the JavaScript/Hermes bundle; it is not an installable APK or native device acceptance test. Release the backend routes and rebuild the app before a device pilot.

## Verification

- 41 isolated browser checks with fixture APIs, including invitations, validation, milestone display, contact saving/removal, notes and reminders, automatic progress refresh without losing drafts, task completion, earnings filters, wallet ledger/privacy, and error recovery.
- 21 screenshots, including layouts at 360, 393 and 768 pixels; reviewed for rendering and horizontal overflow.
- 19 backend tests covering agent policy, customer ownership, milestone accuracy, expired KYC, signed invitations, explicit acceptance and historical reconciliation.
- 6 standalone checks for phone validation, URL safety, follow-up text and due dates.
- Mobile TypeScript, web export and Android Hermes export pass. Changed backend routes are also checked separately.

Artifacts: `.codex-preview/agent-mobile-ui` from the workspace root. The full backend project type check currently reports unrelated errors in `app/api/og/product/route.tsx`; see `backend-typecheck.log`. Those product preview edits are outside this mobile change.

To rerun the mobile helper checks: `npm run check:progress`. To rerun the browser checks, export web with the fixture API URL `http://127.0.0.1:3217` and app URL `http://127.0.0.1:3218` to `../.codex-preview/agent-mobile-ui/web`, then run `npm run check:ui`. This harness uses the existing Playwright installation in the adjacent agent web project and Microsoft Edge, serves its own isolated preview on port 3218, and closes it after checking. All API requests use local fixture responses; it does not contact customers, validate identities or move money.
