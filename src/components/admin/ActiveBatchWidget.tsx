'use client';

import { motion } from 'framer-motion';
import { 
    AlertCircle,
    ChevronRight
} from 'lucide-react';
import Link from 'next/link';

interface ActiveBatchWidgetProps {
    batch: {
        id: string;
        name: string;
        total_orders: number;
        target_orders: number;
        cutoff_datetime: string;
        days_left: number;
    } | null;
    isDark: boolean;
}

export default function ActiveBatchWidget({ batch, isDark }: ActiveBatchWidgetProps) {
    if (!batch) {
        return (
            <div className={`p-12 border border-dashed flex flex-col items-center justify-center text-center ${
                isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'
            }`}>
                <AlertCircle className="w-8 h-8 text-slate-100 mb-6" strokeWidth={1} />
                <h3 className="font-semibold text-sm text-slate-900">No active batch</h3>
                <p className="text-xs font-bold text-slate-400 mt-4 max-w-[200px]">
                    No active shipping batch found. Start a new batch to accept orders.
                </p>
                <Link href="/dashboard/admin/logistics" className="mt-8 px-8 py-4 bg-slate-900 text-white text-xs font-semibold hover:bg-emerald-700 transition-all">
                    Start new batch
                </Link>
            </div>
        );
    }

    const progress = Math.min(Math.round((batch.total_orders / batch.target_orders) * 100), 100);
    const isCritical = batch.days_left <= 3;

    return (
        <div className="flex flex-col h-full">
            <div className="flex items-center justify-between mb-10 pt-4 sm:pt-0">
                <div className="space-y-1">
                    <h2 className="text-sm font-semibold text-slate-950">Shipping operations</h2>
                    <p className="text-xs font-bold text-slate-400">Live shipment tracking</p>
                </div>
                {isCritical && (
                    <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                        <span className="text-xs font-semibold text-red-600">Urgent batch</span>
                    </div>
                )}
            </div>

            <div className={`p-6 sm:p-8 border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50/30 border-slate-50'} space-y-8`}>
                <div>
                    <span className="text-xs font-semibold text-slate-300">Active Batch Name</span>
                    <h4 className="text-lg font-bold text-slate-950 mt-1">{batch.name}</h4>
                </div>
                
                <div className="grid grid-cols-2 gap-4 sm:gap-8 py-6 border-y border-slate-50">
                    <div className="space-y-1">
                        <p className="text-xs font-semibold text-slate-300">Days Remaining</p>
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 tabular-nums">{batch.days_left} DAYS</p>
                    </div>
                    <div className="space-y-1">
                        <p className="text-xs font-semibold text-slate-300">Total Orders</p>
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 tabular-nums">{batch.total_orders} / {batch.target_orders}</p>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <span className="text-xs font-semibold text-slate-900">Capacity Filled</span>
                        <span className="text-sm font-semibold tabular-nums text-slate-900">{progress}%</span>
                    </div>
                    <div className="h-1 w-full bg-slate-100 overflow-hidden">
                        <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 1.5, ease: [0.23, 1, 0.32, 1] }}
                            className={`h-full ${
                                isCritical ? 'bg-red-500' : 'bg-slate-900'
                            }`}
                        />
                    </div>
                </div>
            </div>

            <Link 
                href="/dashboard/admin/logistics"
                className="mt-auto flex items-center justify-between p-6 bg-slate-950 text-white group transition-all"
            >
                <div>
                    <p className="text-xs font-semibold">Shipping Manager</p>
                    <p className="text-xs font-bold text-slate-500 mt-1">Manage global shipping batches</p>
                </div>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform text-emerald-400" />
            </Link>
        </div>
    );
}
