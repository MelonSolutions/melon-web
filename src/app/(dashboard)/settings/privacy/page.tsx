import { redirect } from 'next/navigation';

// Privacy & Security lives in Settings; this path is kept so old links keep working
export default function PrivacySettingsRedirect() {
  redirect('/settings?tab=privacy');
}
