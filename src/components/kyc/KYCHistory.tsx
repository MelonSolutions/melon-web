'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { getKYCHistory } from '@/lib/api/kyc';
import { KYCHistory as KYCHistoryData } from '@/types/kyc';
import { historyActorLabel, historyLines, historyScopeLabel } from '@/lib/kyc-history';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';

// The day core started recording history; earlier changes were never logged
const RECORDED_FROM = '26 December 2026';

interface KYCHistoryProps {
  kycId: string;
  /** Changes whenever the request does (e.g. its updatedAt), to reload after a decision */
  refreshKey?: string;
}

/**
 * Every recorded change to a request, newest first, with who made it. This is
 * the record to check in a payout dispute; the Timeline card is only a summary
 * built from the request's dates.
 */
export function KYCHistory({ kycId, refreshKey }: KYCHistoryProps) {
  const [data, setData] = useState<KYCHistoryData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getKYCHistory(kycId)
      .then((res) => {
        if (cancelled) return;
        setData({ logs: Array.isArray(res?.logs) ? res.logs : [], agentNames: res?.agentNames || {} });
        setFailed(false);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [kycId, refreshKey]);

  const items = data
    ? [...data.logs]
        .reverse()
        .map((item) => ({ item, lines: historyLines(item, data.agentNames) }))
        .filter(({ lines }) => lines.length > 0)
    : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Change history</CardTitle>
        <p className="text-sm text-gray-500 mt-1">
          Every status, agent and decision change on this request, and who made it.
        </p>
      </CardHeader>
      <CardContent>
        {failed && !data ? (
          <p className="text-sm text-gray-500">Change history couldn&rsquo;t be loaded. Refresh the page to try again.</p>
        ) : !data ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading change history">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-10 rounded bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-gray-500">No changes recorded yet.</p>
        ) : (
          <ol className="space-y-4">
            {items.map(({ item, lines }) => {
              const scope = historyScopeLabel(item);
              return (
                <li key={item.id} className="flex gap-3">
                  <div className="w-2 h-2 mt-2 rounded-full bg-gray-400 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    {scope && <div className="text-xs font-medium text-gray-500">{scope}</div>}
                    {lines.map((line, i) => (
                      <div key={i} className="text-sm text-gray-900 break-words">
                        {line}
                      </div>
                    ))}
                    <div className="text-xs text-gray-500 mt-0.5">
                      <time dateTime={item.at}>{format(new Date(item.at), 'PPp')}</time> · {historyActorLabel(item)}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        {data && (
          <p className="text-xs text-gray-400 mt-4">
            Changes are recorded from {RECORDED_FROM}. Anything earlier appears only in the Timeline.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
