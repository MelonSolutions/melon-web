'use client';

import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowLeft,
  FilePlus,
  Activity,
  MessageSquare,
  ClipboardCheck,
  Plug,
  FileText,
  Share2,
  Download,
  Zap,
} from 'lucide-react';
import { SUPPORT_EMAIL } from '@/lib/contact';
import { useAuthContext } from '@/context/AuthContext';

interface Step {
  title: string;
  body: React.ReactNode;
  icon: LucideIcon;
  actions: { label: string; href: string }[];
}

// Organization accounts: the address verification journey, in the order a client meets it
const VERIFICATION_STEPS: Step[] = [
  {
    title: 'Create a verification request',
    icon: FilePlus,
    body: (
      <>
        Enter the customer&rsquo;s name, phone number and customer type, then the address to verify (up to 5
        addresses, e.g. Home and Work). Add instructions for the agent if they help, such as &ldquo;call before
        coming&rdquo;. To create many at once, upload a CSV file.
      </>
    ),
    actions: [
      { label: 'Create Request', href: '/kyc/create' },
      { label: 'Bulk Upload', href: '/kyc/bulk-upload' },
    ],
  },
  {
    title: 'Follow it while agents work',
    icon: Activity,
    body: (
      <>
        Each address moves from <strong>Pending</strong> to <strong>Assigned</strong> (an agent claimed it),{' '}
        <strong>In Review</strong> (the visit started) and <strong>Submitted</strong> (the report is ready for you).
        An address nobody claims within 7 days expires.
      </>
    ),
    actions: [{ label: 'Open KYC', href: '/kyc' }],
  },
  {
    title: 'Answer agents who report a problem',
    icon: MessageSquare,
    body: (
      <>
        If an agent can&rsquo;t complete a visit (e.g. the customer is unreachable), the issue appears in Messages
        and a red dot shows on the bell. Fix the request if needed, reply, then mark the issue as fixed. Issues left
        unresolved for 5 days close and the address expires.
      </>
    ),
    actions: [{ label: 'Open Messages', href: '/messages' }],
  },
  {
    title: 'Review and decide each address',
    icon: ClipboardCheck,
    body: (
      <>
        Open the request to see the agent&rsquo;s photos, notes and location, then decide:{' '}
        <strong>Approve</strong> when everything checks out, <strong>Not Approved</strong> when the agent did the
        visit but the customer doesn&rsquo;t meet your criteria (the agent is still paid), or{' '}
        <strong>Reject</strong> only when the agent&rsquo;s work was wrong (the agent isn&rsquo;t paid).
      </>
    ),
    actions: [{ label: 'Open KYC', href: '/kyc' }],
  },
  {
    title: 'Connect your own systems (optional)',
    icon: Plug,
    body: (
      <>
        Create API keys to send requests from your systems, and add a webhook so Melon tells you when a verification
        changes.
      </>
    ),
    actions: [
      { label: 'Integrations', href: '/settings?tab=integrations' },
      { label: 'API documentation', href: '/help/api-docs' },
    ],
  },
];

// Trial and Pay-Per-Use accounts only have surveys
const SURVEY_STEPS: Step[] = [
  {
    title: 'Build a survey',
    icon: FileText,
    body: <>Add your questions: choices, text, numbers, dates, GPS location, photos and more.</>,
    actions: [{ label: 'Create Survey', href: '/reports/create' }],
  },
  {
    title: 'Publish and share it',
    icon: Share2,
    body: <>Publish the survey, then copy its link or send it by email to the people who should answer.</>,
    actions: [{ label: 'Open Surveys', href: '/reports' }],
  },
  {
    title: 'Collect and export responses',
    icon: Download,
    body: <>Responses appear as they arrive. Open a survey to read them, or export them all as a CSV file.</>,
    actions: [{ label: 'Open Surveys', href: '/reports' }],
  },
  {
    title: 'Upgrade when you need more',
    icon: Zap,
    body: (
      <>
        Trials include a limited number of responses. Upgrade to Pay-Per-Use for unlimited responses, or contact us
        about a full organization account with address verification.
      </>
    ),
    actions: [{ label: 'Upgrade', href: '/upgrade' }],
  },
];

export default function GettingStartedPage() {
  const { isTrial } = useAuthContext();
  const steps = isTrial ? SURVEY_STEPS : VERIFICATION_STEPS;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <Link
          href="/help"
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Help Center
        </Link>

        <div className="bg-surface border border-gray-200 rounded-lg p-5 sm:p-8">
          <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900 mb-4">Getting started</h1>
          <p className="text-lg text-gray-600">
            {isTrial
              ? 'Build a survey, share it, and collect responses.'
              : 'Send a customer’s address for verification by Melon’s field agents, follow the visit, and decide on the result.'}
          </p>
        </div>
      </div>

      <ol className="space-y-6">
        {steps.map((step, index) => (
          <li key={step.title} className="bg-surface rounded-lg border border-gray-200 p-6">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-lg bg-gray-100 flex-shrink-0">
                <step.icon className="w-6 h-6 text-gray-600" aria-hidden="true" />
              </div>

              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-medium text-gray-900 mb-2">
                  Step {index + 1}: {step.title}
                </h2>
                <p className="text-gray-600 mb-4">{step.body}</p>

                <div className="flex flex-wrap items-center gap-3">
                  {step.actions.map((action, actionIndex) => (
                    <Link
                      key={action.href + action.label}
                      href={action.href}
                      className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                        actionIndex === 0
                          ? 'bg-primary text-white hover:bg-primary-hover'
                          : 'text-primary hover:text-primary-hover'
                      }`}
                    >
                      {action.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="bg-gray-50 rounded-lg p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-2">Need help getting started?</h2>
        <p className="text-gray-600 mb-4">Email the Melon team and we&rsquo;ll help you get set up.</p>
        <a
          href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Help getting started')}`}
          className="inline-flex px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover transition-colors"
        >
          Email support
        </a>
      </div>
    </div>
  );
}
