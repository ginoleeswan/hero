// Web counterpart of ./sentry.ts — same three functions, but the SDK is its own
// chunk, fetched only when a DSN is configured.
//
// Metro cannot drop an import because a runtime `if (!dsn)` never passes, so the
// static import in ./sentry.ts put the whole Sentry SDK (~865 KB raw) in the
// bundle every visitor downloads, configured or not. Native keeps the static
// import: there is no download to save there, and init() has to install its
// native crash handler before anything else runs.
//
// The SDK arrives after first paint, so calls are chained on its promise: an
// error raised while it is loading is reported once it is ready, not lost. (Every
// web error is also written to the self-hosted client_errors feed at once — see
// ./db/clientErrors.ts — so nothing depends on this chunk arriving.)
type SentrySdk = typeof import('@sentry/react-native');

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

let sdk: Promise<SentrySdk | null> | null = null;

/** Start crash reporting. No-op without a DSN, in tests, and while pre-rendering. */
export function initSentry(): void {
  if (sdk || !dsn || process.env.NODE_ENV === 'test' || typeof window === 'undefined') return;
  sdk = import('@sentry/react-native').then(
    (Sentry) => {
      Sentry.init({
        dsn,
        tracesSampleRate: 0,
        enableAutoPerformanceTracing: false,
        sendDefaultPii: false,
      });
      return Sentry;
    },
    // Blocked or offline: reporting stays off, the app is unaffected.
    () => null,
  );
}

/** Report an error to Sentry if configured. Safe to call unconditionally. */
export function captureException(error: unknown, context?: Record<string, unknown>): void {
  void sdk?.then((s) => s?.captureException(error, context ? { extra: context } : undefined));
}

/** Tag the current scope (e.g. the active route) for triage. */
export function setSentryTag(key: string, value: string): void {
  void sdk?.then((s) => s?.setTag(key, value));
}
