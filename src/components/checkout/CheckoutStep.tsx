'use client';

import type { ReactNode } from 'react';

/** One numbered checkout section: open shows its body, closed shows a one-line summary and a Change link */
export default function CheckoutStep({ n, title, open, summary, onChange, children }: {
    n: number;
    title: string;
    open: boolean;
    summary?: ReactNode;
    onChange?: () => void;
    children: ReactNode;
}) {
    return (
        <section className={`rounded-xl border bg-white dark:bg-slate-900 ${open ? 'border-slate-300 dark:border-slate-700 shadow-sm' : 'border-slate-200 dark:border-slate-800'}`}>
            <div className="flex items-start gap-3 px-4 sm:px-5 py-4">
                <span className={`mt-0.5 w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-[14px] font-bold ${open ? 'bg-emerald-700 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}`}>{n}</span>
                <div className="flex-1 min-w-0">
                    <h2 className={`text-[18px] font-bold leading-7 ${open ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>{title}</h2>
                    {!open && summary && <div className="mt-0.5 text-[14px] text-slate-600 dark:text-slate-400">{summary}</div>}
                </div>
                {!open && onChange && (
                    <button type="button" onClick={onChange} className="shrink-0 text-[14px] text-sky-800 dark:text-sky-300 hover:underline cursor-pointer leading-7">Change</button>
                )}
            </div>
            {open && <div className="px-4 sm:px-5 pb-5 sm:pl-[60px]">{children}</div>}
        </section>
    );
}

export const fieldClass = 'w-full h-11 px-3 rounded-lg border border-slate-400 dark:border-slate-600 bg-white dark:bg-slate-950 text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20';
export const labelClass = 'block text-[14px] font-bold text-slate-900 dark:text-white mb-1';
export const primaryButton = 'h-11 px-6 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-[15px] font-medium disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';
