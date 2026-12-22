import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Terminal, CreditCard, ArrowRightLeft, ShieldCheck, ArrowRight, Loader2, RotateCcw, Banknote, ChevronDown } from 'lucide-react';

interface AdminActionsPanelProps {
    updating: boolean;
    manualReference: string;
    setManualReference: (ref: string) => void;
    openRecordPaymentModal: () => void;
    handleMarkAsPaid: () => void;
    handleMarkAsUnpaid: () => void;
    openTransferModal: () => void;
    handleManualSync: () => void;
    handleUpdateStatus: (status: string) => void;
    order?: {
        payment_status?: string;
        amount_paid?: number | string;
        balance_due?: number | string;
        status?: string;
        state?: string;
    } | null;
    isDark: boolean;
}

export function AdminActionsPanel({
    updating,
    manualReference,
    setManualReference,
    openRecordPaymentModal,
    handleMarkAsPaid,
    handleMarkAsUnpaid,
    openTransferModal,
    handleManualSync,
    handleUpdateStatus,
    order,
    isDark
}: AdminActionsPanelProps) {
    const [isExpanded, setIsExpanded] = useState(false);

    useEffect(() => {
        if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
            setIsExpanded(true);
        }
    }, []);

    const isPaid = order?.payment_status === 'PAID';
    const hasPaidAmount = Number(order?.amount_paid || 0) > 0;
    const hasBalanceDue = Number(order?.balance_due || 0) > 0;
    const canMarkUnpaid = isPaid || hasPaidAmount || order?.state === 'PAID' || order?.state === 'OPEN_FOR_BATCH' || order?.status === 'PAID' || order?.status === 'PROCESSING';

    return (
        <section className={`border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'} overflow-hidden transition-all`}>
            <div 
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-4 sm:p-6 md:p-8 flex items-center justify-between cursor-pointer select-none group/header hover:bg-slate-500/5 transition-colors border-b border-inherit"
            >
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <Terminal className="w-5 h-5 opacity-20 shrink-0" />
                    <h2 className="text-sm font-semibold opacity-40 truncate">Admin Actions</h2>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs sm:text-xs font-semibold text-emerald-500 lg:hidden">
                        {isExpanded ? 'Compress' : 'Expand'}
                    </span>
                    <ChevronDown className={`w-4 h-4 opacity-40 group-hover/header:opacity-100 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                </div>
            </div>
            
            <AnimatePresence initial={false}>
                {isExpanded && (
                    <motion.div
                        key="admin-actions-content"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: 'easeInOut' }}
                        className="overflow-hidden"
                    >
                        <div className="p-4 sm:p-6 md:p-8 space-y-4">
                <div className="grid grid-cols-2 gap-px bg-slate-800/10 dark:bg-white/10 border border-inherit">
                    {(!isPaid || hasBalanceDue) && (
                        <button 
                            onClick={openRecordPaymentModal}
                            disabled={updating}
                            className="p-3 sm:p-4 md:p-6 bg-white dark:bg-slate-900 hover:bg-sky-50 dark:hover:bg-sky-950/20 flex flex-col gap-2 sm:gap-2.5 md:gap-3 group transition-all disabled:opacity-50 cursor-pointer text-left"
                            title="Record custom or partial payment amount"
                        >
                            <Banknote className="w-4 h-4 sm:w-5 sm:h-5 text-sky-500 group-hover:scale-110 transition-transform" />
                            <span className="text-xs sm:text-xs font-semibold leading-tight text-sky-600 dark:text-sky-400 group-hover:translate-x-1 transition-transform">
                                Record <br /> Payment
                            </span>
                        </button>
                    )}
                    {(!isPaid || hasBalanceDue) && (
                        <button 
                            onClick={handleMarkAsPaid}
                            disabled={updating}
                            className="p-3 sm:p-4 md:p-6 bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 flex flex-col gap-2 sm:gap-2.5 md:gap-3 group transition-all disabled:opacity-50 cursor-pointer text-left"
                            title="Mark entire remaining balance as paid"
                        >
                            <CreditCard className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500 group-hover:scale-110 transition-transform" />
                            <span className="text-xs sm:text-xs font-semibold leading-tight text-emerald-600 dark:text-emerald-400 group-hover:translate-x-1 transition-transform">
                                Mark Full <br /> Paid
                            </span>
                        </button>
                    )}
                    <button 
                        onClick={openTransferModal}
                        className="p-3 sm:p-4 md:p-6 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-white/5 flex flex-col gap-2 sm:gap-2.5 md:gap-3 group transition-all text-left"
                        title="Transfer payment to another order"
                    >
                        <ArrowRightLeft className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500 group-hover:scale-110 transition-transform" />
                        <span className="text-xs sm:text-xs font-semibold leading-tight group-hover:translate-x-1 transition-transform">
                            Transfer <br /> Payment
                        </span>
                    </button>
                    {canMarkUnpaid && (
                        <button 
                            onClick={handleMarkAsUnpaid}
                            disabled={updating}
                            className="p-3 sm:p-4 md:p-6 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-red-950/30 flex flex-col gap-2 sm:gap-2.5 md:gap-3 group transition-all disabled:opacity-50 cursor-pointer text-left"
                            title="Undo payment and mark order as unpaid"
                        >
                            {updating ? (
                                <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 text-red-500 animate-spin" />
                            ) : (
                                <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 text-red-500 group-hover:-rotate-45 transition-transform" />
                            )}
                            <span className="text-xs sm:text-xs font-semibold leading-tight text-red-600 dark:text-red-400 group-hover:translate-x-1 transition-transform">
                                Mark as <br /> Unpaid
                            </span>
                        </button>
                    )}
                </div>

                <div className="pt-3 sm:pt-4 space-y-3 sm:space-y-4">
                    <span className="text-xs font-semibold opacity-20 block ml-2 mb-1 sm:mb-2">Check & Credit Hubtel Payment</span>
                    <div className="space-y-2.5 sm:space-y-3">
                        <input 
                            value={manualReference}
                            onChange={(e) => setManualReference(e.target.value)}
                            placeholder="PASTE HUBTEL PAYMENT ID OR REFERENCE"
                            className="w-full p-3 sm:p-4 bg-slate-500/5 border border-inherit text-xs sm:text-xs outline-none focus:border-amber-500 transition-all"
                        />
                        <button 
                            onClick={handleManualSync}
                            disabled={updating || !manualReference}
                            className="w-full p-3 sm:p-4 bg-slate-900 text-white text-xs sm:text-xs font-semibold hover:bg-black disabled:opacity-30 transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                            {updating ? <Loader2 className="w-3 h-3 animate-spin" /> : <ShieldCheck className="w-3 h-3" />}
                            Check & Mark as Paid with Hubtel
                        </button>
                    </div>
                </div>

                <div className="pt-3 sm:pt-4 space-y-2">
                    <span className="text-xs font-semibold opacity-40 block ml-2 mb-1 sm:mb-2">Change Order Status</span>
                    <div className="grid grid-cols-1 gap-1.5 sm:gap-2">
                        <button onClick={() => handleUpdateStatus('IN_TRANSIT')} className="w-full p-3 sm:p-4 border border-inherit text-xs sm:text-xs font-semibold hover:bg-black hover:text-white transition-all text-left flex justify-between items-center group cursor-pointer">
                            Mark as Shipped
                            <ArrowRight className="w-4 h-4 opacity-40 sm:opacity-0 sm:group-hover:opacity-100 transition-all" />
                        </button>
                        <button onClick={() => handleUpdateStatus('ARRIVED')} className="w-full p-4 border border-inherit text-xs sm:text-xs font-semibold hover:bg-black hover:text-white transition-all text-left flex justify-between items-center group cursor-pointer">
                            Mark as Arrived
                            <ArrowRight className="w-4 h-4 opacity-40 sm:opacity-0 sm:group-hover:opacity-100 transition-all" />
                        </button>
                        <button onClick={() => handleUpdateStatus('OUT_FOR_DELIVERY')} className="w-full p-3 sm:p-4 border border-inherit text-xs sm:text-xs font-semibold hover:bg-black hover:text-white transition-all text-left flex justify-between items-center group cursor-pointer">
                            Mark as Out for Delivery
                            <ArrowRight className="w-4 h-4 opacity-40 sm:opacity-0 sm:group-hover:opacity-100 transition-all" />
                        </button>
                        <button onClick={() => handleUpdateStatus('DELIVERED')} className="w-full p-3 sm:p-4 border border-inherit text-xs sm:text-xs font-semibold hover:bg-black hover:text-white transition-all text-left flex justify-between items-center group cursor-pointer">
                            Mark as Delivered
                            <ArrowRight className="w-4 h-4 opacity-40 sm:opacity-0 sm:group-hover:opacity-100 transition-all" />
                        </button>
                        <button 
                            onClick={() => handleUpdateStatus('PENDING_PAYMENT')} 
                            className="w-full p-3 sm:p-4 border border-amber-200 dark:border-amber-900/60 text-xs sm:text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-all text-left flex justify-between items-center group cursor-pointer"
                        >
                            Reset to Unpaid (Pending Payment)
                            <RotateCcw className="w-4 h-4 opacity-40 sm:opacity-0 sm:group-hover:opacity-100 transition-all text-amber-500" />
                        </button>
                        <button onClick={() => handleUpdateStatus('CANCELLED')} className="w-full p-3 sm:p-4 text-xs sm:text-xs font-semibold text-red-500 hover:bg-red-500 hover:text-white transition-all text-left cursor-pointer">
                            Cancel Order
                        </button>
                    </div>
                </div>
            </div>

            <div className="p-4 sm:p-6 bg-slate-500/5 border-t border-inherit flex items-center gap-3">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-semibold opacity-40">Safe & Confirmed</span>
            </div>
        </motion.div>
    )}
</AnimatePresence>
</section>
    );
}
