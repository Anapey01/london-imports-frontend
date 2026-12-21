'use client';

/**
 * Root Profile Page
 * On mobile: the account hub (orders, buy again, keep shopping, settings).
 * On desktop: Redirects to Overview dashboard.
 */
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import AccountHub from '@/components/profile/AccountHub';

export default function ProfilePage() {
    const router = useRouter();
    const logout = useAuthStore(s => s.logout);

    useEffect(() => {
        // On desktop, we don't want a "blank" overview, so we redirect to the actual overview
        if (window.innerWidth >= 1024) {
            router.replace('/profile/overview');
        }
    }, [router]);

    return (
        <div className="lg:hidden">
            <AccountHub
                onLogout={() => {
                    logout();
                    router.push('/');
                }}
            />
        </div>
    );
}
