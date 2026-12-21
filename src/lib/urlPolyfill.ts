// React Native's built-in URL is incomplete and Supabase needs a real one. Browsers
// (and Node, for the static export) have it natively, so ./urlPolyfill.web.ts is
// empty and keeps ~60 KB of URL parser out of the web bundle.
import 'react-native-url-polyfill/auto';
