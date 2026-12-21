'use client';

/**
 * Your delivery address: the one checkout fills in for you.
 * Saved to your account, so it follows you to any device.
 */
import { useState } from 'react';
import { MapPin } from 'lucide-react';
import type { User } from '@/types';
import { authAPI } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/components/Toast';
import { REGIONS } from '@/components/checkout/DeliveryDetails';
import { fieldClass, labelClass } from '@/components/checkout/CheckoutStep';
import { PageTitle, Card, greenButton, outlineButton } from './AccountUI';

export default function AddressesView({ user }: { user: User }) {
    const { fetchUser } = useAuthStore();
    const { showToast } = useToast();
    const hasAddress = !!(user.address || user.city || user.region);
    const [editing, setEditing] = useState(!hasAddress);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({
        address: user.address || '',
        city: user.city || '',
        region: user.region || '',
        ghana_post_gps: user.ghana_post_gps || '',
    });
    const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm(f => ({ ...f, [k]: e.target.value }));

    const save = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            await authAPI.updateProfile(form);
            await fetchUser();
            setEditing(false);
            showToast('Address saved', 'success');
        } catch {
            showToast('Could not save the address. Please try again.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const name = [user.first_name, user.last_name].filter(Boolean).join(' ');

    return (
        <div className="pb-16 max-w-3xl">
            <PageTitle title="Your addresses" sub="We fill this in for you at checkout. You can still change it for any single order." />

            <Card>
                {editing ? (
                    <form onSubmit={save} className="space-y-4">
                        <h2 className="text-[18px] font-bold text-slate-900 dark:text-white">{hasAddress ? 'Edit your address' : 'Add your delivery address'}</h2>
                        <div>
                            <label htmlFor="addr-street" className={labelClass}>Street address</label>
                            <input id="addr-street" value={form.address} onChange={set('address')} className={fieldClass} placeholder="House number, street, area, landmark" required autoComplete="street-address" />
                        </div>
                        <div className="grid sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="addr-city" className={labelClass}>City or town</label>
                                <input id="addr-city" value={form.city} onChange={set('city')} className={fieldClass} placeholder="e.g. Accra" required autoComplete="address-level2" />
                            </div>
                            <div>
                                <label htmlFor="addr-region" className={labelClass}>Region</label>
                                <select id="addr-region" value={form.region} onChange={set('region')} className={fieldClass} required>
                                    <option value="">Choose a region</option>
                                    {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                                    {form.region && !REGIONS.includes(form.region) && <option value={form.region}>{form.region}</option>}
                                </select>
                            </div>
                        </div>
                        <div className="sm:max-w-xs">
                            <label htmlFor="addr-gps" className={labelClass}>Ghana Post GPS <span className="font-normal text-slate-500">(optional)</span></label>
                            <input id="addr-gps" value={form.ghana_post_gps} onChange={set('ghana_post_gps')} className={fieldClass} placeholder="GA-000-0000" />
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1">
                            <button type="submit" disabled={saving} className={greenButton}>{saving ? 'Saving…' : 'Save address'}</button>
                            {hasAddress && <button type="button" onClick={() => setEditing(false)} className={outlineButton}>Cancel</button>}
                        </div>
                    </form>
                ) : (
                    <div className="flex items-start gap-3">
                        <MapPin className="w-5 h-5 mt-0.5 shrink-0 text-emerald-700" aria-hidden />
                        <div className="flex-1 min-w-0 text-[15px] text-slate-800 dark:text-slate-200 leading-relaxed">
                            <p className="text-[13px] font-bold text-emerald-800 dark:text-emerald-400">Default address</p>
                            {name && <p className="font-bold text-slate-900 dark:text-white">{name}</p>}
                            <p>{user.address}</p>
                            <p>{[user.city, user.region].filter(Boolean).join(', ')}</p>
                            {user.ghana_post_gps && <p>GPS: {user.ghana_post_gps}</p>}
                            {user.phone && <p>Phone: {user.phone}</p>}
                        </div>
                        <button type="button" onClick={() => setEditing(true)} className={outlineButton}>Edit</button>
                    </div>
                )}
            </Card>
        </div>
    );
}
