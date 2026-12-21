// Native only — ./posthog.web.ts is the web counterpart and returns null.
//
// This is a file pair rather than a `Platform.OS` check at the call site because
// Metro bundles every `require()` it can see, whether or not the branch around it
// can run. Behind a runtime check, PostHog and its dependencies (~400 KB raw) were
// in the bundle of every web visitor, on a platform that never starts it.

export type PostHogInstance = {
  capture: (event: string, properties?: Record<string, unknown>) => void;
  identify: (id: string, properties?: Record<string, unknown>) => void;
  reset: () => void;
  screen: (name: string, properties?: Record<string, unknown>) => void;
};

/** Create the client. Throws if the build lacks the native module — callers catch. */
export function createPostHog(
  key: string,
  options: Record<string, unknown>,
): PostHogInstance | null {
  // Lazy by design: a static import would fail at module LOAD on a build
  // without the native module, rather than here where the caller's catch handles it.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PostHog } = require('posthog-react-native') as {
    PostHog: new (key: string, opts: Record<string, unknown>) => PostHogInstance;
  };
  return new PostHog(key, options);
}
