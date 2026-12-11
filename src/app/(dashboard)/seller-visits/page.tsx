'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { format, formatDistanceToNow } from 'date-fns';
import { MapPin, Store, X } from 'lucide-react';
import { PageHeader } from '@/components/layouts/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useAuthContext } from '@/context/AuthContext';
import { isMelonPlatformUser } from '@/lib/melon-admin';
import { cn } from '@/lib/utils';
import {
  FieldAgent,
  RetailerList,
  RetailerQueue,
  RetailerRow,
  VisitDetail,
  VisitRow,
  sellerVisitsApi,
} from '@/lib/api/seller-visits';

type Tab = Exclude<RetailerQueue, 'all'> | 'reports';

const TABS: Array<{ id: Tab; label: string; hint: string }> = [
  { id: 'needs_visit', label: 'Needs a visit', hint: 'Retailers sell without a visit. These have a reason to check them in person.' },
  { id: 'reports', label: 'Reports to judge', hint: 'An agent has visited. If the visit fails, pause the shop’s sales.' },
  { id: 'visit_open', label: 'Visit under way', hint: 'An agent is on the way, or the visit is waiting in the area pool.' },
  { id: 'in_review', label: 'Needs a look', hint: 'A visit was approved but a check failed (for example, too few records matched). Decide whether to pause the shop or send another visit.' },
  { id: 'not_visited', label: 'Not visited', hint: 'Selling with nothing that calls for a visit. You can still send one.' },
  { id: 'verified', label: 'Verified', hint: 'A visit confirmed these shops.' },
  { id: 'paused', label: 'Paused', hint: 'Sales paused by Melon: their datasets are off sale and new uploads are refused.' },
];

const REASON_LABELS: Record<string, string> = {
  first_payout: 'Money owed: the first payout waits for a passed visit',
  earnings_threshold: 'Earnings passed the visit threshold',
  risk_escalated: 'A dataset was rated high risk',
  listing_reported: 'A buyer reported a listing',
  open_dispute: 'A buyer opened a dispute',
};

const FLAG_LABELS: Record<string, string> = {
  no_gps: 'No GPS position with the report',
  far_from_expected: 'Reported further from the shop than allowed',
  short_visit: 'Less time on site than required',
  no_photos: 'No photos',
  no_record_sample: 'Source records were not sampled',
  low_record_match: 'Too few sampled records matched',
  business_not_confirmed: 'The agent could not confirm the business',
  conflict_declared: 'The agent says they have a link to this shop',
  conflict_unanswered: 'The agent did not answer the conflict question',
};

const STATUS_LABELS: Record<string, string> = {
  open: 'In the area pool',
  assigned: 'Agent assigned',
  submitted: 'Report sent',
  changes_requested: 'Changes asked',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  expired: 'Expired',
};

