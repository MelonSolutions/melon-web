'use client';

import Link from 'next/link';
import { Bell, ChevronRight, Mail, MessageSquare } from 'lucide-react';
import { useAuthContext } from '@/context/AuthContext';
import { useIssueCounts } from '@/hooks/useJobIssues';

/**
 * Describes the notifications Melon really sends. There are no on/off
 * switches here on purpose: melon-core sends no optional activity emails
 * (no digests, report or metric alerts), so a switch would change nothing.
 */
const ACCOUNT_EMAILS = [
  { title: 'Sign-in and security', detail: 'Password reset links and email address verification.' },
  { title: 'Your team', detail: 'Invitations to join your organization, and requests from people asking to join it.' },
  { title: 'Shared reports', detail: 'When a colleague shares a report with you.' },
  { title: 'API keys', detail: 'Key details when your organization is issued API access.' },
];

export function NotificationsPanel() {
  const { user, isTrial } = useAuthContext();
  const { open, unreadClosed } = useIssueCounts({ skip: isTrial });

  return (
    <div className="space-y-8">
      {!isTrial && (
        <section>
          <h3 className="text-base font-semibold text-gray-900">In the dashboard</h3>
          <p className="mt-1 text-sm text-gray-500">
            When a field agent can&apos;t complete a verification, their report comes to you in Messages.
          </p>
          <Link
            href={open === 0 && unreadClosed > 0 ? '/messages?status=all' : '/messages'}
            className="mt-4 flex items-center gap-3 rounded-lg border border-gray-200 p-4 hover:bg-gray-50 transition-colors"
          >
            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600">
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-gray-900">Agent issues</span>
              <span className="block text-sm text-gray-500">
                {open > 0
                  ? `${open} waiting on you`
                  : unreadClosed > 0
                    ? `Nothing waiting on you · ${unreadClosed} unread update${unreadClosed === 1 ? '' : 's'} on closed issues`
                    : 'Nothing waiting on you right now'}
              </span>
            </span>
            {(open > 0 || unreadClosed > 0) && (
              <span
                className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold flex items-center justify-center ${
                  open > 0 ? 'bg-red-500 text-white' : 'bg-gray-200 text-gray-700'
                }`}
              >
                {(open > 0 ? open : unreadClosed) > 99 ? '99+' : open > 0 ? open : unreadClosed}
              </span>
            )}
            <ChevronRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
          </Link>
          <p className="mt-3 flex items-start gap-2 text-sm text-gray-500">
            <Bell className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
            <span>
              The bell at the top of every page shows a <strong className="font-medium text-gray-700">red dot</strong> when
              an issue is waiting on you, and a <strong className="font-medium text-gray-700">grey dot</strong> when the
              only news is on issues that are already fixed or closed.
            </span>
          </p>
        </section>
      )}

      <section>
        <h3 className="text-base font-semibold text-gray-900">By email</h3>
        <p className="mt-1 text-sm text-gray-500">
          Melon emails{' '}
          <span className="font-medium text-gray-900 break-all">{user?.email ?? 'your account address'}</span>{' '}
          only about your account:
        </p>
        <ul className="mt-4 divide-y divide-gray-200 rounded-lg border border-gray-200">
          {ACCOUNT_EMAILS.map((item) => (
            <li key={item.title} className="flex items-start gap-3 p-4">
              <Mail className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-gray-900">{item.title}</p>
                <p className="text-sm text-gray-500">{item.detail}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-gray-500">
          These are needed to use your account, so they can&apos;t be turned off. Melon doesn&apos;t send
          newsletters or activity digests.
        </p>
      </section>
    </div>
  );
}
