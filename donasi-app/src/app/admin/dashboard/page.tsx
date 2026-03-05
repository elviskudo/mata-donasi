'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
    LayoutDashboard,
    ChevronDown,
    HandHeart,
    Settings,
    LogOut,
    Edit,
    Trash2,
    ChevronRight,
    TrendingUp,
    Clock,
    Banknote,
    CreditCard,
    Users,
    Plus
} from 'lucide-react';
import styles from './dashboard.module.css';
import { Alert, Toast } from '@/utils/swal';

// Utility to format number to IDR string (e.g., 1000000 -> RP 1.000.000)
const formatToIDR = (value: string | number) => {
    if (!value) return 'RP 0';
    const numeric = typeof value === 'string' ? value.replace(/[^0-9]/g, '') : value.toString();
    if (!numeric) return 'RP 0';
    return 'RP ' + Number(numeric).toLocaleString('id-ID');
};

// Utility to parse formatted string back to number (e.g., RP 1.000.000 -> 1000000)
const parseFormattedNumeric = (value: string) => {
    return Number(value.replace(/[^0-9]/g, '')) || 0;
};


interface Campaign {
    id: string;
    title: string;
    description: string;
    targetAmount: number;
    currentAmount: number;
    category: string;
    categoryDetail: string;
    status: string;
    createdAt: string;
    updatedAt: string;
    deadline?: string;
}

