import Link from 'next/link';
import { ArrowLeft, ExternalLink, Key } from 'lucide-react';
import { SUPPORT_EMAIL } from '@/lib/contact';

// Mirrors melon-core's partner API (src/modules/external-api/v1). The full
// field-by-field reference lives on the public docs site.
const API_HOST = 'https://api.melon.ng';
const BASE_URL = `${API_HOST}/api/v1`;
const REFERENCE_URL = 'https://docs.melon.ng/api-reference';
const WEBHOOKS_URL = 'https://docs.melon.ng/webhooks';

const ENDPOINT_GROUPS = [
  {
    name: 'Customers',
    endpoints: [
      { method: 'POST', path: '/customers', summary: 'Create a customer' },
      { method: 'GET', path: '/customers', summary: 'List customers' },
      { method: 'GET', path: '/customers/{id}', summary: 'Get customer details' },
      { method: 'PUT', path: '/customers/{id}', summary: 'Update a customer' },
      { method: 'DELETE', path: '/customers/{id}', summary: 'Delete a customer' },
      { method: 'POST', path: '/customers/{id}/addresses', summary: 'Add an address to verify' },
      { method: 'POST', path: '/customers/{id}/documents', summary: 'Attach a document' },
      { method: 'GET', path: '/customers/{id}/report', summary: 'Download the customer’s KYC report' },
    ],
  },
  {
    name: 'Verification',
    endpoints: [
      { method: 'GET', path: '/verification/{customerId}/status', summary: 'Get verification status' },
      { method: 'GET', path: '/verification/stats', summary: 'Get verification statistics' },
    ],
  },
];

const METHOD_STYLES: Record<string, string> = {
  GET: 'bg-green-100 text-green-800',
  POST: 'bg-blue-100 text-blue-800',
  PUT: 'bg-amber-100 text-amber-800',
  DELETE: 'bg-red-100 text-red-800',
};

const CURL_EXAMPLE = `curl ${BASE_URL}/customers \\
  -H "Authorization: Bearer mk_test_your_key"`;

export default function ApiDocsPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
      <Link href="/help" className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900">
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Help &amp; Support
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">API documentation</h1>
          <p className="mt-1 text-sm text-gray-500">
            Create customers and track their address verification from your own systems.
          </p>
        </div>
        <a
          href={REFERENCE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-surface px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 sm:flex-shrink-0"
        >
          Full API reference
          <ExternalLink className="w-4 h-4" aria-hidden="true" />
        </a>
      </div>

      <section className="rounded-lg border border-gray-200 bg-surface p-4 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-gray-900">1. Get a key</h2>
        <p className="text-sm text-gray-600">
          Create keys in{' '}
          <Link href="/settings?tab=integrations" className="font-medium text-primary hover:underline">
            Settings → Integrations
          </Link>
          . Keys starting <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">mk_test_</code> use the sandbox;
          keys starting <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">mk_live_</code> work on real data.
          Keep keys on your server, never in a browser or mobile app.
        </p>
        <Link
          href="/settings?tab=integrations"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <Key className="w-4 h-4" aria-hidden="true" />
          Manage API keys
        </Link>
      </section>

      <section className="rounded-lg border border-gray-200 bg-surface p-4 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-gray-900">2. Make a request</h2>
        <p className="text-sm text-gray-600">
          Base URL: <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs break-all">{BASE_URL}</code>. Send your key
          as <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">Authorization: Bearer &lt;key&gt;</code> or in an{' '}
          <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">x-api-key</code> header.
        </p>
        <pre className="overflow-x-auto rounded-lg bg-gray-900 p-4 text-xs leading-relaxed text-gray-50 dark:bg-black/40 dark:text-gray-900">
          <code>{CURL_EXAMPLE}</code>
        </pre>
        <p className="text-sm text-gray-600">
          Requests are rate-limited per key; if you get a <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">429</code>{' '}
          response, wait and retry.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-base font-semibold text-gray-900">Endpoints</h2>
        {ENDPOINT_GROUPS.map((group) => (
          <div key={group.name} className="rounded-lg border border-gray-200 bg-surface">
            <h3 className="border-b border-gray-200 px-4 py-3 text-sm font-semibold text-gray-900">{group.name}</h3>
            <ul className="divide-y divide-gray-200">
              {group.endpoints.map((endpoint) => (
                <li
                  key={`${endpoint.method} ${endpoint.path}`}
                  className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:gap-4"
                >
                  <div className="flex items-center gap-2 min-w-0 sm:w-80 sm:flex-shrink-0">
                    <span
                      className={`w-16 flex-shrink-0 rounded px-2 py-0.5 text-center text-xs font-semibold ${METHOD_STYLES[endpoint.method]}`}
                    >
                      {endpoint.method}
                    </span>
                    <code className="truncate text-xs text-gray-900">{endpoint.path}</code>
                  </div>
                  <span className="text-sm text-gray-600">{endpoint.summary}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p className="text-sm text-gray-500">
          Request and response fields for every endpoint are in the{' '}
          <a href={REFERENCE_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">
            full API reference
          </a>
          . To be told when a verification changes instead of polling, add a webhook in{' '}
          <Link href="/settings?tab=integrations" className="font-medium text-primary hover:underline">
            Integrations
          </Link>{' '}
          (<a href={WEBHOOKS_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">
            webhook events
          </a>
          ). Questions? Email{' '}
          <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('API question')}`} className="font-medium text-primary hover:underline">
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </section>
    </div>
  );
}
