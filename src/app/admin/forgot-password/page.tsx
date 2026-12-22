/**
 * London's Imports - Forgot Password
 * Request password reset
 */
'use client';

import { useState } from 'react';
import { authAPI } from '@/lib/api';
import Link from 'next/link';
import { Check } from 'lucide-react';
import AdminAuthShell from '@/components/admin/AdminAuthShell';
import { fieldClass, labelClass, primaryButton } from '@/components/checkout/CheckoutStep';

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [message, setMessage] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatus('loading');
        setMessage('');

        // Yield to browser to paint loading spinner (fixes INP)
        await new Promise(resolve => setTimeout(resolve, 10));

        try {
            await authAPI.requestPasswordReset({ email });
            setStatus('success');
            setMessage('If an account exists with this email, a reset link has been sent. Please check your inbox.');
        } catch {
            setStatus('error');
            setMessage('Failed to process request. Please try again.');
        }
    };

    return (
        <AdminAuthShell
            title="Reset your password"
            sub="Enter your email and we'll send you a link to set a new password."
            footer={
                <Link href="/admin/login" className="text-sky-800 dark:text-sky-400 hover:underline">
                    ‹ Back to sign in
                </Link>
            }
        >
            {status === 'success' ? (
                <div>
                    <div className="w-12 h-12 mb-4 rounded-full bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center">
                        <Check className="w-6 h-6 text-emerald-700" />
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{message}</p>
                    <Link href="/admin/login" className={`${primaryButton} w-full mt-6 inline-flex items-center justify-center`}>
                        Back to sign in
                    </Link>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                    {status === 'error' && (
                        <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-sm text-red-700 dark:text-red-300">
                            {message}
                        </div>
                    )}
                    <div>
                        <label htmlFor="reset-email" className={labelClass}>Email</label>
                        <input
                            id="reset-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            autoComplete="email"
                            className={fieldClass}
                        />
                    </div>
                    <button type="submit" disabled={status === 'loading'} className={`${primaryButton} w-full`}>
                        {status === 'loading' ? 'Sending…' : 'Send reset link'}
                    </button>
                </form>
            )}
        </AdminAuthShell>
    );
}
