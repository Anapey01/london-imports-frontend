'use client';

/**
 * Login & security: your details, password, notifications and signing out.
 * The delivery address lives on the Addresses page.
 */
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { User } from '@/types';
import { authAPI } from '@/lib/api';
import { siteConfig } from '@/config/site';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/components/Toast';
import { fieldClass, labelClass } from '@/components/checkout/CheckoutStep';
import { PageTitle, Card, greenButton, outlineButton, linkClass } from './AccountUI';

type Prefs = 'email_notifications' | 'sms_notifications' | 'whatsapp_notifications';

function Toggle({ id, label, hint, checked, onChange }: { id: string; label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
    return (
        <label htmlFor={id} className="flex items-center justify-between gap-4 py-3 cursor-pointer">
            <span>
                <span className="block text-[15px] font-medium text-slate-900 dark:text-white">{label}</span>
                <span className="block text-[13px] text-slate-600 dark:text-slate-400">{hint}</span>
            </span>
            <span className="relative shrink-0">
                <input id={id} type="checkbox" role="switch" checked={checked} onChange={e => onChange(e.target.checked)} className="peer sr-only" />
                <span className="block w-11 h-6 rounded-full bg-slate-300 dark:bg-slate-700 peer-checked:bg-emerald-700 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-700/40" />
                <span className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
            </span>
        </label>
    );
}

export default function SettingsView({ user }: { user: User }) {
    const { fetchUser, logout } = useAuthStore();
    const { showToast } = useToast();
    const router = useRouter();

    const [details, setDetails] = useState({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        phone: user.phone || '',
        date_of_birth: user.date_of_birth || '',
    });
    const [prefs, setPrefs] = useState<Record<Prefs, boolean>>({
        email_notifications: user.email_notifications ?? true,
        sms_notifications: user.sms_notifications ?? true,
        whatsapp_notifications: user.whatsapp_notifications ?? false,
    });
    const [savingDetails, setSavingDetails] = useState(false);
    const [pw, setPw] = useState({ old_password: '', new_password: '' });
    const [savingPw, setSavingPw] = useState(false);
    const [pwError, setPwError] = useState('');

    const saveDetails = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingDetails(true);
        try {
            await authAPI.updateProfile({ ...details, date_of_birth: details.date_of_birth || null });
            await fetchUser();
            showToast('Your details are saved', 'success');
        } catch {
            showToast('Could not save your details. Please try again.', 'error');
        } finally {
            setSavingDetails(false);
        }
    };

    const savePref = async (key: Prefs, value: boolean) => {
        setPrefs(p => ({ ...p, [key]: value }));
        try {
            await authAPI.updateProfile({ [key]: value });
            await fetchUser();
        } catch {
            setPrefs(p => ({ ...p, [key]: !value }));
            showToast('Could not update notifications. Please try again.', 'error');
        }
    };

    const changePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingPw(true);
        setPwError('');
        try {
            await authAPI.changePassword(pw);
            setPw({ old_password: '', new_password: '' });
            showToast('Password changed', 'success');
        } catch (err: unknown) {
            const data = (err as { response?: { data?: Record<string, unknown> } }).response?.data || {};
            const first = Object.values(data).flat()[0];
            setPwError(typeof first === 'string' ? first : 'Could not change your password. Please check and try again.');
        } finally {
            setSavingPw(false);
        }
    };

    const signOut = async () => {
        await logout();
        router.push('/');
    };

    return (
        <div className="pb-16 max-w-3xl space-y-4">
            <PageTitle title="Login & security" />

            <Card title="Your details">
                <form onSubmit={saveDetails} className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="set-first" className={labelClass}>First name</label>
                            <input id="set-first" value={details.first_name} onChange={e => setDetails(d => ({ ...d, first_name: e.target.value }))} className={fieldClass} autoComplete="given-name" />
                        </div>
                        <div>
                            <label htmlFor="set-last" className={labelClass}>Last name</label>
                            <input id="set-last" value={details.last_name} onChange={e => setDetails(d => ({ ...d, last_name: e.target.value }))} className={fieldClass} autoComplete="family-name" />
                        </div>
                        <div>
                            <label htmlFor="set-email" className={labelClass}>Email</label>
                            <input id="set-email" value={user.email || ''} readOnly className={`${fieldClass} bg-slate-50 dark:bg-slate-900 text-slate-500`} />
                            <p className="mt-1 text-[13px] text-slate-500">You sign in with this email. It can&apos;t be changed here.</p>
                        </div>
                        <div>
                            <label htmlFor="set-phone" className={labelClass}>Phone number</label>
                            <input id="set-phone" type="tel" value={details.phone} onChange={e => setDetails(d => ({ ...d, phone: e.target.value }))} className={fieldClass} placeholder="024 000 0000" autoComplete="tel" />
                        </div>
                        <div>
                            <label htmlFor="set-dob" className={labelClass}>Date of birth <span className="font-normal text-slate-500">(optional)</span></label>
                            <input id="set-dob" type="date" value={details.date_of_birth} onChange={e => setDetails(d => ({ ...d, date_of_birth: e.target.value }))} className={fieldClass} />
                        </div>
                    </div>
                    <button type="submit" disabled={savingDetails} className={greenButton}>{savingDetails ? 'Saving…' : 'Save details'}</button>
                </form>
            </Card>

            <Card title="Password">
                <form onSubmit={changePassword} className="space-y-4 sm:max-w-sm">
                    <div>
                        <label htmlFor="pw-old" className={labelClass}>Current password</label>
                        <input id="pw-old" type="password" value={pw.old_password} onChange={e => setPw(p => ({ ...p, old_password: e.target.value }))} className={fieldClass} autoComplete="current-password" required />
                    </div>
                    <div>
                        <label htmlFor="pw-new" className={labelClass}>New password</label>
                        <input id="pw-new" type="password" value={pw.new_password} onChange={e => setPw(p => ({ ...p, new_password: e.target.value }))} className={fieldClass} autoComplete="new-password" minLength={8} required />
                        <p className="mt-1 text-[13px] text-slate-500">At least 8 characters.</p>
                    </div>
                    {pwError && <p role="alert" className="text-[14px] text-red-700 dark:text-red-400">{pwError}</p>}
                    <div className="flex flex-wrap items-center gap-4">
                        <button type="submit" disabled={savingPw} className={greenButton}>{savingPw ? 'Changing…' : 'Change password'}</button>
                        <Link href="/password-reset" className={`text-[14px] ${linkClass}`}>Forgot it, or signed up with Google?</Link>
                    </div>
                </form>
            </Card>

            <Card title="Notifications">
                <p className="text-[14px] text-slate-600 dark:text-slate-400">How we tell you about your orders.</p>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    <Toggle id="n-email" label="Email" hint="Order confirmations and updates" checked={prefs.email_notifications} onChange={v => savePref('email_notifications', v)} />
                    <Toggle id="n-sms" label="SMS" hint="Text messages about delivery" checked={prefs.sms_notifications} onChange={v => savePref('sms_notifications', v)} />
                    <Toggle id="n-wa" label="WhatsApp" hint="Updates on WhatsApp" checked={prefs.whatsapp_notifications} onChange={v => savePref('whatsapp_notifications', v)} />
                </div>
            </Card>

            <Card>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <button type="button" onClick={signOut} className={outlineButton}>Sign out</button>
                    <a
                        href={`https://wa.me/${siteConfig.concierge}?text=${encodeURIComponent("Hello London's Imports, I'd like to close my account.")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`text-[14px] ${linkClass}`}
                    >
                        Want to close your account? Message us
                    </a>
                </div>
            </Card>
        </div>
    );
}
