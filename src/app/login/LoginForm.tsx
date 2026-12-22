/**
 * London's Imports - Login Form
 * Hardened for WCAG 'Understandable' Compliance
 */
'use client';

import { useState, Suspense, useEffect, useTransition } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { setAnalyticsUser, trackLogin, trackEvent } from '@/lib/analytics';
import { ArrowUpRight, ArrowRight, AlertCircle, CheckCircle2, Lock, Eye, EyeOff } from 'lucide-react';
import GoogleLoginButton from '@/components/auth/GoogleLoginButton';

function LoginFormContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const redirect = searchParams.get('redirect') || '/';
    const role = searchParams.get('role');
    const emailParam = searchParams.get('email');
    const isRegistered = searchParams.get('registered') === 'true';

    const { login, isLoading } = useAuthStore();
    const [username, setUsername] = useState(emailParam || '');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(isRegistered ? "Account created! Please sign in to start." : "");
    const [, startTransition] = useTransition();

    useEffect(() => {
        trackEvent('form_start', { form_id: 'login' });
    }, []);

    // Auto-dismiss errors/success messages
    useEffect(() => {
        if (error || success) {
            const timer = setTimeout(() => {
                setError('');
                setSuccess('');
            }, 4000);
            return () => clearTimeout(timer);
        }
    }, [error, success]);

    const getTitle = () => {
        switch (role) {
            case 'vendor': return 'Seller Portal';
            case 'partner': return 'Partner Portal';
            case 'admin': return 'Admin Dashboard';
            default: return 'Welcome back';
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        trackEvent('form_submit', { form_id: 'login' });
        setError('');
        setSuccess('');

        // Yield to browser to paint loading spinner and avoid INP blocking
        await new Promise(resolve => setTimeout(resolve, 10));

        try {
            await login(username, password);
            const user = useAuthStore.getState().user;
            if (user?.id) {
                setAnalyticsUser(user.id);
                trackLogin();
                
                // If user is not verified, send them to verification first
                if (!user.email_verified) {
                    router.push(`/verify-email?redirect=${encodeURIComponent(redirect)}`);
                    return;
                }
            }
            router.push(redirect);
        } catch (error: unknown) {
            const err = error as { response?: { data?: unknown }; message?: string };
            const data = err.response?.data as Record<string, unknown> | undefined;
            let msg = '';
            if (data) {
                if (typeof data.detail === 'string') {
                    msg = data.detail;
                } else if (data.detail && typeof (data.detail as { message?: string }).message === 'string') {
                    msg = (data.detail as { message: string }).message;
                } else if (typeof data.error === 'string') {
                    msg = data.error;
                } else if (typeof data.message === 'string') {
                    msg = data.message;
                } else if (Array.isArray(data.non_field_errors) && data.non_field_errors.length > 0) {
                    msg = String(data.non_field_errors[0]);
                }
            }
            if (!msg && err.message) {
                msg = err.message;
            }
            if (data?.code === 'no_active_account' || !msg) {
                msg = 'Invalid email or password. If you signed up with Google, please use "Continue with Google" or reset your password.';
            }
            setError(msg);
        }
    };

    const inputClass = "block w-full text-sm font-normal bg-surface-card border border-border-standard rounded-xl py-3.5 px-4 institutional-focus transition-colors placeholder:text-content-secondary/40 text-content-primary tracking-normal";

    return (
        <div className="min-h-screen bg-surface grid lg:grid-cols-2 selection:bg-emerald-100/30">
            {/* 1. EDITORIAL BRAND PANE (Signature Visual Anchor with Login Photo) */}
            <div className="hidden lg:flex flex-col justify-between p-16 xl:p-20 text-white relative overflow-hidden border-r border-border-standard bg-slate-950">
                {/* Visual Editorial Image */}
                <Image
                    src="/assets/auth/login-hero.png"
                    alt="London's Imports Merchant Community"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover object-top filter brightness-[0.78] contrast-[1.05]"
                />

                {/* Subtle Editorial Gradient Overlays */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-slate-950/70" />
                <div className="absolute inset-0 bg-slate-950/25" />

                <div className="relative z-10">
                    <div className="flex items-center gap-4 mb-16 opacity-80">
                        <div className="h-px w-12 bg-white" />
                        <span className="text-xs font-semibold text-white">London&apos;s Imports / 2026 Edition</span>
                    </div>
                    <h2 className="text-3xl lg:text-3xl font-bold leading-tight mb-8 text-white">
                        Direct to your <br />
                        <span className="text-slate-300">doorstep.</span>
                    </h2>
                    <p className="max-w-xs text-sm font-medium text-slate-200 leading-relaxed border-l-2 border-brand-emerald pl-6">
                        Secure, professional sourcing and logistics management for global trade in Ghana.
                    </p>
                </div>
                
                <div className="relative z-10 pt-16 border-t border-white/20">
                      <span className="text-xs font-semibold block mb-2 text-brand-emerald">Secure access</span>
                      <p className="text-xs font-medium text-slate-300">Your connection is encrypted and monitored for maximum transaction security.</p>
                </div>
            </div>

            {/* 2. PROTOCOL FORM PANE */}
            <div className="flex items-center justify-center p-8 md:p-16 lg:p-24 bg-surface">
                <div className="w-full max-w-sm">
                    <header className="mb-20">
                        <div className="flex items-center gap-3 mb-8 opacity-40">
                             <Lock className="w-3 h-3 text-content-primary" />
                             <span className="text-xs font-semibold text-content-primary">Sign in</span>
                        </div>
                        <h1 className="text-3xl font-bold text-content-primary mb-6 leading-tight">{getTitle()}</h1>
                        <p className="text-sm font-medium text-content-secondary">
                            {role ? `Enter your ${role} credentials to access the secure portal.` : 'Sign in to track your orders and shop from China.'}
                        </p>
                    </header>

                    <form onSubmit={handleSubmit} className="space-y-12">
                        {success && (
                            <div className="p-6 bg-brand-emerald/10 border border-brand-emerald/20 flex items-start gap-4 rounded-lg animate-in fade-in slide-in-from-top-2 duration-500">
                                <CheckCircle2 className="w-4 h-4 text-brand-emerald mt-0.5" />
                                <p className="text-xs font-semibold text-brand-emerald leading-relaxed">{success}</p>
                            </div>
                        )}
                        {error && (
                            <div className="p-6 bg-red-500/10 border border-red-500/20 flex items-start gap-4 rounded-lg animate-in shake duration-500" role="alert" aria-live="polite">
                                <AlertCircle className="w-4 h-4 text-red-500 mt-0.5" />
                                <p className="text-xs font-semibold text-red-500 leading-relaxed">{error}</p>
                            </div>
                        )}

                        <div className="space-y-10">
                            <div className="group">
                                <label 
                                    htmlFor="login-username"
                                    className="block text-xs font-semibold text-content-secondary/80 dark:text-content-secondary/70 mb-4 group-focus-within:text-brand-emerald transition-colors"
                                >
                                    Email or username
                                </label>
                                <input
                                    id="login-username"
                                    type="email"
                                    inputMode="email"
                                    name="username"
                                    autoComplete="username"
                                    autoCapitalize="none"
                                    autoCorrect="off"
                                    spellCheck={false}
                                    value={username}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        startTransition(() => {
                                            setUsername(val);
                                        });
                                    }}
                                    required
                                    className={inputClass}
                                    placeholder="you@example.com"
                                />
                            </div>

                            <div className="group">
                                <div className="flex items-center justify-between mb-4">
                                    <label 
                                        htmlFor="login-password"
                                        className="text-xs font-semibold text-content-secondary/80 dark:text-content-secondary/70 group-focus-within:text-brand-emerald transition-colors"
                                    >
                                        Your password
                                    </label>
                                    <Link href="/password-reset" className="text-xs font-semibold text-content-secondary/70 dark:text-content-secondary/80 dark:text-content-secondary/70 hover:text-brand-emerald transition-colors border-b border-transparent hover:border-brand-emerald">
                                        Forgot password?
                                    </Link>
                                </div>
                                <div className="relative">
                                    <input
                                        id="login-password"
                                        type={showPassword ? "text" : "password"}
                                        name="password"
                                        autoComplete="current-password"
                                        autoCapitalize="none"
                                        value={password}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            startTransition(() => {
                                                setPassword(val);
                                            });
                                        }}
                                        required
                                        className={`${inputClass} pr-12`}
                                        placeholder="••••••••"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 text-content-secondary/60 hover:text-content-primary transition-colors focus:outline-none cursor-pointer"
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                        tabIndex={-1}
                                    >
                                        {showPassword ? (
                                            <EyeOff className="w-4 h-4" />
                                        ) : (
                                            <Eye className="w-4 h-4" />
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="group/btn relative w-full h-12 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed mt-6"
                        >
                            <span className="relative z-10 text-sm font-semibold text-white">
                                {isLoading ? 'Checking...' : 'Sign in now'}
                            </span>
                            {!isLoading && <ArrowUpRight className="relative z-10 w-4 h-4 text-white group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" />}
                        </button>

                        <div className="pt-6 border-t border-border-standard">
                            <GoogleLoginButton mode="signin" />
                        </div>
                    </form>

                    <footer className="mt-20 pt-16 border-t border-border-standard flex flex-col items-center gap-8">
                         <p className="text-xs font-semibold text-content-secondary/70 dark:text-content-secondary/80 dark:text-content-secondary/70">New to London&apos;s Imports?</p>
                         <Link href="/register" className="group/link inline-flex items-center gap-4 text-sm font-semibold text-content-primary hover:text-brand-emerald transition-all pb-2 border-b border-border-standard hover:border-brand-emerald">
                            Create account
                            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover/link:translate-x-1" />
                         </Link>
                    </footer>
                </div>
            </div>
        </div>
    );
}

export default function LoginForm() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-surface" />}>
            <LoginFormContent />
        </Suspense>
    );
}
