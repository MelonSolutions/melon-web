'use client';

import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageHeader } from '@/components/layouts/PageHeader';
import { Button } from '@/components/ui/Button';
import { useAuthContext } from '@/context/AuthContext';
import { isMelonPlatformUser } from '@/lib/melon-admin';
import { getOrganizations } from '@/lib/api/kyc';
import { getUsageHistory, UsageMonth } from '@/lib/api/usage';
import { SUPPORT_EMAIL } from '@/lib/contact';
import {
  MAX_CUSTOM_MONTHS,
  PERIOD_OPTIONS,
  PeriodId,
  currentMonth,
  previousRange,
  rangeLabel,
  resolvePeriod,
  toIndex,
  toMonth,
} from '@/lib/usage-periods';

const METRICS: { key: keyof Omit<UsageMonth, 'month'>; label: string; hint: string }[] = [
  { key: 'requests', label: 'Verification requests', hint: 'Requests created' },
  { key: 'addresses', label: 'Addresses', hint: 'Addresses on those requests' },
  { key: 'visited', label: 'Addresses visited', hint: 'Field agent reports submitted' },
  { key: 'apiCalls', label: 'API calls', hint: 'Live API requests' },
];

const monthLabel = (month: string, style: 'short' | 'long' = 'short') =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-GB', {
    month: style,
    year: style === 'long' ? 'numeric' : '2-digit',
    timeZone: 'UTC',
  });

const fmt = (n: number) => n.toLocaleString('en-GB');

