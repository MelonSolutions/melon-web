'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { MapPin, Store } from 'lucide-react';
import { PageHeader } from '@/components/layouts/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { useAuthContext } from '@/context/AuthContext';
import { isMelonPlatformUser } from '@/lib/melon-admin';
import { cn } from '@/lib/utils';
import { RetailerList, RetailerQueue, RetailerRow, VisitRow, sellerVisitsApi } from '@/lib/api/seller-visits';
import {
  REASON_LABELS,
  STATUS_LABELS,
  SendAgentDialog,
  VisitPanel,
  place,
  retailerMapHref,
} from '@/components/seller-visits/visit-dialogs';

type Tab = RetailerQueue | 'reports';

const TABS: Array<{ id: Tab; label: string; hint: string }> = [
  { id: 'needs_visit', label: 'Needs a visit', hint: 'Retailers sell without a visit. These have a reason to check them in person.' },
  { id: 'reports', label: 'Reports to judge', hint: 'An agent has visited. A failed visit shows on the shop in the Melonverse admin console, where Ops decide whether to pause it.' },
  { id: 'visit_open', label: 'Visit under way', hint: 'An agent is on the way, or the visit is waiting in the area pool.' },
  { id: 'in_review', label: 'Needs a look', hint: 'A visit was approved but a check failed (for example, too few records matched). Send another visit, or ask Ops to pause the shop in the Melonverse admin console.' },
  { id: 'not_visited', label: 'Not visited', hint: 'Selling with nothing that calls for a visit. You can still send one.' },
  { id: 'verified', label: 'Verified', hint: 'A visit confirmed these shops.' },
  { id: 'paused', label: 'Paused', hint: 'Ops paused these shops in the Melonverse admin console. Send an agent if a new visit could clear one.' },
  { id: 'all', label: 'All retailers', hint: 'Every retailer that has signed up in the app (closed accounts are left out). Managing accounts is in the Melonverse admin console.' },
];