const place = (r: Pick<RetailerRow, 'address' | 'lga' | 'city' | 'state'>) =>
  [r.address, r.lga, r.city, r.state].filter(Boolean).join(', ');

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
        description="Marketplace retailers sign up in the mobile app and sell straight away. Send a field agent when something calls for a check, judge the report, and pause a shop if it shouldn’t be selling."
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
          onChanged={load}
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
  onChanged,
}: {
  rows: RetailerRow[] | null;
  loading: boolean;
  tab: Tab;
  onSend: (r: RetailerRow) => void;
  onOpenVisit: (code: string) => void;
  onChanged: () => void;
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
                <div className="font-medium text-gray-900">{r.businessName ?? 'Unnamed shop'}</div>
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
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${r.location.lat},${r.location.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    <MapPin className="h-3 w-3" /> Shop pin
                  </a>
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
                  {!r.openVisit && tab !== 'verified' && tab !== 'paused' && (
                    <Button size="sm" onClick={() => onSend(r)}>
                      {tab === 'in_review' ? 'Send another visit' : 'Send an agent'}
                    </Button>
                  )}
                  <PauseButton retailer={r} onDone={onChanged} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PauseButton({ retailer, onDone }: { retailer: RetailerRow; onDone: () => void }) {
  const { addToast } = useToast();
  const [busy, setBusy] = useState(false);
  const paused = retailer.accountStatus === 'suspended';
  const run = async () => {
    let reason = '';
    if (!paused) {
      reason = window.prompt(`Why pause ${retailer.businessName ?? 'this shop'}? The retailer sees this.`)?.trim() ?? '';
      if (!reason) return;
    } else if (!window.confirm(`Resume sales for ${retailer.businessName ?? 'this shop'}?`)) {
      return;
    }
    setBusy(true);
    try {
      if (paused) {
        const res = await sellerVisitsApi.resume(retailer.id);
        addToast({ type: 'success', title: 'Sales resumed', message: `${res.listingsBack} dataset(s) back on sale.` });
      } else {
        const res = await sellerVisitsApi.pause(retailer.id, reason);
        addToast({ type: 'success', title: 'Sales paused', message: `${res.listingsTakenOff} dataset(s) taken off sale.` });
      }
      onDone();
    } catch (e) {
      addToast({ type: 'error', title: 'That didn’t work', message: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button size="sm" variant={paused ? 'secondary' : 'ghost'} onClick={run} disabled={busy}>
      {paused ? 'Resume sales' : 'Pause sales'}
    </Button>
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

function Overlay({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:p-8" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-2xl rounded-xl bg-surface shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded p-1 text-gray-500 hover:bg-gray-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-4 px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

function SendAgentDialog({ retailer, onClose, onSent }: { retailer: RetailerRow; onClose: () => void; onSent: () => void }) {
  const { addToast } = useToast();
  const [mode, setMode] = useState<'direct' | 'open'>('direct');
  const [agentSearch, setAgentSearch] = useState(retailer.state ?? '');
  const [agents, setAgents] = useState<FieldAgent[]>([]);
  const [agentId, setAgentId] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [instructions, setInstructions] = useState('');
  const [reward, setReward] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== 'direct') return;
    const t = setTimeout(() => {
      sellerVisitsApi
        .agents({ search: agentSearch.trim() || undefined })
        .then(setAgents)
        .catch((e) => setError((e as Error).message));
    }, 300);
    return () => clearTimeout(t);
  }, [agentSearch, mode]);

  const submit = async () => {
    setError(null);
    if (mode === 'direct' && !agentId) return setError('Choose the agent to send.');
    const amount = reward.trim() ? Number(reward) : undefined;
    if (amount !== undefined && (isNaN(amount) || amount < 0)) return setError('The visit pay must be 0 or more.');
    setBusy(true);
    try {
      const v = await sellerVisitsApi.createVisit(retailer.id, {
        dispatchMode: mode,
        ...(mode === 'direct' ? { agentId } : {}),
        kind: 'initial',
        ...(dueAt ? { dueAt: new Date(`${dueAt}T18:00:00`).toISOString() } : {}),
        ...(instructions.trim() ? { instructions: instructions.trim() } : {}),
        ...(amount !== undefined ? { rewardAmount: amount } : {}),
      });
      addToast({
        type: 'success',
        title: `Visit ${v.code} created`,
        message: mode === 'direct' ? 'The agent sees it in the app now.' : 'Agents in the area can claim it in the app.',
      });
      onSent();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay title={`Visit ${retailer.businessName ?? 'this shop'}`} onClose={onClose}>
      <p className="text-sm text-gray-600">
        {place(retailer) || 'No address'}
        {retailer.location ? ' · the agent is checked against the shop pin' : ''}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {(['direct', 'open'] as const).map((m) => (
          <label
            key={m}
            className={cn(
              'flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm',
              mode === m ? 'border-primary bg-primary/5' : 'border-gray-200',
            )}
          >
            <input type="radio" checked={mode === m} onChange={() => setMode(m)} className="mt-1" />
            <span>
              <span className="block font-medium text-gray-900">{m === 'direct' ? 'Send an agent' : 'Area pool'}</span>
              <span className="block text-xs text-gray-500">
                {m === 'direct'
                  ? 'You pick the agent; only they see it.'
                  : 'Any active agent nearby can claim it in the app.'}
              </span>
            </span>
          </label>
        ))}
      </div>

      {mode === 'direct' && (
        <div className="space-y-2">
          <input
            value={agentSearch}
            onChange={(e) => setAgentSearch(e.target.value)}
            placeholder="Search agents by name, code, phone or place"
            className="w-full rounded-lg border border-gray-300 bg-surface px-3 py-2 text-sm"
          />
          <div className="max-h-56 overflow-y-auto rounded-lg border border-gray-200">
            {agents.length === 0 ? (
              <p className="p-3 text-sm text-gray-500">No active agents match.</p>
            ) : (
              agents.map((a) => (
                <label key={a.id} className="flex cursor-pointer items-center gap-3 border-b border-gray-100 px-3 py-2 text-sm last:border-0 hover:bg-gray-50">
                  <input type="radio" name="agent" checked={agentId === a.id} onChange={() => setAgentId(a.id)} />
                  <span className="font-medium text-gray-900">{a.name}</span>
                  <span className="text-xs text-gray-500">
                    {[a.code, a.town, a.lga, a.state].filter(Boolean).join(' · ')}
                  </span>
                </label>
              ))
            )}
          </div>
          <p className="text-xs text-gray-500">An agent linked to the shop (same phone, or the owner) is refused.</p>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block font-medium text-gray-700">Due by (optional)</span>
          <input
            type="date"
            value={dueAt}
            min={format(new Date(), 'yyyy-MM-dd')}
            onChange={(e) => setDueAt(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-surface px-3 py-2"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-gray-700">Visit pay (optional)</span>
          <input
            type="number"
            min="0"
            value={reward}
            onChange={(e) => setReward(e.target.value)}
            placeholder="Standard rate"
            className="w-full rounded-lg border border-gray-300 bg-surface px-3 py-2"
          />
        </label>
      </div>
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-gray-700">Notes for the agent (optional)</span>
        <textarea
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          rows={3}
          maxLength={2000}
          className="w-full rounded-lg border border-gray-300 bg-surface px-3 py-2"
          placeholder="e.g. Ask to see the sales book for last month"
        />
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button onClick={submit} disabled={busy}>
          {busy ? 'Sending…' : mode === 'direct' ? 'Send agent' : 'Publish to the pool'}
        </Button>
      </div>
    </Overlay>
  );
}

function Check({ ok, label }: { ok: boolean | undefined; label: string }) {
  return (
    <li className="flex items-center gap-2">
      <span className={cn('inline-block h-2 w-2 rounded-full', ok ? 'bg-green-500' : 'bg-red-500')} />
      <span className={ok ? 'text-gray-800' : 'text-red-700'}>{label}</span>
    </li>
  );
}

function VisitPanel({ visitRef, onClose, onChanged }: { visitRef: string; onClose: () => void; onChanged: () => void }) {
  const { addToast } = useToast();
  const [v, setV] = useState<VisitDetail | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    sellerVisitsApi
      .visit(visitRef)
      .then(setV)
      .catch((e) => setError((e as Error).message));
  }, [visitRef]);

  const act = async (outcome: 'approved' | 'changes_requested' | 'rejected' | 'cancel') => {
    setError(null);
    if ((outcome === 'changes_requested' || outcome === 'rejected') && !note.trim()) {
      return setError('Tell the agent what is wrong in the note.');
    }
    setBusy(true);
    try {
      if (outcome === 'cancel') await sellerVisitsApi.cancel(visitRef);
      else await sellerVisitsApi.review(visitRef, outcome, note.trim() || undefined);
      addToast({
        type: 'success',
        title:
          outcome === 'approved'
            ? 'Approved. If every check passed, the shop is now verified.'
            : outcome === 'cancel'
              ? 'Visit cancelled'
              : outcome === 'rejected'
                ? 'Report rejected'
                : 'Sent back to the agent',
      });
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const r = v?.report;
  const sample = r?.recordSample;
  return (
    <Overlay title={v ? `${v.code} · ${v.seller?.name ?? 'Seller'}` : 'Visit'} onClose={onClose}>
      {!v ? (
        <p className="text-sm text-gray-500">{error ?? 'Loading…'}</p>
      ) : (
        <>
          <p className="text-xs text-gray-500">
            Approving verifies the shop if every check passes. A failed visit doesn’t stop sales on its own: pause the
            shop from the list if it shouldn’t be selling.
          </p>
          <p className="text-sm text-gray-600">
            {STATUS_LABELS[v.status] ?? v.status}
            {v.agent ? ` · ${v.agent.name ?? 'Agent'} (${v.agent.code})` : ' · not claimed yet'}
            {v.dueAt ? ` · due ${format(new Date(v.dueAt), 'd MMM yyyy')}` : ''}
          </p>
          {v.flags.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <p className="font-medium">Flags</p>
              <ul className="mt-1 list-disc pl-5">
                {v.flags.map((f) => (
                  <li key={f}>{FLAG_LABELS[f] ?? f}</li>
                ))}
              </ul>
            </div>
          )}
          {r ? (
            <div className="space-y-3 text-sm">
              <ul className="space-y-1">
                <Check ok={r.businessConfirmed} label={`Business found at the address${r.businessName ? ` (sign: ${r.businessName})` : ''}`} />
                <Check ok={r.ownerIdSighted} label="Owner’s ID seen in person" />
                <Check ok={r.tradingObserved} label="Trading going on" />
                <Check ok={r.contactConfirmed} label="Phone number confirmed" />
                <Check
                  ok={Boolean(sample?.checked && sample.recordsCompared > 0 && sample.matched / sample.recordsCompared >= 0.8)}
                  label={
                    sample?.checked
                      ? `${sample.matched} of ${sample.recordsCompared} sampled records matched the shop’s books`
                      : 'Records not sampled'
                  }
                />
              </ul>
              <p className="text-gray-600">
                {r.timeOnSiteSec ? `${Math.round(r.timeOnSiteSec / 60)} min on site` : 'Time on site not recorded'}
                {typeof r.lat === 'number' && typeof r.lng === 'number' && (
                  <>
                    {' · '}
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${r.lat},${r.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      where the agent reported from
                    </a>
                  </>
                )}
              </p>
              {r.notes && <p className="rounded-lg bg-gray-50 p-3 text-gray-700">{r.notes}</p>}
              {r.photos && r.photos.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {r.photos.map((p, i) => (
                    <a key={i} href={p.url} target="_blank" rel="noopener noreferrer" className="block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt={p.tag ?? 'Visit photo'} className="h-24 w-full rounded-lg object-cover" />
                      {p.tag && <span className="text-xs text-gray-500">{p.tag}</span>}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-500">No report yet.</p>
          )}
          {v.review && (
            <p className="text-sm text-gray-600">
              Verdict: {v.review.outcome.replace('_', ' ')}
              {v.review.note ? ` (${v.review.note})` : ''}
            </p>
          )}

          {v.status === 'submitted' && (
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-gray-700">Note to the agent (needed to send back or reject)</span>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                maxLength={1000}
                className="w-full rounded-lg border border-gray-300 bg-surface px-3 py-2"
              />
            </label>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            {['open', 'assigned', 'changes_requested'].includes(v.status) && (
              <Button variant="danger" onClick={() => act('cancel')} disabled={busy}>
                Cancel visit
              </Button>
            )}
            {v.status === 'submitted' && (
              <>
                <Button variant="danger" onClick={() => act('rejected')} disabled={busy}>
                  Reject
                </Button>
                <Button variant="secondary" onClick={() => act('changes_requested')} disabled={busy}>
                  Send back
                </Button>
                <Button variant="success" onClick={() => act('approved')} disabled={busy}>
                  Approve
                </Button>
              </>
            )}
          </div>
        </>
      )}
    </Overlay>
  );
}
