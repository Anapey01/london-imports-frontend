'use client';

import React from 'react';
import CheckoutStep, { fieldClass, labelClass, primaryButton } from './CheckoutStep';

type Delivery = { address: string; city: string; region: string; delivery_gps: string; notes: string };

interface DeliveryDetailsProps {
    orderNumberParam: string | null;
    delivery: Delivery;
    setDelivery: (delivery: Delivery) => void;
    saveAddress: boolean;
    setSaveAddress: (val: boolean) => void;
    activeStep: number;
    setActiveStep: (step: number) => void;
}

export const REGIONS = ['Greater Accra', 'Ashanti', 'Western', 'Central', 'Eastern', 'Northern', 'Volta', 'Upper East', 'Upper West', 'Bono'];

const DeliveryDetails = ({ orderNumberParam, delivery, setDelivery, saveAddress, setSaveAddress, activeStep, setActiveStep }: DeliveryDetailsProps) => {
    const [local, setLocal] = React.useState(delivery);

    // Follow the parent when it loads a saved or account address
    React.useEffect(() => {
        setLocal(delivery);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [delivery.address, delivery.city, delivery.region, delivery.delivery_gps, delivery.notes]);

    const commit = () => setDelivery(local);
    const set = (k: keyof Delivery) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setLocal({ ...local, [k]: e.target.value });
    const complete = Boolean(local.address && local.city && local.region);
    const saved = delivery.address && delivery.city && delivery.region;

    return (
        <CheckoutStep
            n={1}
            title="Delivery address"
            open={activeStep === 1}
            summary={saved ? <>{delivery.address}, {delivery.city}, {delivery.region}</> : 'Add where we should deliver'}
            onChange={orderNumberParam ? undefined : () => setActiveStep(1)}
        >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                    <label htmlFor="ship-address" className={labelClass}>Street address</label>
                    <input id="ship-address" name="address" autoComplete="shipping street-address" value={local.address} onChange={set('address')} onBlur={commit} placeholder="House number, street, area" required className={fieldClass} />
                </div>
                <div>
                    <label htmlFor="ship-city" className={labelClass}>City or town</label>
                    <input id="ship-city" name="city" autoComplete="shipping address-level2" value={local.city} onChange={set('city')} onBlur={commit} placeholder="e.g. Accra" required className={fieldClass} />
                </div>
                <div>
                    <label htmlFor="ship-region" className={labelClass}>Region</label>
                    <select
                        id="ship-region"
                        name="region"
                        autoComplete="shipping address-level1"
                        value={local.region}
                        onChange={e => { const next = { ...local, region: e.target.value }; setLocal(next); setDelivery(next); }}
                        required
                        className={`${fieldClass} cursor-pointer`}
                    >
                        <option value="">Choose a region</option>
                        {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                </div>
                <div>
                    <label htmlFor="ship-gps" className={labelClass}>Ghana Post GPS <span className="font-normal text-slate-500">(optional)</span></label>
                    <input id="ship-gps" name="delivery_gps" value={local.delivery_gps || ''} onChange={set('delivery_gps')} onBlur={commit} placeholder="GA-183-9023" className={`${fieldClass} uppercase`} />
                </div>
                <div className="md:col-span-2">
                    <label htmlFor="ship-notes" className={labelClass}>Delivery notes <span className="font-normal text-slate-500">(optional)</span></label>
                    <textarea id="ship-notes" name="notes" value={local.notes} onChange={set('notes')} onBlur={commit} rows={2} placeholder="e.g. Call when you arrive" className={`${fieldClass} h-auto py-2.5 resize-none`} />
                </div>
            </div>

            {!orderNumberParam && (
                <label htmlFor="save-address" className="mt-4 flex items-center gap-2.5 w-fit cursor-pointer text-[15px] text-slate-800 dark:text-slate-200">
                    <input id="save-address" type="checkbox" checked={saveAddress} onChange={e => setSaveAddress(e.target.checked)} className="w-4 h-4 accent-emerald-700" />
                    Save as my default address
                </label>
            )}

            <button type="button" disabled={!complete} onClick={() => { commit(); setActiveStep(2); }} className={`mt-5 ${primaryButton}`}>
                Use this address
            </button>
        </CheckoutStep>
    );
};

export default DeliveryDetails;
