import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

/**
 * London's Imports - Home SEO Header (Our Standards)
 * Hardened for WCAG 'Perceivable' compliance.
 */
export default function HomeSEOHeader() {
    return (
        <section className="relative bg-surface pt-14 pb-14 overflow-hidden border-t border-border-standard">
            <div className="max-w-7xl mx-auto px-6 relative z-10">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-12">
                    
                    {/* LEFT COLUMN: The London Charter (Main SEO H1) */}
                    <div className="max-w-2xl flex flex-col items-start text-left">
                        
                        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 mb-3">
                            Buying & shipping service
                        </p>

                        <h2 className="text-3xl md:text-5xl font-bold leading-[1.1] tracking-tight text-content-primary mb-5">
                            Global sourcing &amp; international shipping for Accra
                        </h2>

                        <p className="text-base text-content-secondary leading-relaxed max-w-lg mb-8">
                            We buy from global manufacturing markets and deliver to your doorstep in Ghana, with weekly air shipments and secure sourcing.
                        </p>

                        <Link href="/shipping" className="inline-flex h-12 items-center gap-2 px-6 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-[15px] font-semibold focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2">
                            See shipping rates
                            <ArrowUpRight className="w-4 h-4" />
                        </Link>
                    </div>
                </div>

            </div>
        </section>
    );
}
