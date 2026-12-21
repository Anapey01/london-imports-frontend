import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

/**
 * London's Imports - Home SEO Header (Our Standards)
 * Hardened for WCAG 'Perceivable' compliance.
 */
export default function HomeSEOHeader() {
    return (
        <section className="relative bg-surface pt-16 pb-12 overflow-hidden border-b border-border-standard">
            {/* Subtle Grainy Overlay for Premium Texture */}
            <div className="absolute inset-0 opacity-[0.02] pointer-events-none bg-[url('/noise.svg')] mix-blend-overlay" />

            <div className="max-w-7xl mx-auto px-6 relative z-10">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-12">
                    
                    {/* LEFT COLUMN: The London Charter (Main SEO H1) */}
                    <div className="max-w-2xl flex flex-col items-start text-left">
                        
                        {/* Institutional Annotation - 'Perceivable' Hardened */}
                        <div className="flex items-center gap-3 mb-6 group cursor-default">
                            <span className="h-[1px] w-8 bg-brand-emerald/40 transition-all duration-700 group-hover:w-12" />
                            <span className="text-[9px] font-black tracking-[0.4em] uppercase text-brand-emerald">
                                Buying & Shipping Service
                            </span>
                        </div>

                        {/* Refined H2: High-Contrast Editorial Size */}
                        <h2 className="text-3xl md:text-5xl font-bold leading-[1.1] tracking-tight text-content-primary mb-6">
                            Global Sourcing <span className="italic font-light text-content-secondary/70 mx-1">&amp;</span> <br className="hidden md:block" />
                            International Shipping for <span className="relative">
                                Accra.
                                <span className="absolute -bottom-1 left-0 w-full h-[2px] bg-brand-emerald/10" />
                            </span>
                        </h2>

                        {/* Compressed Value Prop - 'Perceivable' Hardened */}
                        <p className="text-sm md:text-base text-content-secondary font-medium leading-relaxed max-w-lg mb-8">
                            Bridging the distance between <span className="text-content-primary font-bold italic">global manufacturing markets</span> and your doorstep in Ghana. Weekly air shipments from international hubs. Secure product sourcing and logistics.
                        </p>

                        {/* Minimalist CTA - 'Perceivable' Hardened */}
                        <Link href="/shipping" className="group inline-flex items-center gap-6 text-content-primary focus-visible:ring-2 focus-visible:ring-brand-emerald focus-visible:ring-offset-2 focus-visible:ring-offset-surface rounded-sm">
                             <span className="text-[10px] font-black uppercase tracking-[0.3em] border-b border-content-primary pb-1 group-hover:text-brand-emerald transition-colors">
                                Explore Rates
                             </span>
                             <div className="w-8 h-8 rounded-full border border-border-standard flex items-center justify-center group-hover:scale-110 group-hover:bg-content-primary transition-all duration-500">
                                <ArrowUpRight className="w-3 h-3 group-hover:text-surface" />
                             </div>
                        </Link>
                    </div>
                </div>

            </div>
        </section>
    );
}
