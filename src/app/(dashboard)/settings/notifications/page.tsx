import { redirect } from 'next/navigation';

// Notifications live in Settings; this path is kept so old links keep working
export default function NotificationSettingsRedirect() {
  redirect('/settings?tab=notifications');
}
