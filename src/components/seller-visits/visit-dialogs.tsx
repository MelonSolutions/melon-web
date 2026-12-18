'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { format } from 'date-fns';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/utils';
import { FieldAgent, RetailerRow, VisitDetail, sellerVisitsApi } from '@/lib/api/seller-visits';

const VisitMap = dynamic(() => import('./VisitMap'), {
  ssr: false,
  loading: () => <div className="h-56 animate-pulse rounded-lg bg-gray-100" />,
});

export const REASON_LABELS: Record<string, string> = {
  first_payout: 'Money owed: the first payout waits for a passed visit',
  earnings_threshold: 'Earnings passed the visit threshold',
  risk_escalated: 'A dataset was rated high risk',
  listing_reported: 'A buyer reported a listing',
  open_dispute: 'A buyer opened a dispute',
};

export const FLAG_LABELS: Record<string, string> = {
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

export const STATUS_LABELS: Record<string, string> = {
  open: 'In the area pool',
  assigned: 'Agent assigned',
  submitted: 'Report sent',
  changes_requested: 'Changes asked',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  expired: 'Expired',
};

/** Address, then LGA / city / state unless the address already names them */
export const place = (r: Pick<RetailerRow, 'address' | 'lga' | 'city' | 'state'>) => {
  const said = (r.address ?? '').toLowerCase();
  const extra = [r.lga, r.city, r.state].filter((p): p is string => Boolean(p) && !said.includes(p!.toLowerCase()));
  return [r.address, ...new Set(extra)].filter(Boolean).join(', ');
};

/** Kajari's own map, focused on the shop, with every retailer pin as a layer */
export const retailerMapHref = (r: Pick<RetailerRow, 'id' | 'location'>) =>
  r.location
    ? `/map-view?${new URLSearchParams({ layer: 'retailers', focus: r.id, lat: String(r.location.lat), lng: String(r.location.lng) })}`
    : '/map-view?layer=retailers';

export function Overlay({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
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

export function SendAgentDialog({ retailer, onClose, onSent }: { retailer: RetailerRow; onClose: () => void; onSent: () => void }) {
  const { addToast } = useToast();
  const [mode, setMode] = useState<'direct' | 'open'>('direct');
  const [agentSearch, setAgentSearch] = useState('');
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
      // Agents in the shop's state come first; everyone else follows, so a
      // state with no agents (or a guessed state) never hides the rest
      const search = agentSearch.trim() || undefined;
      Promise.all([
        retailer.state ? sellerVisitsApi.agents({ search, state: retailer.state }) : Promise.resolve([]),
        sellerVisitsApi.agents({ search }),
      ])
        .then(([near, all]) => {
          const seen = new Set(near.map((a) => a.id));
          setAgents([...near, ...all.filter((a) => !seen.has(a.id))]);
        })
        .catch((e) => setError((e as Error).message));
    }, 300);
    return () => clearTimeout(t);
  }, [agentSearch, mode, retailer.state]);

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
                  {retailer.state && a.state?.toLowerCase() === retailer.state.toLowerCase() && (
                    <span className="ml-auto rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800">Same state</span>
                  )}
                </label>
              ))
            )}
          </div>
          <p className="text-xs text-gray-500">
            {retailer.state ? `Agents in ${retailer.state} are listed first. ` : ''}An agent linked to the shop (same phone, or
            the owner) is refused.
          </p>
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

const when = (d?: string | null) => (d ? format(new Date(d), 'd MMM yyyy, HH:mm') : null);

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  if (children === null || children === undefined || children === '') return null;
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-2 py-1">
      <dt className="text-gray-500">{label}</dt>
      <dd className="min-w-0 break-words text-gray-900">{children}</dd>
    </div>
  );
}

