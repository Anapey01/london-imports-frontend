/**
 * London's Imports - How It Works Bar
 * trust signal component for category pages
 */
'use client';

import { ShoppingBag, Plane, PackageCheck } from 'lucide-react';

export default function HowItWorksBar() {
    return (
        <div className="bg-white dark:bg-slate-950 py-12 md:py-16 border-y border-slate-200 dark:border-slate-800/80 overflow-hidden transition-colors">
            <div className="max-w-7xl mx-auto px-4 md:px-6">
                <div className="grid grid-cols-3 gap-6 md:gap-12 items-start">
                    
                    {/* 1. SELECTION */}
                    <div className="flex flex-col items-center text-center group">
                        <div className="mb-4">
                            <ShoppingBag className="w-5 h-5 text-emerald-700 dark:text-emerald-400 transition-transform group-hover:scale-110" strokeWidth={1.5} />
                        </div>
                        <div className="w-full">
                            <span className="block text-xs md:text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Selection</span>
                            <div className="text-sm md:text-sm font-bold text-slate-900 dark:text-white mb-1">You select</div>
                            <p className="hidden md:block text-sm leading-relaxed text-slate-600 dark:text-slate-400 font-medium max-w-[150px] mx-auto">
                                Curated collections from the world&apos;s leading hubs.
                            </p>
                        </div>
                    </div>

                    {/* 2. VERIFICATION */}
                    <div className="flex flex-col items-center text-center group">
                        <div className="mb-4">
                            <PackageCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400 transition-transform group-hover:scale-110" strokeWidth={1.5} />
                        </div>
                        <div className="w-full">
                            <span className="block text-xs md:text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Quality</span>
                            <div className="text-sm md:text-sm font-bold text-slate-900 dark:text-white mb-1">We verify</div>
                            <p className="hidden md:block text-sm leading-relaxed text-slate-600 dark:text-slate-400 font-medium max-w-[150px] mx-auto">
                                A rigorous quality check for every piece.
                            </p>
                        </div>
                    </div>

                    {/* 3. DELIVERY */}
                    <div className="flex flex-col items-center text-center group">
                        <div className="mb-4">
                            <Plane className="w-5 h-5 text-emerald-700 dark:text-emerald-400 transition-transform group-hover:scale-110" strokeWidth={1.5} />
                        </div>
                        <div className="w-full">
                            <span className="block text-xs md:text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Shipping</span>
                            <div className="text-sm md:text-sm font-bold text-slate-900 dark:text-white mb-1">We deliver</div>
                            <p className="hidden md:block text-sm leading-relaxed text-slate-600 dark:text-slate-400 font-medium max-w-[150px] mx-auto">
                                Safe delivery to your doorstep.
                            </p>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
