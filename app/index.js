import { Redirect } from 'expo-router';

export default function Index() {
  // Redirect to the Devices tab when app opens
  return <Redirect href="/devices/index" />;
}