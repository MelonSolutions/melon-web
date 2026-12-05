'use client';

import { useState } from 'react';
import { CheckCircle, Download, KeyRound, LogOut, Trash2 } from 'lucide-react';
import { useAuthContext } from '@/context/AuthContext';
import { apiClient } from '@/lib/api/auth';
import { SUPPORT_EMAIL } from '@/lib/contact';

const ROLE_LABELS: Record<string, string> = {
  OWNER: 'Owner',
  ADMIN: 'Admin',
  MEMBER: 'Member',
};

const mailto = (subject: string, body: string) =>
  `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

/**
 * Only actions melon-core supports today: password reset by email, sign-out,
 * and data requests handled by the Melon team. No 2FA or session list exists
 * for organization accounts, so none is shown.
 */
export function SecurityPanel() {
  const { user, organization, logout, getFullName } = useAuthContext();
  const [resetState, setResetState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [resetError, setResetError] = useState('');

  const email = user?.email ?? '';
  const orgName = organization?.name ?? user?.organizationName ?? '';
  const requestSignature = `\n\nName: ${getFullName()}\nEmail: ${email}\nOrganization: ${orgName}`;

  const sendResetLink = async () => {
    if (!email) return;
    setResetState('sending');
    setResetError('');
    try {
      await apiClient.requestPasswordReset(email);
      setResetState('sent');
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Could not send the link. Please try again.');
      setResetState('error');
    }
  };

  const rowClass = 'flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between';
  const buttonClass =
    'inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-gray-300 bg-surface px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50 sm:flex-shrink-0';

  return (
    <div className="space-y-8">
      <section>
        <h3 className="text-base font-semibold text-gray-900">Your account</h3>
        <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 rounded-lg border border-gray-200 p-4 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-xs font-medium uppercase tracking-wider text-gray-500">Email</dt>
            <dd className="mt-1 text-sm text-gray-900 break-all">{email || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-gray-500">Role</dt>
            <dd className="mt-1 text-sm text-gray-900">{(user?.role && ROLE_LABELS[user.role]) || '—'}</dd>
          </div>
          <div className="min-w-0 sm:col-span-2">
            <dt className="text-xs font-medium uppercase tracking-wider text-gray-500">Organization</dt>
            <dd className="mt-1 text-sm text-gray-900">{orgName || '—'}</dd>
          </div>
        </dl>
      </section>

      <section>
        <h3 className="text-base font-semibold text-gray-900">Security</h3>
        <div className="mt-4 divide-y divide-gray-200 rounded-lg border border-gray-200">
          <div className={rowClass}>
            <div className="flex items-start gap-3 min-w-0">
              <KeyRound className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900">Password</p>
                {resetState === 'sent' ? (
                  <p className="text-sm text-green-700 flex items-start gap-1.5">
                    <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
                    <span>
                      Link sent to <span className="break-all">{email}</span>. It works for 1 hour.
                    </span>
                  </p>
                ) : (
                  <p className="text-sm text-gray-500">
                    We&apos;ll email you a secure link to set a new password.
                  </p>
                )}
                {resetState === 'error' && <p className="mt-1 text-sm text-red-600">{resetError}</p>}
              </div>
            </div>
            <button
              type="button"
              onClick={sendResetLink}
              disabled={resetState === 'sending' || !email}
              className={buttonClass}
            >
              {resetState === 'sending' ? 'Sending…' : resetState === 'sent' ? 'Send again' : 'Change password'}
            </button>
          </div>

          <div className={rowClass}>
            <div className="flex items-start gap-3">
              <LogOut className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-gray-900">Sign out</p>
                <p className="text-sm text-gray-500">
                  End your session on this device. Do this on shared or public computers.
                </p>
              </div>
            </div>
            <button type="button" onClick={logout} className={buttonClass}>
              Sign out
            </button>
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-base font-semibold text-gray-900">Your data</h3>
        <p className="mt-1 text-sm text-gray-500">
          Data requests are handled by the Melon team so they can be checked with your organization first.
          We reply from {SUPPORT_EMAIL}.
        </p>
        <div className="mt-4 divide-y divide-gray-200 rounded-lg border border-gray-200">
          <div className={rowClass}>
            <div className="flex items-start gap-3">
              <Download className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-gray-900">Get a copy of your data</p>
                <p className="text-sm text-gray-500">Request an export of the personal data held on your account.</p>
              </div>
            </div>
            <a
              href={mailto('Data export request', `Please send me a copy of the personal data held on my Melon account.${requestSignature}`)}
              className={buttonClass}
            >
              Request export
            </a>
          </div>

          <div className={rowClass}>
            <div className="flex items-start gap-3">
              <Trash2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-gray-900">Delete your account</p>
                <p className="text-sm text-gray-500">
                  Ask the Melon team to close your personal account. We&apos;ll confirm with you before anything is removed.
                </p>
              </div>
            </div>
            <a
              href={mailto('Account deletion request', `Please delete my Melon account.${requestSignature}`)}
              className={`${buttonClass} text-red-600 border-red-200 hover:bg-red-50`}
            >
              Request deletion
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
