'use client';

/**
 * Help & support: ways to reach us, and answers to common questions.
 */
import Link from 'next/link';
import { MessageCircle, Phone, Truck, ChevronRight } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { useUIStore } from '@/stores/uiStore';
import { PageTitle, Card, greenButton, darkButton } from './AccountUI';

const TOPICS = [
    { label: 'Track a package', href: '/track' },
    { label: 'How ordering from China works', href: '/how-it-works' },
    { label: 'Shipping and delivery times', href: '/shipping-policy' },
    { label: 'Returns and refunds', href: '/refunds' },
    { label: 'Items we can\u2019t ship', href: '/prohibited-items' },
    { label: 'Frequently asked questions', href: '/faq' },
    { label: 'Contact page', href: '/contact' },
];

const pretty = (n: string) => `+${n.slice(0, 3)} ${n.slice(3, 5)} ${n.slice(5, 8)} ${n.slice(8)}`;

export default function HelpView() {
    const askAssistant = useUIStore(s => s.askAssistant);
    return (
        <div className="pb-16 max-w-3xl space-y-4">
            <PageTitle title="Help & support" />

            <Card title="Talk to us">
                <div className="grid sm:grid-cols-2 gap-3">
                    <a href={`https://wa.me/${siteConfig.concierge}`} target="_blank" rel="noopener noreferrer" className={`${greenButton} h-11 gap-2`}>
                        <MessageCircle className="w-4 h-4" aria-hidden /> WhatsApp support
                    </a>
                    <a href={`tel:+${siteConfig.whatsapp}`} className={`${darkButton} h-11 gap-2`}>
                        <Phone className="w-4 h-4" aria-hidden /> Call the shop
                    </a>
                </div>
                <dl className="mt-4 grid sm:grid-cols-2 gap-3 text-[14px]">
                    <div><dt className="text-slate-600 dark:text-slate-400">Order help</dt><dd className="font-medium text-slate-900 dark:text-white">{pretty(siteConfig.concierge)}</dd></div>
                    <div><dt className="text-slate-600 dark:text-slate-400">Shop line</dt><dd className="font-medium text-slate-900 dark:text-white">{pretty(siteConfig.whatsapp)}</dd></div>
                </dl>
                <button type="button" onClick={() => askAssistant('I need help with my order')} className="mt-4 text-[14px] text-sky-800 dark:text-sky-300 hover:underline">
                    Or ask Miss London, our shopping assistant
                </button>
            </Card>

            <Card title="Common questions">
                <ul className="-mx-4 sm:-mx-5 divide-y divide-slate-100 dark:divide-slate-800">
                    {TOPICS.map(t => (
                        <li key={t.href}>
                            <Link href={t.href} className="flex items-center gap-3 px-4 sm:px-5 h-12 text-[15px] text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800">
                                {t.href === '/track' && <Truck className="w-4 h-4 text-emerald-700" aria-hidden />}
                                <span className="flex-1">{t.label}</span>
                                <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden />
                            </Link>
                        </li>
                    ))}
                </ul>
            </Card>
        </div>
    );
}
