import { redirect } from 'next/navigation';

// Billing isn't self-serve yet (partners pay a monthly fee arranged with Melon);
// usage history is the closest real thing, so old links land there.
export default function BillingPage() {
  redirect('/usage');
}