export default function AdminDashboard() {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [recentCampaigns, setRecentCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<any>(null);
    const router = useRouter();
    useEffect(() => {
        const isAdmin = localStorage.getItem('isAdminLoggedIn');
        const token = localStorage.getItem('token');
        const userStr = localStorage.getItem('admin_user');

        if (!isAdmin || !token || !userStr) {
            router.push('/admin/login');
        } else {
            const user = JSON.parse(userStr);
            if (user.role !== 'ADMIN' && user.role !== 'OWNER' && user.role !== 'MANAJEMEN') {
                router.push('/admin/login');
            } else {
                setUser(user);
                fetchCampaigns();
            }
        }
    }, []);

    const fetchCampaigns = async () => {
        try {
            const res = await fetch('http://localhost:3001/campaigns');
            if (res.ok) {
                const response = await res.json();
                if (response.success && Array.isArray(response.data)) {
                    setCampaigns(response.data);
                    setRecentCampaigns(response.data.slice(0, 5)); // Top 5
                }
            }
        } catch (error) {
            console.error("Failed to fetch campaigns", error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('isAdminLoggedIn');
        localStorage.removeItem('token');
        localStorage.removeItem('admin_user');
        router.push('/admin/login');
    };

    if (loading) return <div className={styles.loading}>Memuat Data Dashboard...</div>;

    return (
        <div className={styles.dashboardContainer}>
            {/* Sidebar */}
            <aside className={styles.sidebar}>
                <div className={styles.sidebarTitle}>
                    <HandHeart size={28} color="#0070f3" />
                    MataDonasi Admin
                </div>

                <nav className={styles.nav}>
                    <details className={styles.navDetails} open>
                        <summary className={styles.navCategory}>Utama <ChevronDown size={14} /></summary>
                        <div className={styles.navGroup}>
                            <a href="/admin/dashboard" className={`${styles.navItem} ${styles.navItemActive}`}>
                                <LayoutDashboard size={20} /> Dashboard
                            </a>
                            {(user?.role === 'ADMIN' || user?.role === 'OWNER') && (
                                <>
                                    <a href="/admin/campaigns" className={`${styles.navItem}`}>
                                        <HandHeart size={20} /> Kampanye
                                    </a>
                                    <a href="/admin/donors" className={`${styles.navItem}`}>
                                        <Users size={20} /> Donatur & Doa
                                    </a>
                                </>
                            )}
                        </div>
                    </details>

                    {(user?.role === 'MANAJEMEN' || user?.role === 'OWNER') && (
                        <details className={styles.navDetails} open>
                            <summary className={styles.navCategory}>Keuangan <ChevronDown size={14} /></summary>
                            <div className={styles.navGroup}>
                                <a href="/admin/disbursements" className={`${styles.navItem}`}>
                                    <Banknote size={20} /> Dana Kampanye
                                </a>
                                <a href="/admin/wallet-withdrawals" className={`${styles.navItem}`}>
                                    <CreditCard size={20} /> Tarik Saldo User
                                </a>
                                <a href="/admin/bank-queue" className={`${styles.navItem}`}>
                                    <Clock size={20} /> Antrean Bank
                                </a>
                            </div>
                        </details>
                    )}

                    <details className={styles.navDetails} open>
                        <summary className={styles.navCategory}>Umum <ChevronDown size={14} /></summary>
                        <div className={styles.navGroup}>
                            {user?.role === 'OWNER' && (
                                <a href="/admin/team" className={`${styles.navItem}`}>
                                    <Users size={20} /> Manajemen Tim
                                </a>
                            )}
                            <a href="/admin/settings" className={`${styles.navItem}`}>
                                <Settings size={20} /> Pengaturan
                            </a>
                        </div>
                    </details>
                </nav>

                <button onClick={handleLogout} className={styles.logoutBtn}>
                    <LogOut size={20} /> Logout
                </button>
            </aside>

            {/* Main Content */}
            <main className={styles.mainContent}>
                <header className={styles.header}>
                    <h1 className={styles.headerTitle}>Dashboard Overview</h1>
                    <button
                        className={styles.saveBtn}
                        onClick={() => router.push('/admin/create-campaign')}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                    >
                        <Plus size={18} /> Buat Kampanye Baru (Live Report)
                    </button>
                </header>

                <div className={styles.statsGrid}>
                    <div className={styles.statCard}>
                        <div className={styles.statLabel}>Total Kampanye</div>
                        <div className={styles.statValue}>{campaigns.length}</div>
                    </div>
                    {(() => {
                        const totalCollected = campaigns.reduce((acc, curr) => acc + Number(curr.currentAmount || 0), 0);
                        const totalRemaining = campaigns.reduce((acc, curr) => acc + (Number(curr.targetAmount || 0) - Number(curr.currentAmount || 0)), 0);

                        const getDynamicFontSize = (val: number) => {
                            const len = val.toLocaleString('id-ID').length + 3; // +3 for "Rp "
                            if (len > 24) return '0.9rem';
                            if (len > 20) return '1.1rem';
                            if (len > 16) return '1.3rem';
                            if (len > 12) return '1.5rem';
                            return '1.75rem';
                        };

                        return (
                            <>
                                <div className={styles.statCard}>
                                    <div className={styles.statLabel}>Dana Terkumpul</div>
                                    <div className={styles.statValue} style={{ fontSize: getDynamicFontSize(totalCollected) }}>
                                        Rp {totalCollected.toLocaleString('id-ID')}
                                    </div>
                                </div>
                                <div className={styles.statCard}>
                                    <div className={styles.statLabel}>Target Tersisa</div>
                                    <div className={styles.statValue} style={{ fontSize: getDynamicFontSize(totalRemaining) }}>
                                        Rp {totalRemaining.toLocaleString('id-ID')}
                                    </div>
                                </div>
                            </>
                        );
                    })()}
                </div>

                <div className={styles.tableContainer} style={{ marginTop: '2rem' }}>
                    <div style={{ padding: '1.5rem', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#333' }}>Kampanye Terbaru</h3>
                        <a href="/admin/campaigns" style={{ fontSize: '0.9rem', color: '#0070f3', textDecoration: 'none', fontWeight: 500 }}>Lihat Semua →</a>
                    </div>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>JUDUL KAMPANYE</th>
                                <th>KATEGORI</th>
                                <th>TARGET</th>
                                <th>TERKUMPUL</th>
                                <th>STATUS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {[...recentCampaigns]
                                .sort((a, b) => {
                                    const aCurrent = Number(a.currentAmount || 0);
                                    const aTarget = Number(a.targetAmount || 0);
                                    const aReached = aCurrent >= aTarget;
                                    const aDeadline = a.deadline ? new Date(a.deadline) : null;
                                    const aExpired = aDeadline ? aDeadline < new Date() : false;
                                    const aWithdrawn = a.status === 'WITHDRAWN';

                                    const bCurrent = Number(b.currentAmount || 0);
                                    const bTarget = Number(b.targetAmount || 0);
                                    const bReached = bCurrent >= bTarget;
                                    const bDeadline = b.deadline ? new Date(b.deadline) : null;
                                    const bExpired = bDeadline ? bDeadline < new Date() : false;
                                    const bWithdrawn = b.status === 'WITHDRAWN';

                                    const aActionable = (aReached || aExpired) && !aWithdrawn;
                                    const bActionable = (bReached || bExpired) && !bWithdrawn;

                                    if (aActionable && !bActionable) return -1;
                                    if (!aActionable && bActionable) return 1;

                                    if (aWithdrawn && !bWithdrawn) return 1;
                                    if (!aWithdrawn && bWithdrawn) return -1;

                                    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
                                })
                                .slice(0, 5)
                                .map((camp) => (
                                    <tr key={camp.id}>
                                        <td className={styles.campaignName} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#0070f3' }}></div>
                                            {camp.title}
                                        </td>
                                        <td>
                                            <span style={{ padding: '4px 10px', background: '#f5f5f5', borderRadius: 20, fontSize: 12, color: '#666' }}>
                                                {camp.categoryDetail || camp.category}
                                            </span>
                                        </td>
                                        <td>Rp {Number(camp.targetAmount).toLocaleString('id-ID')}</td>
                                        <td>Rp {Number(camp.currentAmount).toLocaleString('id-ID')}</td>
                                        <td>
                                            {(() => {
                                                const currentVal = Number(camp.currentAmount || 0);
                                                const targetVal = Number(camp.targetAmount || 0);
                                                const isTargetReached = currentVal >= targetVal;
                                                const isWithdrawn = camp.status === 'WITHDRAWN';
                                                const deadlineDate = camp.deadline ? new Date(camp.deadline) : null;
                                                const isExpired = deadlineDate ? deadlineDate < new Date() : false;

                                                if (isWithdrawn) {
                                                    return (
                                                        <span className={styles.badge} style={{ background: '#f0fdf4', color: '#166534', padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: 700, border: '1px solid #bbf7d0' }}>
                                                            Dana Cair
                                                        </span>
                                                    );
                                                }

                                                if (isTargetReached) {
                                                    return (
                                                        <span className={styles.badge} style={{ background: '#dcfce7', color: '#15803d', padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>
                                                            Target Tercapai
                                                        </span>
                                                    );
                                                }

                                                if (isExpired) {
                                                    return (
                                                        <span className={styles.badge} style={{ background: '#fee2e2', color: '#dc2626', padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>
                                                            Target Tidak Terpenuhi
                                                        </span>
                                                    );
                                                }

                                                return (
                                                    <span className={styles.badgeActive}>
                                                        {camp.status || 'Aktif'}
                                                    </span>
                                                );
                                            })()}
                                        </td>
                                    </tr>
                                ))}
                            {recentCampaigns.length === 0 && (
                                <tr>
                                    <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: '#999' }}>Belum ada kampanye</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </main>
        </div>
    );
}
