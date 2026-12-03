export type AppEnvironment = 'development' | 'staging' | 'production';

const configuredEnvironment = process.env.EXPO_PUBLIC_APP_ENV ?? 'development';
const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL || process.env.EXPO_PUBLIC_API_BASE_URL;
const configuredWebAppUrl = process.env.EXPO_PUBLIC_APP_URL || process.env.EXPO_PUBLIC_WEB_URL;

function isAppEnvironment(value: string): value is AppEnvironment {
  return value === 'development' || value === 'staging' || value === 'production';
}

function isPrivateOrLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local')) return true;
  if (host.startsWith('10.') || host.startsWith('192.168.')) return true;
  const match = host.match(/^172\.(\d+)\./);
  return Boolean(match && Number(match[1]) >= 16 && Number(match[1]) <= 31);
}

function parsePublicUrl(name: string, value: string | undefined, fallback?: string): URL {
  const candidate = value?.trim() || fallback;
  if (!candidate) {
    throw new Error(`[configuration] ${name} is required for ${configuredEnvironment}.`);
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(`[configuration] ${name} must be a valid absolute URL.`);
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error(`[configuration] ${name} must use HTTP or HTTPS.`);
  }
  if (configuredEnvironment !== 'development') {
    if (parsed.protocol !== 'https:') {
      throw new Error(`[configuration] ${name} must use HTTPS outside development.`);
    }
    if (isPrivateOrLocalHost(parsed.hostname)) {
      throw new Error(`[configuration] ${name} cannot use a private or local host outside development.`);
    }
  }

  return parsed;
}

if (!isAppEnvironment(configuredEnvironment)) {
  throw new Error(`[configuration] Unsupported EXPO_PUBLIC_APP_ENV: ${configuredEnvironment}`);
}

const apiUrl = parsePublicUrl(
  'EXPO_PUBLIC_API_URL',
  configuredApiUrl,
  configuredEnvironment === 'development' ? 'http://192.168.100.11:5000' : undefined,
);
const webAppUrl = parsePublicUrl(
  'EXPO_PUBLIC_APP_URL',
  configuredWebAppUrl,
  configuredEnvironment === 'development' ? 'http://localhost:3000' : undefined,
);

if (configuredEnvironment === 'staging' && apiUrl.hostname.toLowerCase() === 'api.nillar.com') {
  throw new Error('[configuration] A staging build cannot target the production Nillar API.');
}

export const environment = Object.freeze({
  appEnvironment: configuredEnvironment,
  apiBaseUrl: apiUrl.toString().replace(/\/$/, ''),
  webAppBaseUrl: webAppUrl.toString().replace(/\/$/, ''),
  isProduction: configuredEnvironment === 'production',
});
