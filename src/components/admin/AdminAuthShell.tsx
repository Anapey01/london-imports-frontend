/**
 * Shared frame for the admin sign-in pages: the shop's logo above a white card,
 * matching the store's checkout and account pages.
 */
import Link from 'next/link';
import Image from 'next/image';

export default function AdminAuthShell({
    title,
    sub,
    children,
    footer,
}: {
    title: string;
    sub?: string;
    children: React.ReactNode;
    footer?: React.ReactNode;
}) {
    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center px-4 py-10 sm:py-16">
            <Link href="/" className="flex items-center gap-3 mb-8">
                <span className="relative w-11 h-11 border border-slate-900 dark:border-slate-600 overflow-hidden">
                    <Image src="/logo.jpg" alt="London's Imports" fill sizes="44px" className="object-cover" priority />
                </span>
                <span className="flex flex-col leading-none">
                    <span className="text-2xl font-serif font-bold text-slate-900 dark:text-white">LONDON&apos;S</span>
                    <span className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">Imports admin</span>
                </span>
            </Link>

            <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
                <h1 className="text-2xl font-bold text-inherit text-slate-900 dark:text-white">{title}</h1>
                {sub && <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{sub}</p>}
                <div className="mt-6">{children}</div>
            </div>

            {footer && <div className="w-full max-w-md mt-6 text-sm">{footer}</div>}
        </div>
    );
}
