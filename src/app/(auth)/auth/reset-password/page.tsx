'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle, Eye, EyeOff, Lock, XCircle } from 'lucide-react';
import { apiClient } from '@/lib/api/auth';
import { cn } from '@/lib/utils';

// Mirrors melon-core's ResetPasswordDto: 8+ characters with a lowercase, uppercase and number
const RULES = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'A lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'An uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'A number', test: (p: string) => /\d/.test(p) },
];

function ResetPasswordForm() {
  const token = useSearchParams().get('token');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  if (!token) {
    return (
      <div className="space-y-6 text-center">
        <XCircle className="w-12 h-12 text-red-600 mx-auto" aria-hidden="true" />
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">This link is incomplete</h1>
          <p className="text-sm text-gray-600">
            Open the link from your reset email again, or request a new one.
          </p>
        </div>
        <Link href="/auth/forgot-password" className="inline-block text-sm font-medium text-primary hover:underline">
          Request a new link
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="space-y-6 text-center">
        <CheckCircle className="w-12 h-12 text-green-600 mx-auto" aria-hidden="true" />
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">Password updated</h1>
          <p className="text-sm text-gray-600">Sign in with your new password.</p>
        </div>
        <Link
          href="/login"
          className="inline-block w-full bg-primary hover:bg-primary-hover text-white py-2.5 px-4 rounded-lg font-medium text-sm transition-colors"
        >
          Go to sign in
        </Link>
      </div>
    );
  }

  const meetsRules = RULES.every((rule) => rule.test(password));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetsRules) {
      setError('Your new password doesn’t meet the requirements below.');
      return;
    }
    if (password !== confirm) {
      setError('The two passwords don’t match.');
      return;
    }

    setIsLoading(true);
    setError('');
    try {
      await apiClient.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      setError(
        /invalid|expired/i.test(message)
          ? 'This reset link has expired or was already used. Request a new one.'
          : message || 'Could not update your password. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-semibold text-gray-900 mb-2">Set a new password</h1>
        <p className="text-sm text-gray-600">Choose a password you don&apos;t use anywhere else.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3" role="alert">
            <p className="text-red-600 text-sm">{error}</p>
            {/expired/.test(error) && (
              <Link href="/auth/forgot-password" className="mt-1 inline-block text-sm font-medium text-red-700 underline">
                Request a new link
              </Link>
            )}
          </div>
        )}

        <div>
          <label htmlFor="new-password" className="block text-sm font-medium text-gray-700 mb-1.5">
            New password
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" aria-hidden="true" />
            <input
              type={showPassword ? 'text' : 'password'}
              id="new-password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-9 pr-10 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 inline-flex items-center justify-center text-gray-400 hover:text-gray-600"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
            {RULES.map((rule) => {
              const ok = rule.test(password);
              return (
                <li key={rule.label} className={cn('text-xs flex items-center gap-1.5', ok ? 'text-green-700' : 'text-gray-500')}>
                  <span className={cn('h-1.5 w-1.5 rounded-full', ok ? 'bg-green-600' : 'bg-gray-300')} aria-hidden="true" />
                  {rule.label}
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <label htmlFor="confirm-password" className="block text-sm font-medium text-gray-700 mb-1.5">
            Confirm new password
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" aria-hidden="true" />
            <input
              type={showPassword ? 'text' : 'password'}
              id="confirm-password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-primary hover:bg-primary-hover text-white py-2.5 px-4 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Saving…' : 'Update password'}
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
