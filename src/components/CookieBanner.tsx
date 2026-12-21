'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Cookie, ChevronLeft } from 'lucide-react';

const STORAGE_KEY = 'london_imports_cookie_consent_v2';

type Consent = { essential: true; analytics: boolean; marketing: boolean };

const OPTIONS: { key: 'analytics' | 'marketing'; title: string; body: string }[] = [
    { key: 'analytics', title: 'Performance', body: 'Anonymous traffic and page-speed stats that help us improve the shop.' },
    { key: 'marketing', title: 'Personalisation', body: 'Offers and picks based on what you browse.' },
];

export default function CookieBanner() {
    const [isVisible, setIsVisible] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    // Optional cookies stay off until the shopper turns them on
    const [consent, setConsent] = useState<Consent>({ essential: true, analytics: false, marketing: false });

    useEffect(() => {
        try {
            if (localStorage.getItem(STORAGE_KEY)) return;
        } catch {
            console.debug('[CookieBanner] Storage access restricted');
        }

        let timer: ReturnType<typeof setTimeout>;
        const cleanup = () => {
            clearTimeout(timer);
            window.removeEventListener('scroll', show);
            window.removeEventListener('pointerdown', show);
        };
        function show() {
            setIsVisible(true);
            cleanup();
        }
        // Show on first interaction, or after 4s
        window.addEventListener('scroll', show, { passive: true, once: true });
        window.addEventListener('pointerdown', show, { passive: true, once: true });
        timer = setTimeout(show, 4000);
        return cleanup;
    }, []);

    const save = (final: Consent) => {
        try {
            // `personalization` is read by GoogleAnalytics alongside analytics/marketing
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...final, personalization: final.marketing }));
        } catch {
            console.debug('[CookieBanner] Unable to persist cookie consent');
        }
        setIsVisible(false);
        window.dispatchEvent(new Event('cookieConsentUpdate')); // picked up by GA4
    };

    if (!isVisible) return null;

    return (
        <div
            role="dialog"
            aria-labelledby="cookie-title"
            className="fixed inset-x-0 bottom-0 z-[999] px-3 pb-[calc(env(safe-area-inset-bottom)+5rem)] md:pb-6 md:px-6 pointer-events-none flex justify-center md:justify-end"
        >
            <div className="pointer-events-auto w-full max-w-[400px] rounded-3xl bg-white dark:bg-slate-900 shadow-[0_18px_50px_rgba(2,6,23,0.22)] ring-1 ring-black/5 dark:ring-white/10 p-5 animate-in fade-in slide-in-from-bottom-4 duration-300">
                {!showSettings ? (
                    <>
                        <div className="flex items-start gap-3">
                            <span className="flex w-10 h-10 shrink-0 items-center justify-center rounded-full bg-amber-50 dark:bg-amber-500/10">
                                <Cookie className="w-5 h-5 text-amber-600" strokeWidth={1.75} />
                            </span>
                            <div className="min-w-0">
                                <h2 id="cookie-title" className="text-[16px] font-semibold text-slate-900 dark:text-white">
                                    Your privacy, your choice
                                </h2>
                                <p className="mt-1 text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
                                    We use essential cookies to keep your basket and sign-in working. With your OK, we&apos;ll also use cookies to improve the shop and personalise your picks.{' '}
                                    <Link href="/privacy" className="font-medium text-slate-900 dark:text-white underline underline-offset-2">
                                        Cookie policy
                                    </Link>
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => save({ essential: true, analytics: false, marketing: false })}
                                className="rounded-full border border-slate-300 dark:border-slate-700 py-2.5 text-[14px] font-semibold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.98] transition"
                            >
                                Essential only
                            </button>
                            <button
                                type="button"
                                onClick={() => save({ essential: true, analytics: true, marketing: true })}
                                className="rounded-full bg-slate-950 dark:bg-white py-2.5 text-[14px] font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-100 active:scale-[0.98] transition"
                            >
                                Accept all
                            </button>
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowSettings(true)}
                            className="mt-3 w-full text-center text-[13px] font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                        >
                            Manage choices
                        </button>
                    </>
                ) : (
                    <>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setShowSettings(false)}
                                aria-label="Back"
                                className="-ml-1.5 w-8 h-8 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                                <ChevronLeft className="w-5 h-5" />
                            </button>
                            <h2 id="cookie-title" className="text-[16px] font-semibold text-slate-900 dark:text-white">Manage cookies</h2>
                        </div>

                        <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                            <li className="flex items-center justify-between gap-4 py-3">
                                <div>
                                    <p className="text-[14px] font-medium text-slate-900 dark:text-white">Essential</p>
                                    <p className="text-[12px] text-slate-500 dark:text-slate-400">Basket, sign-in and security. Always on.</p>
                                </div>
                                <Switch checked disabled label="Essential cookies" />
                            </li>
                            {OPTIONS.map(o => (
                                <li key={o.key} className="flex items-center justify-between gap-4 py-3">
                                    <div>
                                        <p className="text-[14px] font-medium text-slate-900 dark:text-white">{o.title}</p>
                                        <p className="text-[12px] text-slate-500 dark:text-slate-400">{o.body}</p>
                                    </div>
                                    <Switch
                                        checked={consent[o.key]}
                                        label={`${o.title} cookies`}
                                        onChange={() => setConsent(c => ({ ...c, [o.key]: !c[o.key] }))}
                                    />
                                </li>
                            ))}
                        </ul>

                        <button
                            type="button"
                            onClick={() => save(consent)}
                            className="mt-3 w-full rounded-full bg-slate-950 dark:bg-white py-2.5 text-[14px] font-semibold text-white dark:text-slate-950 active:scale-[0.98] transition"
                        >
                            Save choices
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}

function Switch({ checked, disabled = false, label, onChange }: { checked: boolean; disabled?: boolean; label: string; onChange?: () => void }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={onChange}
            className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'} ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        >
            <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
        </button>
    );
}
