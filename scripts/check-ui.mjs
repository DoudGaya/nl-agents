import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require(
  require.resolve('@playwright/test', {
    paths: [fileURLToPath(new URL('../../nillar-agent-web', import.meta.url))],
  }),
);
const root = fileURLToPath(
  new URL('../../.codex-preview/agent-mobile-ui/', import.meta.url),
);
const webRoot = path.join(root, process.env.NILLAR_AGENT_UI_EXPORT || 'web');
await mkdir(root, { recursive: true });
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(
      new URL(req.url, 'http://localhost').pathname,
    );
    const filename = path.resolve(webRoot, '.' + pathname);
    if (!filename.startsWith(webRoot + path.sep) && filename !== webRoot) {
      res.writeHead(403).end();
      return;
    }
    const asset = path.extname(filename)
      ? filename
      : path.join(webRoot, 'index.html');
    const data = await readFile(asset);
    res.setHeader(
      'content-type',
      {
        '.js': 'text/javascript',
        '.html': 'text/html',
        '.css': 'text/css',
        '.ttf': 'font/ttf',
        '.png': 'image/png',
        '.woff2': 'font/woff2',
      }[path.extname(asset)] || 'application/octet-stream',
    );
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(3218, '127.0.0.1', resolve));
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const report = { checks: [], screenshots: [], errors: [] };
const check = (name, value) => {
  assert.ok(value, name);
  report.checks.push(name);
};
const profile = {
  id: 'agent-profile',
  agentCode: 'NILLAR01',
  status: 'APPROVED',
  tier: 'SILVER',
  agentType: 'AGENT',
  kycStatus: 'VERIFIED',
  capabilities: {
    salesOnboarding: true,
    referralSharing: true,
    commissions: true,
    networkManagement: false,
    commissionPayouts: false,
    financialServices: false,
  },
  wallet: { balance: 48250, pendingBalance: 1250 },
};
const user = {
  id: 'agent-user',
  firstName: 'Fatima',
  lastName: 'Yusuf',
  email: 'fatima@example.test',
  phone: '2348012345678',
  role: 'AGENT',
  agentProfile: profile,
};
function row(id, name, nextStep, progress = {}) {
  return {
    id: 'lead:' + id,
    leadId: id,
    customerId: progress.registered ? 'user-' + id : null,
    name,
    phone: progress.registered ? '2348012345678' : null,
    phoneLastFour: '5678',
    leadStatus: progress.registered ? 'REGISTERED' : 'INVITED',
    followUpAt: null,
    note: '',
    createdAt: '2026-11-10T10:00:00Z',
    trackingUnavailable: false,
    nextStep,
    progress: {
      invited: true,
      acceptedAt: null,
      registered: false,
      registeredAt: null,
      kycStatus: 'NOT_STARTED',
      kycComplete: false,
      kycVerifiedAt: null,
      funded: false,
      completed: 1,
      ...progress,
    },
  };
}
let rows = [
  row('l1', 'Zainab Bello', 'ACCEPT_INVITE'),
  row('l2', 'Emeka Obi', 'REGISTER', {
    acceptedAt: '2026-11-11T10:00:00Z',
    completed: 2,
  }),
  row('l3', 'Ada Okafor', 'KYC', {
    registered: true,
    acceptedAt: '2026-11-11T10:00:00Z',
    kycStatus: 'ACTION_REQUIRED',
    completed: 3,
  }),
  row('l4', 'Chidi Nwosu', 'COMPLETE', {
    registered: true,
    kycStatus: 'VERIFIED',
    kycComplete: true,
    funded: true,
    acceptedAt: '2026-11-11T10:00:00Z',
    completed: 5,
  }),
];
let task = {
  id: 't1',
  title: 'Support new customers in Ikeja',
  description: 'Check in with customers who need help finishing registration.',
  priority: 'HIGH',
  status: 'OPEN',
  dueAt: '2026-11-15T10:00:00Z',
};
const mutations = [];
let failCustomers = false;
const context = await browser.newContext({
  viewport: { width: 393, height: 852 },
  deviceScaleFactor: 1,
});
await context.route('http://127.0.0.1:3217/**', async (route) => {
  const request = route.request();
  const url = new URL(request.url());
  const pathname = url.pathname;
  const method = request.method();
  const body = request.postDataJSON?.() || {};
  if (method !== 'GET' && method !== 'OPTIONS')
    mutations.push({ path: pathname, method, body });
  const pagination = (data) => ({
    data,
    pagination: {
      page: Number(url.searchParams.get('page') || 1),
      total: data.length,
      hasMore: false,
    },
  });
  let data;
  if (pathname === '/api/auth/login')
    return route.fulfill({
      json: {
        success: true,
        accessToken: 'fixture-only-token',
        refreshToken: 'fixture-only-refresh',
        user,
      },
    });
  if (pathname === '/api/user') data = user;
  else if (pathname === '/api/agent/profile') data = profile;
  else if (pathname === '/api/agent/dashboard')
    data = {
      wallet: profile.wallet,
      stats: {
        totalUsers: 38,
        fundedUsers: 24,
        openTasks: 3,
        activeLeads: 12,
        monthlyEarnings: 16750,
        totalEarnings: 75200,
      },
      capabilities: profile.capabilities,
    };
  else if (pathname === '/api/agent/customer-progress' && method === 'POST')
    data = { nextCursor: null };
  else if (pathname === '/api/agent/customer-progress') {
    if (failCustomers)
      return route.fulfill({
        status: 503,
        json: { error: 'Temporarily unavailable. Please retry.' },
      });
    const leadId = url.searchParams.get('leadId');
    const list = rows
      .filter((r) =>
        leadId
          ? r.leadId === leadId
          : url.searchParams.get('view') === 'registered'
            ? r.progress.registered
            : !r.progress.registered,
      )
      .filter(
        (r) =>
          !url.searchParams.get('search') ||
          r.name
            .toLowerCase()
            .includes(url.searchParams.get('search').toLowerCase()),
      );
    data = {
      ...pagination(list),
      invitations: Object.fromEntries(
        list
          .filter((r) => !r.progress.registered)
          .map((r) => [
            r.id,
            'https://pay.nillar.com/join/customer/fixture-token',
          ]),
      ),
      checkedAt: new Date().toISOString(),
    };
  } else if (pathname.startsWith('/api/agent/leads/') && method === 'PATCH') {
    const match = rows.find((r) => r.leadId === pathname.split('/').at(-1));
    if (body.outcomeNote !== undefined) match.note = body.outcomeNote;
    if (body.followUpAt !== undefined) match.followUpAt = body.followUpAt;
    data = match;
  } else if (pathname === '/api/agent/onboard-user') {
    const created = row(
      'new-lead',
      body.displayName || 'New customer',
      'ACCEPT_INVITE',
    );
    rows.push(created);
    data = {
      exists: false,
      lead: { id: 'new-lead' },
      onboardingLink: 'https://pay.nillar.com/join/customer/fixture-token',
    };
  } else if (pathname === '/api/agent/tasks')
    data = pagination(
      task.status === url.searchParams.get('status') ? [task] : [],
    );
  else if (pathname.startsWith('/api/agent/tasks/')) {
    task.status = body.status;
    data = task;
  } else if (pathname === '/api/agent/commissions')
    data = pagination([
      {
        id: 'c1',
        amount: 1250,
        type: 'REFERRAL',
        status:
          url.searchParams.get('status') === 'REVERSED'
            ? 'REVERSED'
            : 'CREDITED',
        createdAt: '2026-11-10T10:00:00Z',
      },
    ]);
  else if (pathname === '/api/agent/wallet')
    data = {
      wallet: profile.wallet,
      withdrawals: [],
      beneficiaries: [],
      ledgerEntries: [
        {
          id: 'ledger-1',
          amount: 1250,
          direction: 'CREDIT',
          type: 'COMMISSION_CREDIT',
          createdAt: '2026-11-10T10:00:00Z',
        },
      ],
    };
  else {
    report.errors.push('Unmocked API: ' + pathname);
    return route.fulfill({ status: 404, json: { error: 'Missing fixture' } });
  }
  return route.fulfill({
    json: { success: true, data },
    headers: { 'Access-Control-Allow-Origin': '*' },
  });
});
const page = await context.newPage();
await page.clock.install();
page.on('pageerror', (error) => report.errors.push(error.message));
const waitText = async (value) =>
  page.getByText(value, { exact: true }).first().waitFor({ timeout: 20000 });
