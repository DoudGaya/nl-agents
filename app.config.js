const productionPackage = 'com.nillar.agent';
const previewPackage = 'com.nillar.agent.preview';
const productionApiHost = 'api.nillar.com';

function readVariant() {
  const variant = process.env.APP_VARIANT || 'development';
  if (!['development', 'preview', 'production'].includes(variant)) {
    throw new Error(`Unsupported APP_VARIANT: ${variant}`);
  }
  return variant;
}

function isPrivateOrLocalHost(hostname) {
  const host = hostname.toLowerCase();
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local')) return true;
  if (host.startsWith('10.') || host.startsWith('192.168.')) return true;
  const match = host.match(/^172\.(\d+)\./);
  return Boolean(match && Number(match[1]) >= 16 && Number(match[1]) <= 31);
}

function requireHostedUrl(variableName, value, variant) {
  if (!value) {
    throw new Error(`${variableName} must be configured in the EAS ${variant === 'preview' ? 'preview' : 'production'} environment.`);
  }

  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${variableName} must be a valid absolute URL.`);
  }

  if (parsed.protocol !== 'https:') {
    throw new Error(`${variableName} must use HTTPS for ${variant} builds.`);
  }
  if (isPrivateOrLocalHost(parsed.hostname)) {
    throw new Error(`${variableName} cannot use a private or local host for ${variant} builds.`);
  }
  return parsed;
}

module.exports = ({ config }) => {
  const variant = readVariant();
  const isProduction = variant === 'production';
  const isPreview = variant === 'preview';
  const expectedEnvironment = isProduction ? 'production' : isPreview ? 'staging' : 'development';
  const configuredEnvironment = process.env.EXPO_PUBLIC_APP_ENV || 'development';

  if (variant !== 'development') {
    if (configuredEnvironment !== expectedEnvironment) {
      throw new Error(`APP_VARIANT=${variant} requires EXPO_PUBLIC_APP_ENV=${expectedEnvironment}.`);
    }
    const apiUrl = requireHostedUrl('EXPO_PUBLIC_API_URL', process.env.EXPO_PUBLIC_API_URL, variant);
    requireHostedUrl('EXPO_PUBLIC_APP_URL', process.env.EXPO_PUBLIC_APP_URL, variant);
    if (isPreview && apiUrl.hostname.toLowerCase() === productionApiHost) {
      throw new Error('Preview builds cannot target the production Nillar API.');
    }
  }

  return {
    ...config,
    name: isProduction ? 'Nillar Agent' : 'Nillar Agent Preview',
    scheme: isProduction ? 'nillar-agent' : 'nillar-agent-preview',
    ios: {
      ...config.ios,
      bundleIdentifier: isProduction ? productionPackage : previewPackage,
    },
    android: {
      ...config.android,
      package: isProduction ? productionPackage : previewPackage,
    },
    extra: {
      ...config.extra,
      appVariant: variant,
      appEnvironment: configuredEnvironment,
    },
  };
};