export default function UsagePage() {
  const { user, organization } = useAuthContext();
  const isMelon = isMelonPlatformUser(user, organization);

  const [orgs, setOrgs] = useState<{ id: string; name: string }[]>([]);
  const ownOrgId = user?.organizationId ?? '';
  // '' = the signed-in user's own organization (what core defaults to)
  const [orgId, setOrgId] = useState('');
  const [months, setMonths] = useState<UsageMonth[] | null>(null);
  const thisMonth = currentMonth();
  const [period, setPeriod] = useState<PeriodId>('this-month');
  const [custom, setCustom] = useState({ from: toMonth(toIndex(thisMonth) - 2), to: thisMonth });

  const selected = useMemo(() => resolvePeriod(period, custom), [period, custom]);
  const prior = previousRange(selected);
  // One request covers the period, the period before it, and 12 months of chart context
  const fetchFrom = toMonth(Math.min(prior.start, selected.end - 11));
  const fetchTo = toMonth(selected.end);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!isMelon) return;
    getOrganizations(true)
      .then((list) =>
        setOrgs((list || []).map((o: { id?: string; _id?: string; name: string }) => ({ id: String(o.id ?? o._id), name: o.name })))
      )
      .catch(() => setOrgs([]));
  }, [isMelon]);

  useEffect(() => {
    let cancelled = false;
    getUsageHistory({ from: fetchFrom, to: fetchTo, organizationId: orgId || undefined })
      .then((res) => {
        if (cancelled) return;
        setMonths(res.months);
        setError('');
      })
      .catch((err) => {
        if (cancelled) return;
        setMonths(null);
        setError(err instanceof Error ? err.message : 'Could not load usage.');
      });
    return () => {
      cancelled = true;
    };
  }, [orgId, reload, fetchFrom, fetchTo]);

  const ownName = organization?.name ?? user?.organizationName ?? 'your organization';
  const orgName = (orgId && orgs.find((o) => o.id === orgId)?.name) || ownName;
  // Own organization first, then the rest alphabetically; each listed once
  const orgOptions = useMemo(() => {
    const others = orgs.filter((o) => o.id !== ownOrgId).sort((a, b) => a.name.localeCompare(b.name));
    return [{ id: '', name: ownName }, ...others];
  }, [orgs, ownOrgId, ownName]);
  const inRange = (month: string, r: { start: number; end: number }) => {
    const i = toIndex(month);
    return i >= r.start && i <= r.end;
  };
  const periodMonths = useMemo(() => (months ?? []).filter((m) => inRange(m.month, selected)), [months, selected]);
  const sum = (list: UsageMonth[]) =>
    METRICS.reduce(
      (acc, metric) => ({ ...acc, [metric.key]: list.reduce((n, m) => n + m[metric.key], 0) }),
      {} as Record<(typeof METRICS)[number]['key'], number>
    );
  const totals = months ? sum(periodMonths) : null;
  const priorTotals = months ? sum(months.filter((m) => inRange(m.month, prior))) : null;
  const chartMonths = useMemo(
    () => (months ?? []).filter((m) => toIndex(m.month) > selected.end - 12),
    [months, selected.end]
  );
  const newestFirst = useMemo(() => [...periodMonths].reverse(), [periodMonths]);
  const periodText = rangeLabel(selected);
  const isPartial = selected.end === toIndex(thisMonth);

  const downloadCsv = () => {
    if (!months || !totals) return;
    const rows = [
      ['Month', ...METRICS.map((m) => m.label)],
      ...periodMonths.map((m) => [m.month, ...METRICS.map((metric) => String(m[metric.key]))]),
      ['Total', ...METRICS.map((metric) => String(totals[metric.key]))],
    ];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `melon-usage-${orgName.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${toMonth(selected.start)}-to-${toMonth(selected.end)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Usage"
        description={`What ${orgName} has used. Live data only; sandbox requests aren't counted.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isMelon && (
              <select
                value={orgId}
                onChange={(e) => {
                  setMonths(null);
                  setOrgId(e.target.value);
                }}
                aria-label="Organization"
                className="h-9 px-3 pr-8 text-sm border border-gray-300 rounded-lg bg-surface text-gray-900 w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              >
                {orgOptions.map((o) => (
                  <option key={o.id || 'own'} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            )}
            <Button variant="secondary" size="sm" onClick={downloadCsv} disabled={!months}>
              <Download className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Download CSV
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Period">
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as PeriodId)}
          aria-label="Period"
          className="h-9 px-3 pr-8 text-sm border border-gray-300 rounded-lg bg-surface text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        >
          {PERIOD_OPTIONS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        {period === 'custom' && (
          <>
            <input
              type="month"
              aria-label="From month"
              value={custom.from}
              max={custom.to}
              onChange={(e) => e.target.value && setCustom((c) => ({ ...c, from: e.target.value }))}
              className="h-9 px-3 text-sm border border-gray-300 rounded-lg bg-surface text-gray-900"
            />
            <span className="text-sm text-gray-500">to</span>
            <input
              type="month"
              aria-label="To month"
              value={custom.to}
              min={custom.from}
              max={thisMonth}
              onChange={(e) => e.target.value && setCustom((c) => ({ ...c, to: e.target.value }))}
              className="h-9 px-3 text-sm border border-gray-300 rounded-lg bg-surface text-gray-900"
            />
            {toIndex(custom.to) - toIndex(custom.from) + 1 > MAX_CUSTOM_MONTHS && (
              <span className="text-xs text-amber-700">Showing the last {MAX_CUSTOM_MONTHS} months of that range.</span>
            )}
          </>
        )}
      </div>

      {error ? (
        <div className="rounded-xl border border-gray-200 bg-surface p-8 text-center">
          <p className="text-sm text-gray-700 mb-4">Couldn&apos;t load usage. {error}</p>
          <Button variant="secondary" size="sm" onClick={() => setReload((n) => n + 1)}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          <section aria-label="Selected period">
            <h2 className="text-sm font-medium text-gray-500 mb-3">
              {periodText}
              {isPartial && ' so far'}
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {METRICS.map((metric) => (
                <div key={metric.key} className="rounded-xl border border-gray-200 bg-surface p-4">
                  <p className="text-xs font-medium text-gray-500">{metric.label}</p>
                  <p className="mt-1 text-2xl font-semibold text-gray-900 tabular-nums">
                    {totals ? fmt(totals[metric.key]) : <span className="inline-block h-7 w-12 rounded bg-gray-100 animate-pulse" />}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {priorTotals ? `${fmt(priorTotals[metric.key])} in ${rangeLabel(prior)}` : metric.hint}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-gray-200 bg-surface p-4 sm:p-6">
            <h2 className="text-base font-semibold text-gray-900">Requests and visits per month</h2>
            <p className="text-xs text-gray-500">12 months to {monthLabel(toMonth(selected.end), 'long')}; the selected period is highlighted.</p>
            <div className="mt-4 h-56">
              {months ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartMonths} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                    <XAxis dataKey="month" tickFormatter={(m) => monthLabel(m)} tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                    <Tooltip
                      labelFormatter={(m) => monthLabel(String(m), 'long')}
                      formatter={(v, name) => [fmt(Number(v)), name === 'requests' ? 'Requests' : 'Addresses visited']}
                      cursor={{ fill: 'var(--chart-grid)' }}
                    />
                    <Bar dataKey="requests" fill="rgb(var(--primary))" radius={[3, 3, 0, 0]}>
                      {chartMonths.map((m) => (
                        <Cell key={m.month} fillOpacity={inRange(m.month, selected) ? 1 : 0.3} />
                      ))}
                    </Bar>
                    <Bar dataKey="visited" fill="rgb(var(--green-500))" radius={[3, 3, 0, 0]}>
                      {chartMonths.map((m) => (
                        <Cell key={m.month} fillOpacity={inRange(m.month, selected) ? 1 : 0.3} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full rounded-lg bg-gray-100 animate-pulse" />
              )}
            </div>
            <div className="mt-3 flex gap-4 text-xs text-gray-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-primary" aria-hidden="true" /> Requests
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-green-500" aria-hidden="true" /> Addresses visited
              </span>
            </div>
          </section>

          <section className="rounded-xl border border-gray-200 bg-surface overflow-hidden">
            <h2 className="px-4 sm:px-6 py-4 text-base font-semibold text-gray-900 border-b border-gray-200">
              By month · {periodText}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    <th className="px-4 sm:px-6 py-3">Month</th>
                    {METRICS.map((m) => (
                      <th key={m.key} className="px-4 py-3 text-right whitespace-nowrap">
                        {m.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {newestFirst.map((m) => (
                    <tr key={m.month}>
                      <td className="px-4 sm:px-6 py-3 text-gray-900 whitespace-nowrap">{monthLabel(m.month, 'long')}</td>
                      {METRICS.map((metric) => (
                        <td key={metric.key} className="px-4 py-3 text-right tabular-nums text-gray-700">
                          {fmt(m[metric.key])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                {totals && periodMonths.length > 1 && (
                  <tfoot>
                    <tr className="border-t border-gray-200 font-semibold">
                      <td className="px-4 sm:px-6 py-3 text-gray-900">Total</td>
                      {METRICS.map((metric) => (
                        <td key={metric.key} className="px-4 py-3 text-right tabular-nums text-gray-900">
                          {fmt(totals[metric.key])}
                        </td>
                      ))}
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </section>

          <p className="text-sm text-gray-500">
            Your platform subscription is billed monthly by the Melon team. Questions about an invoice? Email{' '}
            <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Billing question')}`} className="font-medium text-primary hover:underline">
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </>
      )}
    </div>
  );
}
