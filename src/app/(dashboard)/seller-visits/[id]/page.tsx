'use client';

import React, { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { format, formatDistanceToNow } from 'date-fns';
import { ArrowLeft, MapPin, Store } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { useAuthContext } from '@/context/AuthContext';
import { isMelonPlatformUser } from '@/lib/melon-admin';
import { cn } from '@/lib/utils';
import { RetailerDetail, sellerVisitsApi } from '@/lib/api/seller-visits';
import {
  FLAG_LABELS,
  OpenVisitCard,
  REASON_LABELS,
  STATUS_LABELS,
  SendAgentDialog,
  VisitPanel,
  place,
  retailerMapHref,
} from '@/components/seller-visits/visit-dialogs';

const VisitMap = dynamic(() => import('@/components/seller-visits/VisitMap'), {
  ssr: false,
  loading: () => <div className="h-72 animate-pulse rounded-lg bg-gray-100" />,
});

const QUEUE: Record<string, { label: string; tone: string }> = {
  needs_visit: { label: 'Needs a visit', tone: 'bg-amber-100 text-amber-800' },
  visit_open: { label: 'Visit under way', tone: 'bg-violet-100 text-violet-800' },
  in_review: { label: 'Needs a look', tone: 'bg-orange-100 text-orange-800' },
  not_visited: { label: 'Not visited', tone: 'bg-gray-100 text-gray-700' },
  verified: { label: 'Verified', tone: 'bg-green-100 text-green-800' },
  paused: { label: 'Paused', tone: 'bg-red-100 text-red-800' },
};

const day = (d: string | null | undefined) => (d ? format(new Date(d), 'd MMM yyyy') : '—');
const metres = (m: number | null) => (m == null ? '—' : m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`);

export default function RetailerVisitsDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, organization } = useAuthContext();
  const allowed = isMelonPlatformUser(user, organization);
  const [r, setR] = useState<RetailerDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [judging, setJudging] = useState<string | null>(null);

  const load = useCallback(() => {
    sellerVisitsApi
      .retailer(id)
      .then((next) => {
        setR(next);
        setError(null);
      })
      .catch((e) => setError((e as Error).message));
  }, [id]);

  useEffect(() => {
    if (allowed) load();
  }, [allowed, load]);

  if (!allowed) {
    return (
      <EmptyState icon={<Store className="h-6 w-6" />} title="Melon staff only" description="Seller visits are run by the Melon team." />
    );
  }

  const back = (
    <Link href="/seller-visits" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
      <ArrowLeft className="h-4 w-4" /> Seller visits
    </Link>
  );

  if (!r) {
    return (
      <div className="space-y-4">
        {back}
        {error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
        ) : (
          <p className="text-sm text-gray-500">Loading…</p>
        )}
      </div>
    );
  }

  const q = QUEUE[r.queue] ?? { label: r.queue, tone: 'bg-gray-100 text-gray-700' };
  const canSend = !r.openVisit && r.verification !== 'verified';
  const reports = r.visits
    .filter((v) => v.reportedFrom)
    .map((v) => ({
      lat: v.reportedFrom!.lat,
      lng: v.reportedFrom!.lng,
      accuracyM: v.reportedFrom!.accuracyM,
      label: `${v.code}${v.agent?.name ? ` · ${v.agent.name}` : ''} · ${metres(v.distanceM)} from the pin`,
    }));

  return (
    <div className="space-y-6">
      {back}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold text-gray-900">{r.businessName ?? 'Unnamed shop'}</h1>
            <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', q.tone)}>{q.label}</span>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {[r.code, r.ownerName, r.signedUpAt ? `signed up ${formatDistanceToNow(new Date(r.signedUpAt), { addSuffix: true })}` : null]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {r.openVisit && (
            <Button variant="secondary" onClick={() => setJudging(r.openVisit!.code)}>
              Open visit {r.openVisit.code}
            </Button>
          )}
          {canSend && (
            <Button onClick={() => setSending(true)}>{r.queue === 'in_review' ? 'Send another visit' : 'Send an agent'}</Button>
          )}
        </div>
      </div>

      {r.pausedReason && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          Ops paused this shop in the Melonverse admin console: {r.pausedReason}. A new visit can give them a reason to resume it.
        </div>
      )}
      {r.visitReasons.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-medium">Why this shop needs a visit</p>
          <ul className="mt-1 list-disc pl-5">
            {r.visitReasons.map((why) => (
              <li key={why}>{REASON_LABELS[why] ?? why}</li>
            ))}
          </ul>
        </div>
      )}

      {r.openVisit && <OpenVisitCard key={r.openVisit.code + r.openVisit.status} visitRef={r.openVisit.code} onOpen={() => setJudging(r.openVisit!.code)} />}

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="space-y-3 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase text-gray-500">Where</h2>
            {r.location && (
              <Link href={retailerMapHref(r)} prefetch={false} className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                <MapPin className="h-3 w-3" /> Open in Map View
              </Link>
            )}
          </div>
          <VisitMap
            height={288}
            shop={r.location ? { ...r.location, label: r.businessName ?? 'Shop pin' } : null}
            reports={reports}
          />
          <p className="text-sm text-gray-700">{place(r) || 'No address given'}</p>
          {!r.location && <p className="text-xs text-gray-500">The app sent no pin, so agents can’t be checked against the shop’s position.</p>}
        </section>

        <section className="space-y-3 lg:col-span-2">
          <h2 className="text-sm font-semibold uppercase text-gray-500">Shop</h2>
          <dl className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-surface text-sm">
            <Row label="Owner" value={r.ownerName} />
            <Row label="Phone" value={r.phone} />
            <Row label="Email" value={r.email} />
            <Row label="Retailer id" value={r.retailerId} mono />
            <Row label="Account" value={r.accountStatus === 'suspended' ? 'Paused' : r.accountStatus} />
            <Row label="Earned so far" value={r.totalEarnings.toLocaleString()} />
            <Row label="Owed, not yet paid" value={r.pendingBalance.toLocaleString()} />
          </dl>
          <p className="text-xs text-gray-500">
            Editing, pausing or closing this shop is done in the Melonverse admin console. Kajari runs the visits.
          </p>
        </section>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase text-gray-500">Verification</h2>
        <div className="rounded-lg border border-gray-200 bg-surface p-4 text-sm">
          <p className="text-gray-800">
            Status: <span className="font-medium">{r.verificationDetail.status.replace(/_/g, ' ')}</span>
            {r.verificationDetail.expiresAt ? ` · valid until ${day(r.verificationDetail.expiresAt)}` : ''}
            {r.verificationDetail.recheckDueAt ? ` · random recheck due ${day(r.verificationDetail.recheckDueAt)}` : ''}
          </p>
          {r.verificationDetail.decision?.reason && (
            <p className="mt-1 text-gray-600">Last decision: {r.verificationDetail.decision.reason}</p>
          )}
          {r.verificationDetail.requirements.length > 0 && (
            <ul className="mt-3 grid gap-1 sm:grid-cols-2">
              {r.verificationDetail.requirements.map((req) => (
                <li key={req.key} className="flex items-center gap-2">
                  <span className={cn('inline-block h-2 w-2 rounded-full', req.met ? 'bg-green-500' : 'bg-gray-300')} />
                  <span className={req.met ? 'text-gray-800' : 'text-gray-500'}>{req.label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase text-gray-500">Visits ({r.visits.length})</h2>
        {r.visits.length === 0 ? (
          <EmptyState icon={<Store className="h-6 w-6" />} title="No visits yet" description="Nobody has been sent to this shop." />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-surface">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs font-semibold uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">Visit</th>
                  <th className="px-4 py-3">Agent</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Reported</th>
                  <th className="px-4 py-3">From the pin</th>
                  <th className="px-4 py-3">Flags</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {r.visits.map((v) => (
                  <tr key={v.id} className="cursor-pointer hover:bg-gray-50" onClick={() => setJudging(v.code)}>
                    <td className="px-4 py-3">
                      <button type="button" className="font-medium text-primary hover:underline">
                        {v.code}
                      </button>
                      <div className="text-xs text-gray-500">
                        {v.kind === 'recheck' ? 'Recheck' : 'First visit'} · {v.dispatchMode === 'open' ? 'area pool' : 'sent'} {day(v.createdAt)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {v.agent ? `${v.agent.name ?? 'Agent'}${v.agent.code ? ` (${v.agent.code})` : ''}` : 'Not claimed'}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {STATUS_LABELS[v.status] ?? v.status}
                      {v.review?.note && <div className="text-xs text-gray-500">{v.review.note}</div>}
                    </td>
                    <td className="px-4 py-3 text-gray-500">{day(v.submittedAt)}</td>
                    <td className="px-4 py-3 text-gray-700">{metres(v.distanceM)}</td>
                    <td className="px-4 py-3">
                      {v.flags.length ? (
                        <div className="flex flex-wrap gap-1">
                          {v.flags.map((f) => (
                            <span key={f} title={FLAG_LABELS[f] ?? f} className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-800">
                              {FLAG_LABELS[f] ?? f}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-gray-400">None</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase text-gray-500">Datasets ({r.datasets.length})</h2>
        {r.datasets.length === 0 ? (
          <p className="text-sm text-gray-500">No datasets yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-surface text-sm">
            {r.datasets.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-4 px-4 py-2.5">
                <span className="text-gray-900">{d.title ?? d.id}</span>
                <span className="text-xs text-gray-500">
                  {d.status ?? '—'} · {day(d.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {sending && (
        <SendAgentDialog
          retailer={r}
          onClose={() => setSending(false)}
          onSent={() => {
            setSending(false);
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

function Row({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-2.5">
      <dt className="text-gray-500">{label}</dt>
      <dd className={cn('text-right text-gray-900', mono && 'break-all font-mono text-xs')}>{value || '—'}</dd>
    </div>
  );
}
