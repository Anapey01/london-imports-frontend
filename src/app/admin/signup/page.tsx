/**
 * London's Imports - Admin Signup
 * Secure registration for new administrators
 */
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authAPI } from '@/lib/api';
import Link from 'next/link';
import { useToast } from '@/components/Toast';
import AdminAuthShell from '@/components/admin/AdminAuthShell';
import { fieldClass, labelClass, primaryButton } from '@/components/checkout/CheckoutStep';

export default function AdminSignupPage() {
    const { showToast } = useToast();
    const router = useRouter();

    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        password_confirm: '',
        secret_key: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.password_confirm) {
            setError('Passwords do not match');
            return;
        }

        setLoading(true);

        try {
            await authAPI.registerAdmin(formData);
            showToast('Admin account created! Please login.', 'success');
            router.push('/admin/login');
        } catch (err: unknown) {
            const errorRes = err as { response?: { status?: number; data?: { detail?: string; message?: string } } };
            // Check for specific error messages from backend
            if (errorRes.response?.status === 403) {
                setError('Invalid secret key. Authorization required.');
            } else {
                setError(errorRes.response?.data?.detail || errorRes.response?.data?.message || 'Registration failed');
            }
            setLoading(false);
        }
    };

    return (
        <AdminAuthShell
            title="Create an admin account"
            sub="You need the secret key from the shop owner."
            footer={
                <Link href="/admin/login" className="text-sky-800 dark:text-sky-400 hover:underline">
                    Already have an account? Sign in
                </Link>
            }
        >
            {error && (
                <div role="alert" className="mb-5 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-sm text-red-700 dark:text-red-300">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label htmlFor="su-username" className={labelClass}>Username</label>
                    <input
                        id="su-username"
                        type="text"
                        value={formData.username}
                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                        required
                        autoComplete="username"
                        className={fieldClass}
                    />
                </div>
                <div>
                    <label htmlFor="su-email" className={labelClass}>Email</label>
                    <input
                        id="su-email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        required
                        autoComplete="email"
                        className={fieldClass}
                    />
                </div>
                <div>
                    <label htmlFor="su-password" className={labelClass}>Password</label>
                    <input
                        id="su-password"
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        required
                        autoComplete="new-password"
                        className={fieldClass}
                    />
                    <p className="mt-1 text-xs text-slate-500">At least 8 characters</p>
                </div>
                <div>
                    <label htmlFor="su-password2" className={labelClass}>Type the password again</label>
                    <input
                        id="su-password2"
                        type="password"
                        value={formData.password_confirm}
                        onChange={(e) => setFormData({ ...formData, password_confirm: e.target.value })}
                        required
                        autoComplete="new-password"
                        className={fieldClass}
                    />
                </div>
                <div>
                    <label htmlFor="su-secret" className={labelClass}>Secret key</label>
                    <input
                        id="su-secret"
                        type="password"
                        value={formData.secret_key}
                        onChange={(e) => setFormData({ ...formData, secret_key: e.target.value })}
                        required
                        autoComplete="off"
                        className={fieldClass}
                    />
                </div>

                <button type="submit" disabled={loading} className={`${primaryButton} w-full mt-2`}>
                    {loading ? 'Creating account…' : 'Create account'}
                </button>
            </form>
        </AdminAuthShell>
    );
}
