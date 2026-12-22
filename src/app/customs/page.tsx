import { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck, Scale, FileText, AlertTriangle, ArrowUpRight } from 'lucide-react';

// ISR: Revalidate static info page every 7 days
export const revalidate = 604800;

export const metadata: Metadata = {
    title: "Ghana Customs Clearance Services | Import Duties Simplified | London's Imports",
    description: "Navigate Ghana Customs (GRA) with ease. We handle all import duties, VAT, and levies for your China imports. Transparent, flat-rate shipping to Accra & Tema. No hidden port fees.",
    keywords: ["Ghana customs clearance Tema", "Import duty Ghana calculator", "GRA import taxes", "Customs clearing agent Accra", "Clearing goods at Kotoka Airport"],
};

export default function CustomsPage() {
    return (
        <div className="min-h-screen bg-white relative pb-32 selection:bg-emerald-100">
            {/* 1. ARCHITECTURAL HEADER SECTION */}
            <header className="relative z-10 pt-24 pb-16 px-6 max-w-7xl mx-auto border-b border-slate-50">
                <div className="flex items-center gap-4 mb-12">
                    <span className="h-px w-12 bg-slate-900" />
                    <span className="text-xs font-semibold text-slate-500">
                        Customs & Clearance / London&apos;s
                    </span>
                </div>
                
                <h1 className="text-3xl md:text-3xl lg:text-3xl font-bold leading-tight text-slate-900 mb-16">
                    Customs <br />
                    <span className="text-slate-500">Simplified</span>.
                </h1>

                <p className="max-w-2xl text-xl md:text-2xl text-slate-500 font-medium leading-relaxed">
                    Tema Port logistics can be complicated. We make it seamless. 
                    From GRA duty documentation to final gate clearance, our team manages the entire process so you don’t have to.
                </p>
            </header>

            <div className="max-w-7xl mx-auto px-6 relative z-10 mt-24">
                <div className="grid lg:grid-cols-12 gap-16 items-start">
                    
                    {/* 2. THE COMPLIANCE LEDGER (Left Column) */}
                    <div className="lg:col-span-8">
                        <div className="grid md:grid-cols-2 gap-px bg-slate-100 border border-slate-200 mb-20">
                            <div className="bg-white p-12 flex flex-col gap-6">
                                <AlertTriangle className="w-8 h-8 text-slate-500" strokeWidth={1} />
                                <h3 className="text-xl font-bold text-slate-900 tracking-tight">The challenge</h3>
                                <p className="text-sm text-slate-500 leading-relaxed font-medium">
                                    Import duty, VAT, NHIL, GetFund, and other statutory levies. Calculating total clearance fees in Ghana can be confusing.
                                </p>
                            </div>
                            <div className="bg-white p-12 flex flex-col gap-6 border-l border-slate-200">
                                <div className="w-8 h-8 rounded-full border border-emerald-500 flex items-center justify-center">
                                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                                </div>
                                <h3 className="text-xl font-bold text-slate-900 tracking-tight">Our solution</h3>
                                <p className="text-sm text-slate-500 leading-relaxed font-medium">
                                    By consolidating shipments in groupage containers, we clear cargo efficiently at commercial bulk rates. You pay one simple flat rate.
                                </p>
                            </div>
                        </div>

                         {/* Authority Protocol List */}
                         <div className="space-y-16 py-12">
                            {[
                                { 
                                    icon: ShieldCheck, 
                                    title: "Proper Product Categorization", 
                                    text: "Every item is correctly declared so there are no unexpected customs fines or delays." 
                                },
                                { 
                                    icon: FileText, 
                                    title: "We Handle All Paperwork", 
                                    text: "Our team submits all customs forms for you at Tema Port and Kotoka Airport." 
                                },
                                { 
                                    icon: Scale, 
                                    title: "Port Representation", 
                                    text: "If any questions arise at the port, our licensed agents resolve them directly with customs officers." 
                                }
                            ].map((item, i) => (
                                <div key={i} className="flex gap-10 items-start group">
                                    <div className="w-12 h-12 flex items-center justify-center text-slate-500 group-hover:text-emerald-500 transition-colors shrink-0">
                                        <item.icon className="w-full h-full" strokeWidth={1} />
                                    </div>
                                    <div className="pt-2">
                                        <h4 className="text-xs font-semibold text-slate-500 mb-4">Step 0{i+1}</h4>
                                        <h5 className="text-2xl font-bold text-slate-900 mb-4">{item.title}</h5>
                                        <p className="text-sm text-slate-500 font-medium leading-relaxed max-w-lg">{item.text}</p>
                                    </div>
                                </div>
                            ))}
                         </div>
                    </div>

                    {/* 3. THE ANALYTICAL SUMMARY (Right Column) */}
                    <div className="lg:col-span-4 lg:sticky lg:top-32 space-y-12">
                        <div className="bg-slate-50 px-10 py-16 flex flex-col">
                            <span className="text-xs font-semibold text-slate-500 mb-12">Estimated customs charges</span>
                            
                            <div className="space-y-8 flex-1">
                                <div className="flex justify-between items-baseline border-b border-slate-200 pb-6">
                                    <span className="text-sm font-semibold text-slate-900">Standard duty</span>
                                    <span className="text-2xl font-bold text-slate-900 tabular-nums">20.0%</span>
                                </div>
                                <div className="flex justify-between items-baseline border-b border-slate-200 pb-6">
                                    <span className="text-sm font-semibold text-slate-900">Import VAT</span>
                                    <span className="text-2xl font-bold text-slate-900 tabular-nums">15.0%</span>
                                </div>
                                <div className="flex justify-between items-baseline border-b border-slate-200 pb-6">
                                    <span className="text-sm font-semibold text-slate-900">Consolidated levies</span>
                                    <span className="text-2xl font-bold text-slate-900 tabular-nums">6.0%</span>
                                </div>
                            </div>

                            <p className="text-sm text-slate-500 font-bold leading-relaxed mt-12 bg-white p-6 border border-slate-200">
                                *All these are included in your London&apos;s Imports flat-rate. ZERO extra Cent at pick-up.
                            </p>
                        </div>

                        {/* HIGH-END ACTION LINKS */}
                        <div className="flex flex-col gap-6 pt-8 border-t border-slate-50">
                            <Link 
                                href="/customs-estimator" 
                                className="group/link flex items-center justify-between w-full h-12 text-xs font-semibold text-slate-900 border-b border-slate-900 transition-all hover:opacity-60"
                            >
                                <span>Calculate customs duty</span>
                                <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                            </Link>
                            
                            <Link 
                                href="/shipping" 
                                className="group/link flex items-center justify-between w-full h-12 text-xs font-semibold text-slate-900 border-b border-slate-900 transition-all hover:opacity-60"
                            >
                                <span>View shipping flat rates</span>
                                <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                            </Link>

                            <Link 
                                href="/contact" 
                                className="w-full h-16 bg-slate-900 text-white flex items-center justify-center text-sm font-semibold hover:bg-slate-800 transition-colors"
                            >
                                Ask a customs question
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
