import * as Sentry from '@sentry/react-native';

const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim() ?? '';

let initialized = false;

export function initMonitoring(): void {
  if (initialized) return;
  initialized = true;

  Sentry.init({
    dsn: SENTRY_DSN || undefined,
    enabled: Boolean(SENTRY_DSN),
    environment: __DEV__ ? 'development' : 'production',
    sendDefaultPii: false,
    tracesSampleRate: __DEV__ ? 1.0 : 0.2,
    profilesSampleRate: __DEV__ ? 1.0 : 0.1,
    enableLogs: true,
    enableAutoSessionTracking: true,
    attachStacktrace: true,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    integrations: [
      Sentry.reactNavigationIntegration(),
    ],
  });
}

export function setMonitoringUser(user: { id: string } | null): void {
  if (!SENTRY_DSN) return;
  Sentry.setUser(user ? { id: user.id } : null);
}

export function trackScreenView(screenName: string): void {
  if (!SENTRY_DSN || !screenName) return;
  Sentry.logger.info('screen_view', { screen: screenName });
  Sentry.addBreadcrumb({
    category: 'navigation',
    message: `Screen viewed: ${screenName}`,
    level: 'info',
    data: { screen: screenName },
  });
}

export function trackEvent(
  eventName: string,
  data?: Record<string, string | number | boolean>
): void {
  if (!SENTRY_DSN) return;
  Sentry.addBreadcrumb({
    category: 'user.action',
    message: eventName,
    level: 'info',
    data,
  });
}

export function trackApiRequest(
  endpoint: string,
  method: string,
  status: number,
  durationMs: number
): void {
  if (!SENTRY_DSN) return;
  Sentry.logger.info('api_result', { method, status, durationMs });
  Sentry.addBreadcrumb({
    category: 'http',
    type: 'http',
    message: `${method} ${endpoint}`,
    level: status >= 400 ? 'error' : 'info',
    data: {
      method,
      url: endpoint,
      status_code: status,
      duration_ms: durationMs,
    },
  });
}

export function captureApiError(
  endpoint: string,
  method: string,
  status: number,
  message: string,
  durationMs: number
): void {
  if (!SENTRY_DSN) return;
  Sentry.withScope((scope) => {
    scope.setTag('api.endpoint', endpoint);
    scope.setTag('api.method', method);
    scope.setTag('api.status', String(status));
    scope.setContext('api', {
      endpoint,
      method,
      status,
      durationMs,
    });
    Sentry.captureMessage(`API Error [${status}] ${method} ${endpoint}: ${message}`, 'error');
  });
}

export { Sentry };
