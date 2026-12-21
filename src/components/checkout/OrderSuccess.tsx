'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, MessageSquare, PartyPopper } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { ordersAPI } from '@/lib/api';
import dynamic from 'next/dynamic';
import { useQueryClient } from '@tanstack/react-query';

const OrderRecommendations = dynamic(() => import('./OrderRecommendations'), {
    ssr: false, // Wait until client-side so we don't block the initial success render
});

interface OrderSuccessProps {
    orderNumber: string;
    method?: string;
}

interface OrderItem {
    id: string;
    product_name: string;
    product?: {
        image?: string;
        primary_image?: string;
    };
}

interface Order {
    order_number?: string;
    items: OrderItem[];
    amount_paid: string | number;
    balance_due: string | number;
}


const OrderSuccess = ({ orderNumber, method }: OrderSuccessProps) => {
    const [orderData, setOrderData] = useState<Order | null>(null);
    const queryClient = useQueryClient();

    useEffect(() => {
        // Invalidate caches so that returning to the orders list fetches fresh state
        queryClient.invalidateQueries({ queryKey: ['orders'] });
        queryClient.invalidateQueries({ queryKey: ['order', orderNumber] });

        const fetchOrder = async () => {
            try {
                const response = await ordersAPI.detail(orderNumber);
                setOrderData(response.data);
            } catch (err) {
                console.error("Failed to fetch order details for success view:", err);
            }
        };

        if (orderNumber) fetchOrder();
    }, [orderNumber]);

    const firstItem = orderData?.items?.[0];
    const productCount = orderData?.items?.length || 0;

    return (
        <div className="max-w-5xl mx-auto py-4 px-4 sm:py-12 sm:px-6">
            <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                className="bg-transparent md:bg-white md:dark:bg-slate-900 rounded-none md:rounded-[3rem] overflow-hidden shadow-none md:shadow-2xl border-none md:border md:border-slate-100 md:dark:border-slate-800"
            >
                <div className="grid lg:grid-cols-2">
                    {/* Visual Section: Dynamic Product Display */}
                    <div className="relative h-[280px] sm:h-[350px] lg:h-auto bg-transparent overflow-hidden group">
                        {/* Simple Background Overlay (if needed for text contrast, or remove) */}
                        <div className="absolute inset-0 bg-transparent" />
                        
                        {/* Dynamic Product Image Overlay */}
                        <AnimatePresence mode="wait">
                            {firstItem && (
                                <motion.div 
                                    key={firstItem.id}
                                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    transition={{ duration: 0.4, type: "spring" }}
                                    className="absolute inset-0 flex items-center justify-center p-6 sm:p-12 pb-16 sm:pb-20"
                                >
                                    <div className="relative w-full aspect-square max-w-[280px]">
                                        <div className="absolute inset-0 bg-transparent rounded-2xl overflow-hidden shadow-2xl">
                                            <Image 
                                                src={firstItem.product?.primary_image || firstItem.product?.image || '/placeholder.jpg'}
                                                alt={firstItem.product_name}
                                                fill
                                                sizes="280px"
                                                className="object-cover"
                                            />
                                            {productCount > 1 && (
                                                <div className="absolute bottom-4 right-4 bg-slate-950/90 text-white text-[9px] font-semibold px-3 py-1.5 rounded-full backdrop-blur-md border border-white/10 uppercase tracking-widest">
                                                    +{productCount - 1} More
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
 
                        {/* Order Signature Overlay */}
                        <div className="absolute bottom-4 left-0 right-0 md:bottom-8 md:left-8 md:right-8 px-4 md:px-0">
                            <motion.div 
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.2 }}
                                className="flex justify-between items-end border-t border-slate-200 dark:border-slate-800 pt-4"
                            >
                                <div className="space-y-1">
                                    <span className="text-[8px] font-semibold text-slate-500 uppercase tracking-[0.3em]">Your Order</span>
                                    <p className="text-[10px] font-mono text-slate-900 dark:text-white">#{orderNumber}</p>
                                </div>
                                <div className="text-right space-y-1">
                                    <span className="text-[8px] font-semibold text-slate-500 uppercase tracking-[0.3em]">Confirmation Date</span>
                                    <p className="text-[10px] font-mono text-slate-900 dark:text-white">{new Date().toLocaleDateString('en-GB')}</p>
                                </div>
                            </motion.div>
                        </div>
                    </div>
 
                    {/* Content Section: Warm & Premium */}
                    <div className="px-0 py-4 sm:py-8 md:p-16 flex flex-col justify-center">
                        <div className="space-y-6 sm:space-y-8">
                            <motion.div
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.4 }}
                            >
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center border border-emerald-100 dark:border-emerald-500/20">
                                        <PartyPopper className="w-4 h-4 text-emerald-700 dark:text-emerald-500 dark:text-emerald-400" />
                                    </div>
                                    <span className="text-[11px] font-semibold uppercase tracking-[0.3em] text-emerald-700 dark:text-emerald-500 dark:text-emerald-400">
                                        Congratulations!
                                    </span>
                                </div>
                                <h1 className="text-4xl md:text-5xl font-semibold tracking-tighter text-slate-950 dark:text-white leading-[1.1]">
                                    {method === 'whatsapp' ? 'Order reserved.' : 'Your order is confirmed.'}
                                </h1>
                            </motion.div>
 
                            <div className="space-y-4">
                                {orderData && (
                                    <div className="flex gap-6 sm:gap-8 py-4 border-y border-slate-100 dark:border-slate-800">
                                        <div className="space-y-1">
                                            <p className="text-[8px] font-semibold text-slate-400 uppercase tracking-widest">Amount Paid</p>
                                            <p className="text-sm font-semibold text-slate-900 dark:text-white">GHS {orderData.amount_paid}</p>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-[8px] font-semibold text-slate-400 uppercase tracking-widest">Balance Due</p>
                                            <p className="text-sm font-semibold text-brand-emerald">GHS {orderData.balance_due}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
 
                            <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-6 gap-y-2 pt-4">
                                <Link 
                                    href={`/track?order=${orderNumber || orderData?.order_number || ''}`}
                                    className="text-[10px] font-semibold uppercase tracking-widest text-slate-950 dark:text-white underline underline-offset-[6px] decoration-slate-300 hover:decoration-slate-900 dark:decoration-slate-600 dark:hover:decoration-white transition-all flex items-center gap-2 whitespace-nowrap"
                                >
                                    Track Package Live
                                    <ArrowRight className="w-3 h-3" />
                                </Link>
                                <Link 
                                    href="/orders"
                                    className="text-[10px] font-semibold uppercase tracking-widest text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all flex items-center gap-2 whitespace-nowrap"
                                >
                                    My Orders
                                </Link>
                                <a 
                                    href={`https://wa.me/${siteConfig.concierge}?text=${encodeURIComponent(
                                        `Hello London's Imports, I just completed checkout for order #${orderNumber || orderData?.order_number || ''}. Could you please confirm?`
                                    )}`}
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="text-[10px] font-semibold uppercase tracking-widest text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all flex items-center gap-1.5 whitespace-nowrap"
                                >
                                    <span>Contact Concierge</span>
                                    <MessageSquare className="w-3 h-3" />
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* Discovery Sections */}
            <OrderRecommendations orderItems={orderData?.items} />

            {/* Footer */}
            <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 2 }}
                className="mt-20 flex flex-col items-center gap-6 opacity-30 px-4 text-center"
            >
                <div className="flex items-center gap-6 grayscale">
                    <span className="text-[8px] font-semibold uppercase tracking-[0.4em]">Thank You</span>
                    <div className="w-1 h-1 bg-slate-500 rounded-full" />
                    <span className="text-[8px] font-semibold uppercase tracking-[0.4em]">Success</span>
                </div>
            </motion.div>
        </div>
    );
};

export default OrderSuccess;
