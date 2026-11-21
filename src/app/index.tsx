import { Redirect } from 'expo-router';
import { useAuth } from '@/lib/auth';

/** Entry point: sends everyone to the right place. */
export default function Index() {
  const { session, profile } = useAuth();
  if (!session) return <Redirect href="/welcome" />;
  if (!profile?.onboarding_completed) return <Redirect href="/onboarding" />;
  return <Redirect href="/home" />;
}
