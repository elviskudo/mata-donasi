'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
    LayoutDashboard,
    HandHeart,
    Settings,
    LogOut,
    Edit,
    Trash2,
    Plus,
    Users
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
}

export default function AdminDashboard() {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [recentCampaigns, setRecentCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    useEffect(() => {
        const isAdmin = localStorage.getItem('isAdminLoggedIn');
        const token = localStorage.getItem('token');
        const userStr = localStorage.getItem('admin_user');

        if (!isAdmin || !token || !userStr) {
            router.push('/admin/login');
        } else {
            const user = JSON.parse(userStr);
            if (user.role !== 'ADMIN') {
                router.push('/admin/login');
            } else {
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
                    <a href="/admin/dashboard" className={`${styles.navItem} ${styles.navItemActive}`}>
                        <LayoutDashboard size={20} /> Dashboard
                    </a>
                    <a href="/admin/campaigns" className={styles.navItem}>
                        <HandHeart size={20} /> Kampanye
                    </a>
                    <a href="/admin/donors" className={styles.navItem}>
                        <Users size={20} /> Donatur & Doa
                    </a>
                    <a href="#" className={styles.navItem}>
                        <Settings size={20} /> Pengaturan
                    </a>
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
                    <div className={styles.statCard}>
                        <div className={styles.statLabel}>Dana Terkumpul</div>
                        <div className={styles.statValue}>
                            Rp {campaigns.reduce((acc, curr) => acc + Number(curr.currentAmount || 0), 0).toLocaleString('id-ID')}
                        </div>
                    </div>
                    <div className={styles.statCard}>
                        <div className={styles.statLabel}>Target Tersisa</div>
                        <div className={styles.statValue}>
                            Rp {campaigns.reduce((acc, curr) => acc + (Number(curr.targetAmount || 0) - Number(curr.currentAmount || 0)), 0).toLocaleString('id-ID')}
                        </div>
                    </div>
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
                            {recentCampaigns.map((camp) => (
                                <tr key={camp.id}>
                                    <td className={styles.campaignName} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        {/* Simple color dot based on index for visuals */}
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
                                            const createdAt = new Date(camp.createdAt);
                                            const now = new Date();
                                            const diffTime = Math.abs(now.getTime() - createdAt.getTime());
                                            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                                            if (diffDays > 50 && camp.currentAmount < (camp.targetAmount * 0.1)) {
                                                return (
                                                    <span className={`${styles.badge} ${styles.badgeFailed}`}>
                                                        Gagal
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
        </div >
    );
}
