/**
 * London's Imports - Admin Login Page
 * Dedicated login portal for administrators
 */
'use client';

import React, { useState, useRef, startTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import Link from 'next/link';
import { Eye, EyeOff, Lock } from 'lucide-react';
import AdminAuthShell from '@/components/admin/AdminAuthShell';
import { fieldClass, labelClass, primaryButton } from '@/components/checkout/CheckoutStep';

export default function AdminLoginPage() {
    const router = useRouter();

    const { login } = useAuthStore();
    const usernameRef = useRef<HTMLInputElement>(null);
    const passwordRef = useRef<HTMLInputElement>(null);
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        const username = usernameRef.current?.value?.trim() || '';
        const password = passwordRef.current?.value || '';

        if (!username || !password) {
            setError('Please enter both username and password.');
            return;
        }

        // Use React transition to keep input responsive and eliminate INP delays
        React.startTransition(() => {
            setLoading(true);
        });

        // Yield to browser immediately so paint occurs in next micro-task
        await new Promise<void>((resolve) => {
            requestAnimationFrame(() => {
                setTimeout(resolve, 0);
            });
        });

        try {
            // Use unified authStore to handle login and persistence
            await login(username, password);
            
            // The store's login method calls fetchUser automatically, 
            // so we can now check the user from the store
            const user = useAuthStore.getState().user;

            if (!user || (user.role !== 'ADMIN' && !user.is_staff && !user.is_superuser)) {
                // Not an admin - log out and show error
                await useAuthStore.getState().logout();
                setError('Access denied. This portal is for administrators only.');
                setLoading(false);
                return;
            }

            // Success - redirect to admin dashboard
            router.push('/dashboard/admin');
        } catch (err: unknown) {
            const errorObj = err as { response?: { data?: unknown }; message?: string };
            const data = errorObj.response?.data as Record<string, unknown> | undefined;
            const errorMsg = (typeof data?.detail === 'string' ? data?.detail : null) ||
                             (typeof data?.error === 'string' ? data?.error : null) ||
                             (typeof data?.message === 'string' ? data?.message : null) ||
                             errorObj.message ||
                             'Invalid credentials or network error';
            setError(errorMsg);
            setLoading(false);
        }
    };

    return (
        <AdminAuthShell
            title="Admin sign in"
            sub="For London's Imports staff only."
            footer={
                <div className="flex items-center justify-between">
                    <Link href="/" className="text-sky-800 dark:text-sky-400 hover:underline">
                        ‹ Back to the shop
                    </Link>
                    <Link href="/admin/signup" className="text-sky-800 dark:text-sky-400 hover:underline">
                        Ask for admin access
                    </Link>
                </div>
            }
        >
            {error && (
                <div role="alert" className="mb-5 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-sm text-red-700 dark:text-red-300">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label htmlFor="admin-username" className={labelClass}>Username</label>
                    <input
                        id="admin-username"
                        ref={usernameRef}
                        type="text"
                        name="username"
                        autoComplete="username"
                        className={fieldClass}
                    />
                </div>

                <div>
                    <div className="flex items-baseline justify-between">
                        <label htmlFor="admin-password" className={labelClass}>Password</label>
                        <Link href="/admin/forgot-password" className="text-sm text-sky-800 dark:text-sky-400 hover:underline">
                            Forgot password?
                        </Link>
                    </div>
                    <div className="relative">
                        <input
                            id="admin-password"
                            ref={passwordRef}
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            autoComplete="current-password"
                            className={`${fieldClass} pr-11`}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                    </div>
                </div>

                <button type="submit" disabled={loading} className={`${primaryButton} w-full mt-2`}>
                    {loading ? 'Signing in…' : 'Sign in'}
                </button>
            </form>

            <p className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs text-slate-500">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                Sign-in attempts are recorded for security.
            </p>
        </AdminAuthShell>
    );
}
