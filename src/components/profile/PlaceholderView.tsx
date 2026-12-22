'use client';

import React from 'react';

// Placeholder View
const PlaceholderView = ({ title, icon }: { title: string; icon: React.ReactNode }) => {
    return (
        <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
            <div className="mb-6 text-content-secondary opacity-30">
                <div className="w-16 h-16">
                    {icon}
                </div>
            </div>
            <h2 className="text-xl font-semibold tracking-tight mb-2 text-content-primary">{title}</h2>
            <p className="text-xs font-semibold max-w-sm text-content-secondary leading-relaxed">
                This feature is currently under development. We&apos;re working to bring you the best {(title || '').toLowerCase()} experience.
            </p>
        </div>
    );
};

export default PlaceholderView;