/** Everything known about a visit before (and after) the report: who, where, when, pay */
export function VisitFacts({ v }: { v: VisitDetail }) {
  const pool = v.poolEligibility;
  const area = pool ? [...(pool.cities ?? []), ...(pool.lgas ?? []), ...(pool.states ?? []), ...(pool.regions ?? [])].join(', ') : '';
  return (
    <dl className="divide-y divide-gray-100 rounded-lg border border-gray-200 px-3 text-sm">
      <Fact label="Status">
        <span className="font-medium">{STATUS_LABELS[v.status] ?? v.status}</span>
        {v.pastDue && ['open', 'assigned', 'changes_requested'].includes(v.status) && (
          <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">Past due</span>
        )}
        {v.inPool && <span className="ml-2 rounded-full bg-violet-100 px-2 py-0.5 text-xs text-violet-700">In the area pool</span>}
      </Fact>
      <Fact label="Kind">
        {v.kind === 'recheck' ? 'Recheck' : 'First visit'} · {v.dispatchMode === 'open' ? 'area pool (any agent nearby)' : 'sent to one agent'}
      </Fact>
      <Fact label="Agent">
        {v.agent ? (
          <>
            {v.agent.name ?? 'Agent'} ({v.agent.code})
            {v.agentContact?.phone && (
              <>
                {' · '}
                <a href={`tel:${v.agentContact.phone}`} className="text-primary hover:underline">
                  {v.agentContact.phone}
                </a>
              </>
            )}
            {v.agentContact?.area && <div className="text-xs text-gray-500">{v.agentContact.area}</div>}
          </>
        ) : (
          'Not claimed yet'
        )}
      </Fact>
      {v.dispatchMode === 'open' && <Fact label="Pool area">{area || 'Near the shop'}</Fact>}
      <Fact label="Shop address">{v.expectedLocation?.address ?? null}</Fact>
      <Fact label="Sent">
        {[when(v.createdAt), v.sentBy ? `by ${v.sentBy}` : null].filter(Boolean).join(' ')}
      </Fact>
      {v.agentPickedBy && v.agentPickedBy !== v.sentBy && <Fact label="Agent picked by">{v.agentPickedBy}</Fact>}
      <Fact label="Claimed">
        {v.claimedAt
          ? `${when(v.claimedAt)}${v.claimedFrom?.beyondM ? ` · ${Math.round(v.claimedFrom.beyondM)} m outside the area` : ''}`
          : null}
      </Fact>
      {v.claimExpiresAt && ['assigned', 'changes_requested'].includes(v.status) && v.dispatchMode === 'open' && (
        <Fact label="Claim lapses">{`${when(v.claimExpiresAt)} (back to the pool if no report)`}</Fact>
      )}
      <Fact label="Due by">{v.dueAt ? format(new Date(v.dueAt), 'd MMM yyyy') : 'No due date'}</Fact>
      <Fact label="Report sent">{when(v.submittedAt)}</Fact>
      <Fact label="Visit pay">
        {v.reward ? `${v.reward.currency} ${v.reward.amount.toLocaleString()}${v.reward.isCustom ? ' (set for this visit)' : ' (standard rate)'}` : null}
      </Fact>
      <Fact label="Notes for agent">{v.instructions ? <span className="whitespace-pre-line">{v.instructions}</span> : null}</Fact>
    </dl>
  );
}

export function VisitPanel({ visitRef, onClose, onChanged }: { visitRef: string; onClose: () => void; onChanged: () => void }) {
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
          {v.status === 'submitted' && (
            <p className="text-xs text-gray-500">
              Approving verifies the shop if every check passes. A failed visit doesn’t stop sales on its own: Ops see it
              in the Melonverse admin console and decide whether to pause the shop.
            </p>
          )}
          <VisitFacts v={v} />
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
              </p>
              {typeof r.lat === 'number' && typeof r.lng === 'number' && (
                <VisitMap
                  shop={v.expectedLocation ? { lat: v.expectedLocation.lat, lng: v.expectedLocation.lng, label: v.seller?.name ?? 'Shop pin' } : null}
                  reports={[{ lat: r.lat, lng: r.lng, label: `${v.code}: where the agent reported from`, accuracyM: r.accuracyM ?? null }]}
                />
              )}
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
            <div className="space-y-2 text-sm">
              <p className="text-gray-500">
                {v.status === 'open'
                  ? 'No agent has claimed it yet.'
                  : v.status === 'changes_requested'
                    ? 'Sent back to the agent; waiting for the corrected report.'
                    : 'The agent hasn’t sent the report yet.'}
              </p>
              {(v.expectedLocation || v.claimedFrom) && (
                <VisitMap
                  shop={v.expectedLocation ? { lat: v.expectedLocation.lat, lng: v.expectedLocation.lng, label: v.seller?.name ?? 'Shop pin' } : null}
                  reports={
                    v.claimedFrom
                      ? [{ lat: v.claimedFrom.lat, lng: v.claimedFrom.lng, accuracyM: v.claimedFrom.accuracyM ?? null, label: 'Where the agent claimed it' }]
                      : []
                  }
                />
              )}
            </div>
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

/** The visit under way, shown inline on the retailer page */
export function OpenVisitCard({ visitRef, onOpen }: { visitRef: string; onOpen: () => void }) {
  const [v, setV] = useState<VisitDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    sellerVisitsApi
      .visit(visitRef)
      .then(setV)
      .catch((e) => setError((e as Error).message));
  }, [visitRef]);
  return (
    <section className="space-y-3 rounded-lg border border-violet-200 bg-violet-50/40 p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase text-gray-600">Visit under way · {visitRef}</h2>
        <Button size="sm" variant="secondary" onClick={onOpen}>
          {v?.status === 'submitted' ? 'Judge the report' : 'Open visit'}
        </Button>
      </div>
      {v ? <VisitFacts v={v} /> : <p className="text-sm text-gray-500">{error ?? 'Loading…'}</p>}
    </section>
  );
}
