'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
    Clock,
    CreditCard,
    HandHeart,
    Users,
    Settings,
    Banknote,
    LayoutDashboard,
    ChevronDown,
    LogOut,
    Check,
    Search
} from 'lucide-react';
import { Alert, Toast } from '@/utils/swal';
import styles from '../dashboard/dashboard.module.css';

const formatToIDR = (value: number) => {
    return 'RP ' + Number(value).toLocaleString('id-ID');
};

interface WithdrawalRequest {
    id: string;
    userId: string;
    amount: number;
    bankName: string;
    bankAccountNumber: string;
    bankAccountName: string;
    status: 'APPROVED';
    invoiceNo: string;
    adminNotes: string | null;
    createdAt: string;
    user: {
        name: string;
        email: string;
    }
}

export default function BankQueuePage() {
    const [requests, setRequests] = useState<WithdrawalRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        const checkAuth = () => {
            const isAdmin = localStorage.getItem('isAdminLoggedIn');
            const token = localStorage.getItem('token');
            const storedAdmin = localStorage.getItem('admin_user');

            if (!isAdmin || !token || !storedAdmin) {
                router.push('/admin/login');
                return false;
            }

            const userData = JSON.parse(storedAdmin);
            if (userData.role !== 'MANAJEMEN' && userData.role !== 'OWNER') {
                router.push('/admin/login');
                return false;
            }

            setUser(userData);
            return true;
        };

        if (checkAuth()) {
            fetchQueue();
        }
    }, [router]);

    const fetchQueue = async () => {
        try {
            const res = await fetch('http://localhost:3001/wallet/withdrawals/bank-queue', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            if (res.ok) {
                const response = await res.json();
                setRequests(response.data || response || []);
            }
        } catch (error) {
            console.error("Failed to fetch bank queue", error);
        } finally {
            setLoading(false);
        }
    };

    const handleComplete = async (id: string) => {
        const { value: ref } = await Alert.fire({
            title: 'Konfirmasi Transfer?',
            text: 'Klik oke jika dana sudah berhasil ditransfer via sistem perbankan.',
            input: 'text',
            inputLabel: 'Referensi Bank',
            inputPlaceholder: 'Masukan No. Referensi Transfer...',
            showCancelButton: true,
            confirmButtonText: 'Konfirmasi Dana Terkirim',
            confirmButtonColor: '#00BA88',
        });

        if (ref === undefined) return;

        try {
            const res = await fetch(`http://localhost:3001/wallet/withdrawals/${id}/complete`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ bankReference: ref })
            });

            if (res.ok) {
                Toast.fire({ icon: 'success', title: 'Status Berhasil Diperbarui!' });
                fetchQueue();
            }
        } catch (error) {
            Toast.fire({ icon: 'error', title: 'Gagal memperbarui status' });
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('isAdminLoggedIn');
        localStorage.removeItem('token');
        router.push('/admin/login');
    };

    if (loading) return <div className={styles.loading}>Memuat Antrean Bank...</div>;

    return (
        <div className={styles.dashboardContainer}>
            <aside className={styles.sidebar}>
                <div className={styles.sidebarTitle}>
                    <HandHeart size={28} color="#0070f3" />
                    MataDonasi Admin
                </div>

                <nav className={styles.nav}>
                    <details className={styles.navDetails} open>
                        <summary className={styles.navCategory}>Utama <ChevronDown size={14} /></summary>
                        <div className={styles.navGroup}>
                            <a href="/admin/dashboard" className={`${styles.navItem}`}>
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
                                <a href="/admin/bank-queue" className={`${styles.navItem} ${styles.navItemActive}`}>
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

            <main className={styles.mainContent}>
                <header className={styles.header}>
                    <div>
                        <h1 className={styles.headerTitle}>Antrean Bank (Transfer Keluar)</h1>
                        <p style={{ color: '#666', fontSize: '0.9rem', marginTop: '0.25rem' }}>Khusus Invoice APPROVED yang siap ditransfer.</p>
                    </div>
                </header>

                <div className={styles.tableContainer}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>NO. INVOICE</th>
                                <th>PENERIMA</th>
                                <th>NOMINAL</th>
                                <th>REKENING TUJUAN</th>
                                <th style={{ textAlign: 'right' }}>AKSI</th>
                            </tr>
                        </thead>
                        <tbody>
                            {requests.map((req) => (
                                <tr key={req.id}>
                                    <td style={{ fontWeight: 800, color: '#0070f3' }}>{req.invoiceNo}</td>
                                    <td>
                                        <div style={{ fontWeight: 600 }}>{req.user.name}</div>
                                        <div style={{ fontSize: '0.8rem', color: '#888' }}>{req.user.email}</div>
                                    </td>
                                    <td style={{ fontWeight: 700, color: '#00BA88' }}>{formatToIDR(req.amount)}</td>
                                    <td>
                                        <div style={{ fontWeight: 600 }}>{req.bankName} - {req.bankAccountNumber}</div>
                                        <div style={{ fontSize: '0.8rem', color: '#888' }}>a.n {req.bankAccountName}</div>
                                    </td>
                                    <td style={{ textAlign: 'right' }}>
                                        <button
                                            onClick={() => handleComplete(req.id)}
                                            className={styles.editBtn}
                                            style={{ background: '#00BA88', color: 'white', padding: '0.5rem 1rem' }}
                                        >
                                            <Check size={16} /> Konfirmasi Transfer
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {requests.length === 0 && (
                                <tr>
                                    <td colSpan={5} style={{ textAlign: 'center', padding: '4rem', color: '#999' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                                            <Search size={48} opacity={0.2} />
                                            Antrean kosong. Belum ada Invoice yang di-Approve Keuangan.
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </main>
        </div>
    );
}
