'use client';

import { AdminProduct } from '@/types';

interface ProductStatsProps {
    products: AdminProduct[];
    isDark: boolean;
}

const ProductStats = ({ products }: ProductStatsProps) => {
    const stats = [
        { label: 'Total products', value: products.length },
        { label: 'Pre-orders', value: products.filter((p) => p.preOrder).length },
        { label: 'Active products', value: products.filter((p) => p.status === 'ACTIVE').length },
        { label: 'Pending approval', value: products.filter((p) => p.status === 'PENDING').length },
    ];

    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-slate-100 border border-slate-200">
            {stats.map((stat, i) => (
                <div key={i} className="p-3.5 sm:p-6 md:p-8 bg-white space-y-1 sm:space-y-2 min-w-0">
                    <p className="text-2xl sm:text-3xl font-bold text-slate-950 tabular-nums">
                        {stat.value.toString().padStart(2, '0')}
                    </p>
                    <p className="text-xs sm:text-xs font-semibold text-slate-400 truncate">
                        {stat.label}
                    </p>
                </div>
            ))}
        </div>
    );
};

export default ProductStats;
