'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Instagram, Facebook, Star, MapPin, Phone, Mail, ChevronDown } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { isBottomNavHidden } from '@/components/MobileBottomNav';

const columns: { title: string; links: [string, string][] }[] = [
    {
        title: 'Shop',
        links: [
            ['/products', 'Shop all products'],
            ['/reviews', 'Customer reviews'],
            ['/how-it-works', 'How it works'],
            ['/checker', 'WAEC results checker'],
            ['/blog', 'Our blog'],
            ['/download', 'Get the Android app'],
        ],
    },
    {
        title: 'Shipping & delivery',
        links: [
            ['/track', 'Track your order'],
            ['/shipping', 'Shipping services'],
            ['/shipping-policy', 'Shipping policy'],
            ['/pricing', 'Pricing'],
            ['/customs', 'Customs help'],
            ['/guide', 'Start an import business'],
        ],
    },
    {
        title: 'Our company',
        links: [
            ['/about', "About London's Imports"],
            ['/contact', 'Contact us'],
            ['/faq', 'Questions & answers'],
            ['/refunds', 'Refund policy'],
            ['/prohibited-items', 'Prohibited items'],
            ['/terms', 'Terms of use'],
            ['/privacy', 'Privacy policy'],
        ],
    },
];

const socialClass = 'w-11 h-11 md:w-9 md:h-9 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 hover:border-slate-400 dark:hover:text-white transition-colors';

const Footer = () => {
    const pathname = usePathname();

    // Hide footer on admin and dashboard routes
    if (pathname?.startsWith('/admin') || pathname?.startsWith('/dashboard')) {
        return null;
    }

    // Checkout keeps its own pay bar on phones, so the footer stays desktop-only there
    const mobileHidden = pathname?.startsWith('/checkout');
    // Room for the fixed bottom nav on phones
    const navGap = isBottomNavHidden(pathname) ? 'pb-6' : 'pb-24';

    const helpCard = (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-4 space-y-3 text-sm">
            <p className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-slate-500" />
                <span>{siteConfig.address}</span>
            </p>
            <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 shrink-0 text-slate-500" />
                <span className="text-slate-600 dark:text-slate-400">Support:</span>
                <a href={`https://wa.me/${siteConfig.whatsapp}`} target="_blank" rel="noopener" className="font-semibold text-sky-800 dark:text-sky-300 hover:underline">+{siteConfig.whatsapp}</a>
            </p>
            <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 shrink-0 text-slate-500" />
                <span className="text-slate-600 dark:text-slate-400">Order help:</span>
                <a href={`https://wa.me/${siteConfig.concierge}`} target="_blank" rel="noopener" className="font-semibold text-sky-800 dark:text-sky-300 hover:underline">+{siteConfig.concierge}</a>
            </p>
            <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 shrink-0 text-slate-500" />
                <a href={`mailto:${siteConfig.supportEmail}`} className="font-semibold text-sky-800 dark:text-sky-300 hover:underline break-all">{siteConfig.supportEmail}</a>
            </p>
            <Link href="/contact" className="mt-1 flex md:inline-flex h-11 md:h-10 px-5 items-center justify-center rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold">
                Contact us
            </Link>
        </div>
    );

    return (
        <footer className={`${mobileHidden ? 'hidden md:block' : ''} bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 font-sans`}>
            <div className={`max-w-7xl mx-auto px-5 md:px-6 lg:px-8 pt-10 md:py-12 ${navGap}`}>
                <div className="grid grid-cols-12 gap-8">
                    {/* Brand + contact */}
                    <div className="col-span-12 lg:col-span-3 space-y-5">
                        <Link href="/" className="flex items-center gap-3">
                            <span className="relative w-11 h-11 border border-slate-900 dark:border-white overflow-hidden shrink-0">
                                <Image src="/logo.jpg" alt="London's Imports" fill sizes="44px" className="object-cover" />
                            </span>
                            <span className="flex flex-col leading-none">
                                <span className="text-xl font-serif font-bold text-slate-900 dark:text-white">LONDON&apos;S</span>
                                <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Imports</span>
                            </span>
                        </Link>
                        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                            Shop from China, delivered to you in Ghana.
                        </p>
                        <div className="flex items-center gap-2">
                            <a href={siteConfig.socials.instagram} target="_blank" rel="noopener" className={socialClass} aria-label="Instagram">
                                <Instagram className="w-4 h-4" strokeWidth={1.75} />
                            </a>
                            <a href={siteConfig.socials.tiktok} target="_blank" rel="noopener" className={socialClass} aria-label="TikTok">
                                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" /></svg>
                            </a>
                            <a href={siteConfig.socials.facebook} target="_blank" rel="noopener" className={socialClass} aria-label="Facebook">
                                <Facebook className="w-4 h-4" strokeWidth={1.75} />
                            </a>
                            <a href="https://www.trustpilot.com/review/londonsimports.com" target="_blank" rel="noopener" className={socialClass} aria-label="Trustpilot reviews">
                                <Star className="w-4 h-4" strokeWidth={1.75} />
                            </a>
                        </div>
                    </div>

                    {/* Phones: link groups fold away */}
                    <div className="col-span-12 md:hidden border-t border-slate-200 dark:border-slate-800">
                        {columns.map((col) => (
                            <details key={col.title} className="group border-b border-slate-200 dark:border-slate-800">
                                <summary className="flex items-center justify-between py-4 text-base font-semibold text-slate-900 dark:text-white cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                                    {col.title}
                                    <ChevronDown className="w-5 h-5 text-slate-500 transition-transform group-open:rotate-180" />
                                </summary>
                                <ul className="pb-4 space-y-1">
                                    {col.links.map(([href, label]) => (
                                        <li key={href}>
                                            <Link href={href} className="block py-2 text-[15px] text-slate-600 dark:text-slate-400">
                                                {label}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </details>
                        ))}
                        <details className="group border-b border-slate-200 dark:border-slate-800">
                            <summary className="flex items-center justify-between py-4 text-base font-semibold text-slate-900 dark:text-white cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                                Need help?
                                <ChevronDown className="w-5 h-5 text-slate-500 transition-transform group-open:rotate-180" />
                            </summary>
                            <div className="pb-5">{helpCard}</div>
                        </details>
                    </div>

                    {columns.map((col) => (
                        <nav key={col.title} aria-label={col.title} className="hidden md:block col-span-4 lg:col-span-2">
                            <h2 className="text-[15px] font-bold text-slate-900 dark:text-white mb-3">{col.title}</h2>
                            <ul className="space-y-2">
                                {col.links.map(([href, label]) => (
                                    <li key={href}>
                                        <Link href={href} className="text-sm text-slate-600 dark:text-slate-400 hover:text-sky-800 dark:hover:text-sky-300 hover:underline">
                                            {label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    ))}

                    {/* Help (desktop; phones get it in the fold-out list) */}
                    <div className="hidden md:block col-span-12 lg:col-span-3">
                        <h2 className="text-[15px] font-bold text-slate-900 dark:text-white mb-3">Need help?</h2>
                        {helpCard}
                    </div>
                </div>

                <div className="mt-6 md:mt-10 md:pt-6 md:border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse md:flex-row md:items-center justify-between gap-2 md:gap-6 text-sm text-slate-500 dark:text-slate-400">
                    <p>&copy; {new Date().getFullYear()} London&apos;s Imports. All rights reserved.</p>
                    <p>Pay with MTN MoMo, Visa / Mastercard or Hubtel.</p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
