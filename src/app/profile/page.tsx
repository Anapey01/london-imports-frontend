'use client';

/**
 * Root Profile Page
 * The account hub (orders, buy again, keep shopping, settings), on phones and desktop.
 */
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import AccountHub from '@/components/profile/AccountHub';

export default function ProfilePage() {
    const router = useRouter();
    const logout = useAuthStore(s => s.logout);

    return (
        <div className="lg:max-w-3xl lg:mx-auto">
            <AccountHub
                onLogout={() => {
                    logout();
                    router.push('/');
                }}
            />
        </div>
    );
}
