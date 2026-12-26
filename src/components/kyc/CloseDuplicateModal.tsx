'use client';

import { useState } from 'react';
import { Copy } from 'lucide-react';
import { KYCUser } from '@/types/kyc';
import { closeKYCAsDuplicate, ApiError } from '@/lib/api/kyc';
import { parseRequestId } from '@/lib/kyc-duplicate';
import { useToast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import Input from '@/components/ui/Input';

interface CloseDuplicateModalProps {
  user: KYCUser;
  onClose: () => void;
  /** Called after the request is closed (it no longer exists in the list) */
  onClosed: () => void;
}

/**
 * Housekeeping for a request sent twice. Only offered while no agent has
 * claimed it (see canCloseAsDuplicate), so no agent is affected.
 */
export function CloseDuplicateModal({ user, onClose, onClosed }: CloseDuplicateModalProps) {
  const { addToast } = useToast();
  const [original, setOriginal] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const selfId = user._id || user.id || '';
  const originalId = original.trim() ? parseRequestId(original) : null;
  const originalError =
    original.trim() && !originalId
      ? 'Paste the original request’s link or ID.'
      : originalId && originalId === selfId.toLowerCase()
        ? 'That’s this request. Paste the one you’re keeping.'
        : undefined;

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (originalError) return;
    setSaving(true);
    try {
      await closeKYCAsDuplicate(selfId, {
        ...(originalId && { duplicateOf: originalId }),
        ...(note.trim() && { note: note.trim() }),
      });
      addToast({
        type: 'success',
        title: 'Closed as a duplicate',
        message: `${user.firstName} ${user.lastName}’s duplicate request was closed. No agent was affected.`,
      });
      onClose();
      onClosed();
    } catch (error) {
      addToast({
        type: 'error',
        title: 'Couldn’t close the request',
        message: error instanceof ApiError ? error.message : 'Something went wrong. Try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col h-full max-h-[90vh]">
      <div className="flex items-center gap-3 p-6 border-b border-gray-200">
        <div className="p-2 bg-gray-100 rounded-lg">
          <Copy className="w-5 h-5 text-gray-700" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-xl font-semibold text-gray-900">Close as duplicate</h3>
          <p className="text-sm text-gray-600 mt-0.5">
            {user.firstName} {user.lastName}
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="flex-1 overflow-y-auto p-6 space-y-5">
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700 space-y-1">
          <p className="font-medium text-gray-900">What this does</p>
          <p>No agent has claimed this request yet, so no agent is affected and nobody is told it was rejected.</p>
          <p>It leaves your KYC list and the agent app, and the change history records that it was a duplicate.</p>
        </div>

        <Input
          label="Original request (optional)"
          placeholder="Paste the link or ID of the request you’re keeping"
          value={original}
          onChange={(e) => setOriginal(e.target.value)}
          error={originalError}
          helperText={originalError ? undefined : 'Links the two, so you can find the one you kept.'}
        />

        <Input
          label="Note (optional)"
          placeholder="e.g. Sent twice from the loan system"
          value={note}
          maxLength={300}
          onChange={(e) => setNote(e.target.value)}
        />
      </form>

      <div className="p-6 border-t border-gray-200 bg-gray-50 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" onClick={() => submit()} loading={saving} disabled={!!originalError}>
          Close as duplicate
        </Button>
      </div>
    </div>
  );
}
