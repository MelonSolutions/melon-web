'use client';

import { useState } from 'react';
import { Upload, Trash2, ShieldAlert, AlertTriangle } from 'lucide-react';
import { KYCUser, UpdateKYCUserRequest, RejectionCode, REJECTION_CODE_LABELS, getStatusDisplayName } from '@/types/kyc';
import {
    requestAddresses,
    groupedRejectionOptions,
    AGENT_FAULT_CODES,
    CUSTOMER_FAULT_CODES,
    RequestAddress,
} from '@/lib/kyc-reject';
import { updateKYCUser, ApiError, uploadDocument, uploadImageToCloudinary } from '@/lib/api/kyc';
import { useToast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Image from 'next/image';

const CATEGORY_OPTIONS = groupedRejectionOptions();

const effectText = (address: RequestAddress): string => {
    switch (address.effect) {
        case 'unclaimed':
            return 'Not claimed yet. It will be closed; no agent is affected.';
        case 'in_field':
            return "An agent has claimed it and may be on the way. It will be closed and the agent won't be paid.";
        case 'submitted':
            return "The agent has submitted a report. It will be rejected and the agent won't be paid. If the visit was done properly, choose Not Approved on this address instead.";
        default:
            return `${address.status ? getStatusDisplayName(address.status) : 'Decided'}. Keeps its decision.`;
    }
};

const effectTone: Record<RequestAddress['effect'], string> = {
    unclaimed: 'text-gray-600',
    in_field: 'text-amber-700',
    submitted: 'text-error',
    keeps_decision: 'text-gray-500',
};

interface RejectKYCModalProps {
    user: KYCUser;
    onClose: () => void;
    onSuccess: () => void;
    /** Set when nobody has claimed the request: offers Close as duplicate instead */
    onCloseAsDuplicate?: () => void;
}

export function RejectKYCModal({ user, onClose, onSuccess, onCloseAsDuplicate }: RejectKYCModalProps) {
    const { addToast } = useToast();
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);

    const [code, setCode] = useState<RejectionCode | ''>('');
    const [reason, setReason] = useState('');
    // Until the user types their own reason, it follows the chosen category
    const [reasonEdited, setReasonEdited] = useState(false);

    const addresses = requestAddresses(user);
    const closing = addresses.filter((a) => a.effect !== 'keeps_decision');
    const agentsAffected = addresses.some((a) => a.effect === 'in_field' || a.effect === 'submitted');
    const isAgentFault = !!code && AGENT_FAULT_CODES.includes(code);
    const isCustomerFault = !!code && CUSTOMER_FAULT_CODES.includes(code);

    const handleCategoryChange = (value: RejectionCode | '') => {
        setCode(value);
        if (!reasonEdited) setReason(value ? REJECTION_CODE_LABELS[value] : '');
    };
    const [note, setNote] = useState('');
    const [evidenceFiles, setEvidenceFiles] = useState<{ url: string; tag?: string; }[]>([]);

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            setUploading(true);
            const url = await uploadImageToCloudinary(file);
            setEvidenceFiles(prev => [...prev, { url, tag: file.name }]);

            addToast({
                type: 'success',
                title: 'Upload Successful',
                message: 'Evidence image added.',
            });
        } catch (error: any) {
            addToast({
                type: 'error',
                title: 'Upload Failed',
                message: error.message || 'Failed to upload image.',
            });
        } finally {
            setUploading(false);
            if (e.target) {
                e.target.value = '';
            }
        }
    };

    const removeEvidence = (index: number) => {
        setEvidenceFiles(prev => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user.id && !user._id) return;
        if (!code) {
            addToast({
                type: 'error',
                title: 'Validation Error',
                message: 'Pick a rejection category.',
            });
            return;
        }

        if (!reason.trim()) {
            addToast({
                type: 'error',
                title: 'Validation Error',
                message: 'Give a short reason.',
            });
            return;
        }

        if (!note.trim()) {
            addToast({
                type: 'error',
                title: 'Validation Error',
                message: 'Add details explaining the rejection.',
            });
            return;
        }

        try {
            setLoading(true);

            const payload: UpdateKYCUserRequest = {
                status: 'REJECTED',
                rejectionCode: code,
                rejectionReason: reason,
                rejectionNote: note,
                rejectionEvidence: evidenceFiles
            };

            await updateKYCUser((user.id || user._id)!, payload);

            addToast({
                type: 'success',
                title: 'Request rejected',
                message:
                    closing.length > 0
                        ? `${closing.length} open address${closing.length === 1 ? '' : 'es'} closed.`
                        : 'The request is marked Rejected.',
            });

            onSuccess();
            onClose();
        } catch (error) {
            addToast({
                type: 'error',
                title: 'Could not reject the request',
                message: error instanceof ApiError ? error.message : 'Something went wrong. Try again.',
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-full max-h-[90vh]">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-error-light/10">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-error-light/30 rounded-lg">
                        <ShieldAlert className="w-5 h-5 text-error" />
                    </div>
                    <div>
                        <h3 className="text-xl font-semibold text-error">Reject request</h3>
                        <p className="text-sm text-gray-600 mt-0.5">
                            {user.firstName} {user.lastName}
                        </p>
                    </div>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
                <div className="space-y-4">
                    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                        <p className="text-sm font-medium text-gray-900 mb-2">What this does</p>
                        <ul className="space-y-2">
                            {addresses.map((address) => (
                                <li key={address.index} className="text-sm">
                                    <span className="font-medium text-gray-900">{address.label}: </span>
                                    <span className={effectTone[address.effect]}>{effectText(address)}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <Select
                        label="Category"
                        options={CATEGORY_OPTIONS}
                        value={code}
                        onChange={(e) => handleCategoryChange(e.target.value as RejectionCode | '')}
                        helperText={isAgentFault ? "Use this when the agent's work was wrong." : undefined}
                        required
                        autoFocus
                    />

                    {code === 'DUPLICATE_REQUEST' && onCloseAsDuplicate && (
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
                            <p className="flex-1">
                                Nobody has claimed this request yet. Close it as a duplicate instead: it isn&rsquo;t
                                recorded as a rejection.
                            </p>
                            <Button type="button" variant="secondary" size="sm" onClick={onCloseAsDuplicate}>
                                Close as duplicate
                            </Button>
                        </div>
                    )}

                    {isCustomerFault && agentsAffected && (
                        <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                            <p>
                                The customer, not the agent, is the reason. Rejecting means the agent isn&rsquo;t paid.
                                Where the agent has already visited and submitted, choose <strong>Not Approved</strong> on
                                that address instead, so they are paid for the visit.
                            </p>
                        </div>
                    )}

                    <Input
                        label="Reason"
                        placeholder="A short summary"
                        value={reason}
                        onChange={(e) => {
                            setReason(e.target.value);
                            setReasonEdited(true);
                        }}
                        helperText="The agent sees this in their app."
                        required
                    />

                    <div className="space-y-1.5">
                        <label className="block text-sm font-medium text-gray-900">
                            Details <span className="text-error">*</span>
                        </label>
                        <textarea
                            className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm transition-all placeholder:text-gray-400 focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/10 min-h-[120px] resize-y"
                            placeholder="What went wrong, e.g. calls to the customer, what the photos show"
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            required
                        />
                        <p className="text-sm text-gray-500">The agent sees these details too.</p>
                    </div>

                    <div className="space-y-3">
                        <label className="block text-sm font-medium text-gray-900">
                            Evidence images (optional)
                        </label>
                        <p className="text-sm text-gray-500 -mt-1">The agent sees these too.</p>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                            {evidenceFiles.map((file, index) => (
                                <div key={index} className="relative group rounded-lg overflow-hidden border border-gray-200 aspect-video">
                                    <Image
                                        src={file.url}
                                        alt={`Evidence ${index + 1}`}
                                        fill
                                        className="object-cover"
                                    />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-2">
                                        <button
                                            type="button"
                                            onClick={() => removeEvidence(index)}
                                            className="p-1.5 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                                            title="Remove image"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                        {file.tag && (
                                            <span className="text-white text-xs truncate w-full text-center mt-2 bg-black/50 px-1 rounded">
                                                {file.tag}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}

                            <label className="relative flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary-500 hover:bg-primary-50/50 transition-colors cursor-pointer aspect-video">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleFileUpload}
                                    className="hidden"
                                    disabled={uploading}
                                />
                                {uploading ? (
                                    <div className="flex flex-col items-center">
                                        <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mb-2" />
                                        <span className="text-xs text-primary-600 font-medium">Uploading...</span>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center text-gray-500">
                                        <Upload className="w-6 h-6 mb-2" />
                                        <span className="text-xs font-medium text-center">Add Image</span>
                                    </div>
                                )}
                            </label>
                        </div>

                    </div>
                </div>
            </form>

            <div className="p-6 border-t border-gray-200 bg-gray-50 flex items-center justify-between gap-3">
                <span className="text-xs text-gray-500">
                    {closing.length > 0
                        ? `Closes ${closing.length} open address${closing.length === 1 ? '' : 'es'}. This can't be undone.`
                        : "Marks the request Rejected. This can't be undone."}
                </span>
                <div className="flex gap-3">
                    <Button variant="secondary" onClick={onClose} disabled={loading || uploading}>
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        variant="danger"
                        onClick={handleSubmit}
                        loading={loading}
                        disabled={uploading}
                    >
                        Reject request
                    </Button>
                </div>
            </div>
        </div>
    );
}