export default function SellerVisitsPage() {
  const { user, organization } = useAuthContext();
  const allowed = isMelonPlatformUser(user, organization);
  const [tab, setTab] = useState<Tab>('needs_visit');
  const [search, setSearch] = useState('');
  const [retailers, setRetailers] = useState<RetailerList | null>(null);
  const [reports, setReports] = useState<VisitRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sendTo, setSendTo] = useState<RetailerRow | null>(null);
  const [judging, setJudging] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, submitted] = await Promise.all([
        sellerVisitsApi.retailers({ queue: tab === 'reports' ? 'all' : tab, search: search.trim() || undefined, limit: 100 }),
        sellerVisitsApi.visits({ status: 'submitted', limit: 100 }),
      ]);
      setRetailers(list);
      setReports(submitted.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [tab, search]);

  useEffect(() => {
    if (!allowed) return;
    const t = setTimeout(load, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [allowed, load, search]);

  if (!allowed) {
    return (
      <EmptyState
        icon={<Store className="h-6 w-6" />}
        title="Melon staff only"
        description="Seller visits are run by the Melon team."
      />
    );
  }

  const count = (id: Tab) => (id === 'reports' ? (reports?.length ?? 0) : (retailers?.counts?.[id] ?? 0));
  const active = TABS.find((t) => t.id === tab)!;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Seller visits"
        description="Marketplace retailers sign up in the mobile app and sell straight away. Send a field agent when something calls for a check and judge the report. Pausing, closing or editing a retailer is done in the Melonverse admin console."
      />

      <div className="flex flex-wrap gap-2 border-b border-gray-200">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              '-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors',
              tab === t.id ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-800',
            )}
          >
            {t.label}
            <span className="ml-1.5 rounded-full bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">{count(t.id)}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-gray-500">{active.hint}</p>
        {tab !== 'reports' && (
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shop, code, phone or place"
            className="w-full rounded-lg border border-gray-300 bg-surface px-3 py-2 text-sm sm:w-72"
          />
        )}
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {tab === 'reports' ? (
        <ReportList rows={reports} loading={loading} onOpen={setJudging} />
      ) : (
        <RetailerTable
          rows={retailers?.items ?? null}
          loading={loading}
          tab={tab}
          onSend={setSendTo}
          onOpenVisit={setJudging}
        />
      )}

      {sendTo && (
        <SendAgentDialog
          retailer={sendTo}
          onClose={() => setSendTo(null)}
          onSent={() => {
            setSendTo(null);
            load();
          }}
        />
      )}
      {judging && (
        <VisitPanel
          visitRef={judging}
          onClose={() => setJudging(null)}
          onChanged={() => {
            setJudging(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function RetailerTable({
  rows,
  loading,
  tab,
  onSend,
  onOpenVisit,
}: {
  rows: RetailerRow[] | null;
  loading: boolean;
  tab: Tab;
  onSend: (r: RetailerRow) => void;
  onOpenVisit: (code: string) => void;
}) {
  if (!rows) return <p className="text-sm text-gray-500">{loading ? 'Loading…' : ''}</p>;
  if (!rows.length) {
    return <EmptyState icon={<Store className="h-6 w-6" />} title="Nothing here" description="No retailers in this list." />;
  }
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-surface">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50 text-left text-xs font-semibold uppercase text-gray-500">
          <tr>
            <th className="px-4 py-3">Shop</th>
            <th className="px-4 py-3">Where</th>
            <th className="px-4 py-3">Signed up</th>
            <th className="px-4 py-3">Visit</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="px-4 py-3">
                <Link href={`/seller-visits/${r.id}`} className="font-medium text-gray-900 hover:text-primary hover:underline">
                  {r.businessName ?? 'Unnamed shop'}
                </Link>
                <div className="text-xs text-gray-500">
                  {[r.code, r.ownerName, r.phone].filter(Boolean).join(' · ')}
                </div>
                {r.visitReasons.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {r.visitReasons.map((why) => (
                      <span key={why} className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-800">
                        {REASON_LABELS[why] ?? why}
                      </span>
                    ))}
                  </div>
                )}
                {r.pausedReason && <div className="mt-1 text-xs text-red-700">Paused: {r.pausedReason}</div>}
              </td>
              <td className="px-4 py-3 text-gray-700">
                <div>{place(r) || '—'}</div>
                {r.location && (
                  <Link
                    href={retailerMapHref(r)}
                    prefetch={false}
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    <MapPin className="h-3 w-3" /> Shop pin
                  </Link>
                )}
              </td>
              <td className="px-4 py-3 text-gray-500">
                {r.signedUpAt ? formatDistanceToNow(new Date(r.signedUpAt), { addSuffix: true }) : '—'}
              </td>
              <td className="px-4 py-3">
                {r.openVisit ? (
                  <button type="button" onClick={() => onOpenVisit(r.openVisit!.code)} className="text-primary hover:underline">
                    {r.openVisit.code} · {STATUS_LABELS[r.openVisit.status] ?? r.openVisit.status}
                  </button>
                ) : (
                  <span className="text-gray-400">{r.verification === 'verified' ? 'Verified' : 'None yet'}</span>
                )}
              </td>
              <td className="px-4 py-3 text-right">
                <div className="flex justify-end gap-2">
                  <Link
                    href={`/seller-visits/${r.id}`}
                    className="inline-flex h-8 items-center rounded-md border border-gray-200 bg-surface px-3 text-sm font-medium text-gray-700 hover:border-gray-300 hover:bg-gray-50"
                  >
                    View
                  </Link>
                  {!r.openVisit && r.verification !== 'verified' && (
                    <Button size="sm" onClick={() => onSend(r)}>
                      {tab === 'in_review' ? 'Send another visit' : 'Send an agent'}
                    </Button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReportList({ rows, loading, onOpen }: { rows: VisitRow[] | null; loading: boolean; onOpen: (code: string) => void }) {
  if (!rows) return <p className="text-sm text-gray-500">{loading ? 'Loading…' : ''}</p>;
  if (!rows.length) {
    return <EmptyState icon={<Store className="h-6 w-6" />} title="No reports waiting" description="New visit reports show up here." />;
  }
  return (
    <div className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-surface">
      {rows.map((v) => (
        <button
          key={v.id}
          type="button"
          onClick={() => onOpen(v.code)}
          className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-gray-50"
        >
          <div>
            <div className="font-medium text-gray-900">
              {v.seller?.name ?? 'Seller'} <span className="text-xs font-normal text-gray-500">· {v.code}</span>
            </div>
            <div className="text-xs text-gray-500">
              {v.agent ? `${v.agent.name ?? 'Agent'} (${v.agent.code})` : 'Agent'}
              {v.submittedAt ? ` · reported ${formatDistanceToNow(new Date(v.submittedAt), { addSuffix: true })}` : ''}
            </div>
          </div>
          {v.flags.length > 0 ? (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
              {v.flags.length} flag{v.flags.length === 1 ? '' : 's'}
            </span>
          ) : (
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">No flags</span>
          )}
        </button>
      ))}
    </div>
  );
}