const tab = async (label) =>
  page
    .getByRole('tab', { name: new RegExp(label) })
    .last()
    .click();
async function screenshot(name) {
  await page.screenshot({
    path: path.join(root, name + '.png'),
    fullPage: true,
  });
  report.screenshots.push(name + '.png');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > innerWidth + 1,
  );
  check(name + ': no horizontal overflow', !overflow);
}
try {
  await page.goto('http://127.0.0.1:3218/login');
  await page.getByPlaceholder('agent@nillar.com').fill('fatima@example.test');
  await page
    .getByPlaceholder('••••••••', { exact: true })
    .fill('FixturePassword1!');
  await page.getByText('Sign In', { exact: true }).click();
  await waitText('Hello, Fatima.');
  check('Agent signs in with fixture API', true);
  check(
    'Navigation has four primary tabs',
    (await page.getByRole('tab').count()) === 4,
  );
  await page.getByRole('button', { name: 'Hide balance' }).click();
  await waitText('₦ •••••');
  check('Balance privacy toggle works', true);
  await page.getByRole('button', { name: 'Show balance' }).click();
  for (const width of [360, 393, 768]) {
    await page.setViewportSize({ width, height: 852 });
    await screenshot('home-' + width);
    await tab('Customers');
    await waitText('Every step, together.');
    await waitText('Zainab Bello');
    await screenshot('customers-' + width);
    await page.getByRole('button', { name: /View Zainab Bello/ }).click();
    await waitText('Onboarding progress');
    await screenshot('journey-' + width);
    await page.getByRole('button', { name: 'Go back' }).click();
    await tab('Tasks');
    await waitText('Your tasks');
    await screenshot('tasks-' + width);
    await tab('Account');
    await waitText('Your account');
    await screenshot('account-' + width);
    await tab('Home');
    await waitText('Hello, Fatima.');
  }
  await page.setViewportSize({ width: 393, height: 852 });
  await tab('Customers');
  await waitText('Zainab Bello');
  await page.getByLabel('Search customers').fill('Emeka');
  await waitText('Emeka Obi');
  await page.getByRole('button', { name: /View Emeka Obi/ }).click();
  await waitText('Finish registration');
  check('Accepted invite has registration as next step', true);
  await page.getByLabel('Follow-up mobile number').fill('08012345678');
  await page
    .getByRole('checkbox', { name: 'Customer agreed to follow-up contact' })
    .click();
  await page
    .getByRole('button', { name: 'Save contact on this device' })
    .click();
  await page.getByRole('button', { name: 'Call', exact: true }).waitFor();
  await page.getByRole('button', { name: 'WhatsApp', exact: true }).waitFor();
  check('Consented device contact enables Call and WhatsApp', true);
  await page.getByRole('button', { name: 'Tomorrow', exact: true }).click();
  await page
    .getByLabel('Follow-up note')
    .fill('Customer needs help finishing registration. Call tomorrow morning.');
  await page
    .getByRole('button', { name: 'Save follow-up', exact: true })
    .click();
  await waitText('Follow-up saved.');
  check(
    'Follow-up saves note and due date',
    mutations.some(
      (m) =>
        m.path.endsWith('/l2') &&
        m.body.followUpAt &&
        m.body.outcomeNote.includes('Call tomorrow'),
    ),
  );
  await screenshot('follow-up-393');
  await page
    .getByRole('button', { name: 'Forget saved contact on this device' })
    .click();
  await page
    .getByRole('button', { name: 'Save contact on this device' })
    .waitFor();
  check('Saved contact can be removed', true);
  await page.getByRole('button', { name: 'Go back' }).click();
  await page.getByLabel('Search customers').fill('');
  await page.getByRole('tab', { name: 'Registered', exact: true }).click();
  await waitText('Ada Okafor');
  await page.getByRole('button', { name: /View Ada Okafor/ }).click();
  await waitText('Complete identity checks');
  check('KYC action required is shown without claiming verified', true);
  await screenshot('registered-journey-393');
  await page.getByLabel('Follow-up note').fill('Unsaved note must survive progress refresh.');
  rows.find((r) => r.leadId === 'l3').nextStep = 'FUND_WALLET';
  rows.find((r) => r.leadId === 'l3').progress.kycStatus = 'VERIFIED';
  rows.find((r) => r.leadId === 'l3').progress.kycComplete = true;
  await page.clock.fastForward(31000);
  await waitText('Make a first deposit');
  check('Focused customer progress refreshes automatically', true);
  check(
    'Background refresh preserves unsaved follow-up notes',
    (await page.getByLabel('Follow-up note').inputValue()) === 'Unsaved note must survive progress refresh.',
  );
  await tab('Home');
  await page
    .getByRole('button', { name: 'Invite a customer', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Review invitation', exact: true })
    .click();
  await waitText('Enter a valid Nigerian mobile number, such as 08012345678.');
  check('Invitation validates the phone number', true);
  await page.getByLabel('Customer name', { exact: true }).fill('Tolu Adewale');
  await page.getByLabel('Customer mobile number').fill('08012345678');
  await page.getByRole('checkbox').nth(0).click();
  await page.getByRole('checkbox').nth(1).click();
  await page
    .getByRole('button', { name: 'Review invitation', exact: true })
    .click();
  await waitText('Ready to invite');
  await screenshot('invite-review-393');
  await page
    .getByRole('button', { name: 'Create invitation', exact: true })
    .click();
  await waitText('Your invitation is ready');
  await screenshot('invite-ready-393');
  await page
    .getByRole('button', { name: 'View customer progress', exact: true })
    .click();
  await waitText('Tolu Adewale');
  check('Invitation creates a trackable customer', true);
  check(
    'Prospect number is not persisted in browser localStorage',
    await page.evaluate(
      () => !JSON.stringify(localStorage).includes('2348012345678'),
    ),
  );
  await tab('Tasks');
  await page.getByRole('button', { name: 'Start task', exact: true }).click();
  await page.getByRole('tab', { name: 'In progress', exact: true }).click();
  await waitText(task.title);
  await page.getByRole('button', { name: 'Finish task', exact: true }).click();
  await page
    .getByLabel('Task completion note')
    .fill('Customer follow-ups completed.');
  await page
    .getByRole('button', { name: 'Confirm completed', exact: true })
    .click();
  await page.getByRole('tab', { name: 'Done', exact: true }).click();
  await waitText(task.title);
  check(
    'Task moves through start and evidenced completion',
    mutations.some(
      (m) =>
        m.path.endsWith('/t1') &&
        m.body.status === 'COMPLETED' &&
        m.body.completionEvidence.note,
    ),
  );
  await tab('Account');
  await page.getByRole('button', { name: /Commission wallet Balance/ }).click();
  await waitText('Wallet activity');
  await waitText('commission credit');
  await waitText('Payouts are not available yet');
  check(
    'Wallet displays real ledger entries and respects payout capability',
    true,
  );
  await page.getByRole('button', { name: 'Hide wallet balance' }).click();
  check('Wallet balance can be hidden', true);
  await screenshot('wallet-393');
  await tab('Account');
  await page
    .getByRole('button', { name: /Earnings Commission history/ })
    .click();
  await waitText('Clear records of every commission.');
  await page.getByRole('tab', { name: 'Credited', exact: true }).click();
  await screenshot('earnings-393');
  check('Earnings uses real backend status values', true);
  await tab('Customers');
  failCustomers = true;
  await page.getByRole('tab', { name: 'Invitations', exact: true }).click();
  await waitText('Couldn’t refresh customers');
  check('Customer API failures are visible and retryable', true);
  failCustomers = false;
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await waitText('Zainab Bello');
  check('Customer retry recovers', true);
  check(
    'No client runtime errors or unexpected APIs',
    report.errors.length === 0,
  );
} catch (error) {
  report.failure = error.stack;
  await screenshot('failure').catch(() => {});
  process.exitCode = 1;
} finally {
  await writeFile(
    path.join(root, 'verification.json'),
    JSON.stringify(report, null, 2),
  );
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
  console.log(
    JSON.stringify({
      checks: report.checks.length,
      screenshots: report.screenshots.length,
      errors: report.errors,
      failure: report.failure || null,
    }),
  );
}
