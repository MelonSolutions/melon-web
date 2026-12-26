'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, ChevronDown, ChevronRight, Code2, Mail, Search } from 'lucide-react';
import { useAuthContext } from '@/context/AuthContext';
import { SUPPORT_EMAIL } from '@/lib/contact';
import { cn } from '@/lib/utils';

interface Faq {
  question: string;
  answer: React.ReactNode;
  /** Plain text used for search */
  keywords: string;
  /** Hidden from trial accounts, which only have Reports */
  orgOnly?: boolean;
}

const linkClass = 'font-medium text-primary hover:underline';

// Every answer points at a screen that exists in this app; keep it that way.
const FAQS: Faq[] = [
  {
    question: 'How do I create a verification (KYC) request?',
    keywords: 'kyc verification request create address customer bulk upload csv',
    orgOnly: true,
    answer: (
      <>
        Go to <Link href="/kyc" className={linkClass}>KYC</Link> and choose <strong>Create Request</strong>.
        To add many at once, use <strong>Bulk Upload</strong> on the same page and upload a CSV file.
      </>
    ),
  },
  {
    question: 'A field agent reported a problem with a request. What do I do?',
    keywords: 'agent issue problem message reply fixed field',
    orgOnly: true,
    answer: (
      <>
        Open <Link href="/messages" className={linkClass}>Messages</Link>. Fix the request, reply to the agent,
        then mark the issue as fixed. A red dot on the bell means an issue is waiting on you; a grey dot means
        there are updates on issues that are already fixed or closed, with nothing left to do.
      </>
    ),
  },
  {
    question: 'How do I create and share a survey?',
    keywords: 'survey report form create publish share link',
    answer: (
      <>
        In <Link href="/reports" className={linkClass}>Reports (Surveys)</Link>, choose <strong>New Report</strong> and
        build your form. Once it&apos;s published, open the report&apos;s <strong>Settings</strong> and go to
        <strong> Sharing</strong> to get the link or email it.
      </>
    ),
  },
  {
    question: 'Where do I see survey responses?',
    keywords: 'responses answers results survey report export',
    answer: (
      <>
        Open the survey from <Link href="/reports" className={linkClass}>Reports (Surveys)</Link> and go to its
        <strong> Responses</strong> tab.
      </>
    ),
  },
  {
    question: 'How do I get API access?',
    keywords: 'api key integration webhook developer',
    orgOnly: true,
    answer: (
      <>
        Go to <Link href="/settings?tab=integrations" className={linkClass}>Settings → Integrations</Link>. The{' '}
        <Link href="/help/api-docs" className={linkClass}>API documentation</Link> explains how to use it.
      </>
    ),
  },
  {
    question: 'How do I add people to my team?',
    keywords: 'team invite user member colleague add',
    orgOnly: true,
    answer: (
      <>
        Invitations are sent by the Melon team. Email{' '}
        <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Add a team member')}`} className={linkClass}>
          {SUPPORT_EMAIL}
        </a>{' '}
        with each person&apos;s name and email, and they&apos;ll get an invitation to join your organization.
      </>
    ),
  },
  {
    question: 'How do I change or reset my password?',
    keywords: 'password reset change forgot security sign in login',
    answer: (
      <>
        Signed in: go to <Link href="/settings?tab=privacy" className={linkClass}>Settings → Privacy &amp; Security</Link>{' '}
        and choose <strong>Change password</strong>. Signed out: choose <strong>Forgot password?</strong> on the sign-in
        page. Either way we email you a link that works for 1 hour.
      </>
    ),
  },
  {
    question: 'Can I use dark mode?',
    keywords: 'dark mode theme light appearance display',
    answer: (
      <>
        Yes. Open your account menu (your initials, top right) and pick a theme, or go to{' '}
        <Link href="/settings?tab=appearance" className={linkClass}>Settings → Appearance</Link>.
      </>
    ),
  },
];

export default function HelpCenterPage() {
  const { isTrial } = useAuthContext();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const faqs = useMemo(() => {
    const visible = FAQS.filter((faq) => !(isTrial && faq.orgOnly));
    const q = query.trim().toLowerCase();
    if (!q) return visible;
    return visible.filter((faq) => `${faq.question} ${faq.keywords}`.toLowerCase().includes(q));
  }, [isTrial, query]);

  const guides = [
    {
      title: 'Getting started',
      description: isTrial
        ? 'Build a survey, share it and collect responses.'
        : 'Create a verification request, follow the visit and decide on the result.',
      href: '/help/getting-started',
      icon: BookOpen,
    },
    ...(isTrial
      ? []
      : [
          {
            title: 'API documentation',
            description: 'Connect your systems to Melon.',
            href: '/help/api-docs',
            icon: Code2,
          },
        ]),
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">Help &amp; Support</h1>
        <p className="mt-1 text-sm text-gray-500">Answers to common questions, and how to reach us.</p>
      </div>

      {/* Contact */}
      <section className="rounded-lg border border-gray-200 bg-surface p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-gray-900">Contact support</h2>
              <p className="text-sm text-gray-500">
                Email <span className="font-medium text-gray-900 break-all">{SUPPORT_EMAIL}</span>. Include the page
                you were on and what you expected to happen; a screenshot helps.
              </p>
            </div>
          </div>
          <a
            href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Support request')}`}
            className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover transition-colors sm:flex-shrink-0"
          >
            Email support
          </a>
        </div>
      </section>

      {/* Guides */}
      <section>
        <h2 className="text-base font-semibold text-gray-900 mb-3">Guides</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {guides.map((guide) => (
            <Link
              key={guide.href}
              href={guide.href}
              className="flex items-center gap-3 rounded-lg border border-gray-200 bg-surface p-4 hover:bg-gray-50 transition-colors"
            >
              <guide.icon className="h-5 w-5 flex-shrink-0 text-gray-400" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-gray-900">{guide.title}</span>
                <span className="block text-sm text-gray-500">{guide.description}</span>
              </span>
              <ChevronRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-3">
          <h2 className="text-base font-semibold text-gray-900">Common questions</h2>
          <div className="relative sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search questions"
              aria-label="Search questions"
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg bg-surface focus:ring-2 focus:ring-primary focus:border-primary"
            />
          </div>
        </div>

        {faqs.length === 0 ? (
          <div className="rounded-lg border border-gray-200 bg-surface p-6 text-center">
            <p className="text-sm text-gray-900 font-medium">No questions match &ldquo;{query}&rdquo;</p>
            <p className="mt-1 text-sm text-gray-500">
              Email{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className={linkClass}>
                {SUPPORT_EMAIL}
              </a>{' '}
              and we&apos;ll help.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-surface">
            {faqs.map((faq) => {
              const isOpen = open === faq.question;
              return (
                <li key={faq.question}>
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : faq.question)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-medium text-gray-900 hover:bg-gray-50"
                  >
                    {faq.question}
                    <ChevronDown
                      className={cn('h-4 w-4 flex-shrink-0 text-gray-400 transition-transform', isOpen && 'rotate-180')}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && <div className="px-4 pb-4 text-sm leading-relaxed text-gray-600">{faq.answer}</div>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
