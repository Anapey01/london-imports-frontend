/**
 * London's Imports - Reset Password Confirm
 * Confirm new password with token
 */
'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { authAPI } from '@/lib/api';
import Link from 'next/link';
import { useToast } from '@/components/Toast';
import { Check } from 'lucide-react';
import AdminAuthShell from '@/components/admin/AdminAuthShell';
import { fieldClass, labelClass, primaryButton } from '@/components/checkout/CheckoutStep';

function ResetPasswordForm() {
    const { showToast } = useToast();
    const searchParams = useSearchParams();

    const uid = searchParams.get('uid');
    const token = searchParams.get('token');

    const [formData, setFormData] = useState({
        new_password: '',
        confirm_password: ''
    });
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!uid || !token) {
            setError('Invalid reset link. Missing required parameters.');
        }
    }, [uid, token]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (formData.new_password !== formData.confirm_password) {
            setError('Passwords do not match');
            return;
        }

        if (!uid || !token) {
            setError('Invalid link parameters');
            return;
        }

        setLoading(true);

        // Yield to browser to paint loading spinner (fixes INP)
        await new Promise(resolve => setTimeout(resolve, 10));

        try {
            await authAPI.confirmPasswordReset({
                uid,
                token,
                new_password: formData.new_password,
                confirm_password: formData.confirm_password
            });
            setSuccess(true);
            showToast('Password reset successfully!', 'success');
        } catch (err: unknown) {
            setError((err as { response?: { data?: { error?: string } } }).response?.data?.error || 'Failed to reset password. Link may be expired.');
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div>
                <div className="w-12 h-12 mb-4 rounded-full bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center">
                    <Check className="w-6 h-6 text-emerald-700" />
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                    Your password has been changed. You can now sign in with your new password.
                </p>
                <Link href="/admin/login" className={`${primaryButton} w-full mt-6 inline-flex items-center justify-center`}>
                    Go to sign in
                </Link>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
                <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-sm text-red-700 dark:text-red-300">
                    {error}
                </div>
            )}

            <div>
                <label htmlFor="new-password" className={labelClass}>New password</label>
                <input
                    id="new-password"
                    type="password"
                    value={formData.new_password}
                    onChange={(e) => setFormData({ ...formData, new_password: e.target.value })}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className={fieldClass}
                />
                <p className="mt-1 text-xs text-slate-500">At least 8 characters</p>
            </div>

            <div>
                <label htmlFor="confirm-password" className={labelClass}>Type it again</label>
                <input
                    id="confirm-password"
                    type="password"
                    value={formData.confirm_password}
                    onChange={(e) => setFormData({ ...formData, confirm_password: e.target.value })}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className={fieldClass}
                />
            </div>

            <button
                type="submit"
                disabled={loading || !!error} // Disable if error (like missing token)
                className={`${primaryButton} w-full`}
            >
                {loading ? 'Saving…' : 'Save new password'}
            </button>
        </form>
    );
}

export default function ResetPasswordPage() {
    return (
        <AdminAuthShell
            title="Set a new password"
            footer={
                <Link href="/admin/login" className="text-sky-800 dark:text-sky-400 hover:underline">
                    ‹ Back to sign in
                </Link>
            }
        >
            <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
                <ResetPasswordForm />
            </Suspense>
        </AdminAuthShell>
    );
}
