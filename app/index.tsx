import { Redirect } from 'expo-router';

/** The app opens on Explore. The website has a landing page: index.web.tsx. */
export default function Index() {
  return <Redirect href="/explore" />;
}
