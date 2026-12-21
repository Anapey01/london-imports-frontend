'use client';

import React from 'react';

/**
 * London's Imports - Skip To Content (Signature Protocol)
 * Hardened for WCAG 'Operable' Navigation Bypass.
 */
export default function SkipToContent() {
    return (
        <a
            href="#main-content"
            className="fixed top-0 left-1/2 -translate-x-1/2 z-9999 px-8 py-4 bg-[#0a0f1d] text-emerald-400 font-black text-[11px] uppercase tracking-[0.3em] rounded-b-2xl border-x border-b border-emerald-500/20 focus:shadow-2xl transition-all duration-500 -translate-y-full focus:translate-y-0 outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-4 focus:ring-offset-surface print:hidden"
        >
            <span className="flex items-center gap-3">
                <span className="h-px w-6 bg-brand-emerald/40" />
                Skip to content
                <span className="h-px w-6 bg-brand-emerald/40" />
            </span>
        </a>
    );
}
