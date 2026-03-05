'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
    LayoutDashboard,
    ChevronDown,
    HandHeart,
    Settings,
    LogOut,
    Users,
    Search,
    Filter,
    ArrowLeft,
    Check,
    X,
    Wallet,
    MessageSquare,
    Banknote,
    CreditCard,
    Clock
} from 'lucide-react';
import styles from './donors.module.css';
import { Alert, Toast } from '@/utils/swal';
import { triggerSuccessConfetti } from '@/utils/confetti';
import Swal from 'sweetalert2';

interface Donation {
    id: string;
    amount: number;
    paymentStatus: string;
    prayer?: string;
    prayerStatus: string; // PENDING, APPROVED, REJECTED
    createdAt: string;
    guestName?: string;
    guestPhone?: string;
    user: {
        id: string;
        name: string;
        email: string;
    } | null;
    campaign: {
        id: string;
        title: string;
    };
}

function AdminDonorsContent() {
    const [donations, setDonations] = useState<Donation[]>([]);
    const [campaigns, setCampaigns] = useState<any[]>([]); // Campaign type
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const router = useRouter();
    const searchParams = useSearchParams();
    const campaignId = searchParams.get('campaignId');

    const [adminUser, setAdminUser] = useState<any>(null);

    // Auth Check
    useEffect(() => {
        const checkAuth = () => {
            const isAdmin = localStorage.getItem('isAdminLoggedIn');
            const token = localStorage.getItem('token');
            const storedAdmin = localStorage.getItem('admin_user');

            if (!isAdmin || !token || !storedAdmin) {
                router.push('/admin/login');
                return false;
            }

            const user = JSON.parse(storedAdmin);
            if (user.role !== 'ADMIN' && user.role !== 'OWNER' && user.role !== 'MANAJEMEN') {
                router.push('/admin/login');
                return false;
            }

            setAdminUser(user);
            return true;
        };
        checkAuth();
    }, []);

    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 5;

    // Filter States for Donors
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [donorFilters, setDonorFilters] = useState({
        paymentStatus: 'all',
        prayerStatus: 'all',
        sort: 'newest'
    });

    // Fetch Data based on view
    useEffect(() => {
        setCurrentPage(1); // Reset page on view change
        if (campaignId) {
            fetchDonations(campaignId);
        } else {
            fetchCampaigns();
        }
    }, [campaignId]);

    const fetchCampaigns = async () => {
        try {
            setLoading(true);
            const res = await fetch('http://localhost:3001/campaigns');
            const response = await res.json();
            if (response.success) {
                setCampaigns(response.data);
            }
        } catch (error) {
            console.error("Failed to fetch campaigns", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchDonations = async (id: string) => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:3001/donations', { // In real app, filter by campaign on backend
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const response = await res.json();
                let data = response.data || [];
                // Client side filter for demo, backend should support ?campaignId=...
                data = data.filter((d: Donation) => d.campaign.id === id);
                setDonations(data);
            }
        } catch (error) {
            console.error("Failed to fetch donations", error);
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyDonation = async (don: Donation, isApproved: boolean) => {
        if (!isApproved) {
            const confirmReject = await Swal.fire({
                title: 'Tolak Donasi & Doa?',
                html: `
                    <div style="text-align: left; font-size: 14px; padding: 25px 5px;">
                        <div style="display: grid; grid-template-columns: 100px 1fr; gap: 8px; margin-bottom: 20px; background: #fff5f5; padding: 15px; border-radius: 12px; border: 1px solid #fee2e2;">
                            <span style="color: #666;">Donatur:</span>
                            <span style="font-weight: 700; color: #1a1a1a;">${don.user?.name || don.guestName || 'Hamba Allah'}</span>
                            <span style="color: #666;">Nominal:</span>
                            <span style="font-weight: 700; color: #dc2626;">Rp ${Number(don.amount).toLocaleString('id-ID')}</span>
                        </div>
                        <div style="background: #fff; padding: 12px; border-radius: 10px; border: 1px dashed #ef4444; display: flex; align-items: flex-start; gap: 10px;">
                            <span style="font-size: 20px;">⚠️</span>
                            <p style="color: #ef4444; margin: 0; font-weight: 500; line-height: 1.4;">
                                Dengan menolak, dana akan dikembalikan ke user (jika via saldo) dan doa tidak akan ditampilkan secara publik.
                            </p>
                        </div>
                    </div>
                `,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Ya, Tolak & Refund',
                confirmButtonColor: '#ef4444',
                cancelButtonText: 'Batal'
            });

            if (confirmReject.isConfirmed) {
                try {
                    const token = localStorage.getItem('token');
                    const res = await fetch(`http://localhost:3001/donations/${don.id}/verify`, {
                        method: 'PATCH',
                        headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${token}`
                        },
                        body: JSON.stringify({
                            paymentStatus: 'FAILED',
                            prayerStatus: 'REJECTED'
                        })
                    });

                    if (res.ok) {
                        Swal.fire('Ditolak', 'Donasi telah ditolak dan dana dikembalikan (jika saldo).', 'success');
                        if (campaignId) fetchDonations(campaignId);
                    } else {
                        Swal.fire('Error', 'Gagal memproses penolakan', 'error');
                    }
                } catch (e) {
                    console.error(e);
                    Swal.fire('Error', 'Network error', 'error');
                }
            }
            return;
        }

        // --- ACCEPT LOGIC ---
        const { value: confirmAccept } = await Swal.fire({
            title: 'Terima Donasi & Doa',
            html: `
                <div style="text-align: left; font-size: 14px; padding: 25px 5px;">
                    <div style="display: grid; grid-template-columns: 80px 1fr; gap: 8px; margin-bottom: 20px;">
                        <span style="color: #666;">Nominal:</span>
                        <span style="font-weight: 700; color: #059669;">Rp ${Number(don.amount).toLocaleString('id-ID')}</span>
                        <span style="color: #666;">Donatur:</span>
                        <span style="font-weight: 600; color: #1a1a1a;">${don.user?.name || don.guestName || 'Hamba Allah'}</span>
                        <span style="color: #666;">Kontak:</span>
                        <span style="color: #1a1a1a;">${don.user?.email || don.guestPhone || '-'}</span>
                    </div>

                    <div style="border-top: 2px solid #f1f5f9; margin: 15px 0; position: relative;">
                        <span style="position: absolute; top: -10px; left: 50%; transform: translateX(-50%); background: white; padding: 0 10px; color: #94a3b8; font-size: 10px; text-transform: uppercase; font-weight: 800; letter-spacing: 1px;">Review Doa</span>
                    </div>

                    <div style="margin-top: 25px;">
                        <div style="background: #f8fafc; padding: 15px; border-radius: 12px; border: 1px solid #e2e8f0; font-style: italic; color: #334155; line-height: 1.6; position: relative;">
                            ${don.prayer ? `"${don.prayer}"` : '<div style="color: #ef4444; font-weight: 700; font-style: normal; font-size: 12px; text-align: center; padding: 10px;">⚠️ User tidak mengirimkan doa</div>'}
                        </div>
                        <p style="color: #64748b; font-size: 11px; margin-top: 12px; display: flex; align-items: center; gap: 6px;">
                            <span style="color: #10b981;">●</span> 
                            Tombol "Terima" akan mempublikasikan doa ini.
                        </p>
                    </div>
                </div>
            `,
            icon: 'info',
            showCancelButton: true,
            confirmButtonText: 'Ya, Terima & Publikasikan',
            confirmButtonColor: '#10b981',
            cancelButtonText: 'Batal'
        });

        if (!confirmAccept) return;

        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://localhost:3001/donations/${don.id}/verify`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    paymentStatus: 'SUCCESS',
                    prayerStatus: 'APPROVED'
                    // We don't send editedPrayer anymore as it's read-only
                })
            });

            if (res.ok) {
                Toast.fire({ icon: 'success', title: 'Donasi & Doa berhasil diterima!' });
                triggerSuccessConfetti();
                if (campaignId) fetchDonations(campaignId);
            } else {
                Swal.fire('Error', 'Gagal verifikasi donasi', 'error');
            }
        } catch (e) {
            console.error(e);
            Swal.fire('Error', 'Network error', 'error');
        }
    };

    const handleUpdateStatus = async (id: string, status: 'APPROVED' | 'REJECTED') => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://localhost:3001/donations/${id}/status`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ status })
            });

            if (res.ok) {
                Toast.fire({ icon: 'success', title: `Status updated to ${status}` });
                if (status === 'APPROVED') triggerSuccessConfetti();
                if (campaignId) fetchDonations(campaignId);
            } else {
                Swal.fire('Error', 'Gagal update status', 'error');
            }
        } catch (e) {
            console.error(e);
            Swal.fire('Error', 'Network error', 'error');
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('isAdminLoggedIn');
        localStorage.removeItem('token');
        localStorage.removeItem('admin_user');
        router.push('/admin/login');
    };

    const copyWATemplate = (don: Donation) => {
        const name = don.user?.name || don.guestName || "Orang Baik";
        const amount = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(don.amount));
        const message = `Alhamdulillah, terima kasih Kak ${name}! Donasi ${amount} sudah kami terima. Semoga jadi amal jariyah yang tak terputus dan rezekinya diganti berlipat ganda. Aamiin. - Admin ${adminUser?.name || 'Fathan'}`;

        navigator.clipboard.writeText(message);
        Toast.fire({
            icon: 'success',
            title: 'Template WA berhasil disalin! Siap dikirim. 💌'
        });
    };

    // --- VIEW: DONOR LIST (Existing Logic) ---
    const [activeTab, setActiveTab] = useState<'all' | 'pending'>('all');
    const totalAmount = donations.reduce((acc, curr) => acc + Number(curr.amount), 0);
    const pendingCount = donations.filter(d => d.paymentStatus === 'PENDING').length;

    const filteredDonations = [...donations].filter(don => {
        const donorName = don.user?.name || don.guestName || '';
        const matchesSearch = donorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            don.campaign.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (don.prayer && don.prayer.toLowerCase().includes(searchTerm.toLowerCase()));

        // Active Tab logic is now redundant or can be mapped to filters if needed, but let's stick to filters
        // If sticking to filters, check paymentStatus
        let matchesPayment = true;
        if (donorFilters.paymentStatus !== 'all') {
            matchesPayment = don.paymentStatus === donorFilters.paymentStatus;
        }

        let matchesPrayer = true;
        if (donorFilters.prayerStatus !== 'all') {
            matchesPrayer = don.prayerStatus === donorFilters.prayerStatus;
        }

        // For backward compatibility on tab switch (if user used tab before filters are fully loaded)
        if (activeTab === 'pending') {
            return matchesSearch && don.paymentStatus === 'PENDING';
        }

        return matchesSearch && matchesPayment && matchesPrayer;
    }).sort((a, b) => {
        if (donorFilters.sort === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        if (donorFilters.sort === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        if (donorFilters.sort === 'highest_amount') return Number(b.amount) - Number(a.amount);
        if (donorFilters.sort === 'lowest_amount') return Number(a.amount) - Number(b.amount);
        return 0;
    });

    // --- VIEW: CAMPAIGN LIST ---
    const sortedCampaigns = [...campaigns].filter(c =>
        c.title.toLowerCase().includes(searchTerm.toLowerCase())
    ).sort((a, b) => {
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
    });

    const filteredCampaigns = sortedCampaigns;

    // --- PAGINATION LOGIC ---
    const currentData = campaignId ? filteredDonations : filteredCampaigns;
    const indexOfLastItem = currentPage * ITEMS_PER_PAGE;
    const indexOfFirstItem = indexOfLastItem - ITEMS_PER_PAGE;
    const paginatedData = currentData.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(currentData.length / ITEMS_PER_PAGE);

    const renderPagination = () => {
        if (totalPages <= 1) return null;
        return (
            <div className={styles.pagination}>
                <div className={styles.paginationInfo}>
                    Menampilkan {indexOfFirstItem + 1} - {Math.min(indexOfLastItem, currentData.length)} dari {currentData.length} {campaignId ? 'Donatur' : 'Kampanye'}
                </div>
                <div className={styles.paginationControls}>
                    <button
                        className={styles.pageBtn}
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                    >
                        <ArrowLeft size={18} />
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                        <button
                            key={page}
                            className={`${styles.pageBtn} ${currentPage === page ? styles.pageBtnActive : ''}`}
                            onClick={() => setCurrentPage(page)}
                        >
                            {page}
                        </button>
                    ))}

                    <button
                        className={styles.pageBtn}
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                        disabled={currentPage === totalPages}
                    >
                        <ArrowLeft size={18} style={{ transform: 'rotate(180deg)' }} />
                    </button>
                </div>
            </div>
        );
    };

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
                            <a href="/admin/dashboard" className={`${styles.navItem}`}>
                                <LayoutDashboard size={20} /> Dashboard
                            </a>
                            {(adminUser?.role === 'ADMIN' || adminUser?.role === 'OWNER') && (
                                <>
                                    <a href="/admin/campaigns" className={`${styles.navItem}`}>
                                        <HandHeart size={20} /> Kampanye
                                    </a>
                                    <a href="/admin/donors" className={`${styles.navItem} ${styles.navItemActive}`}>
                                        <Users size={20} /> Donatur & Doa
                                    </a>
                                </>
                            )}
                        </div>
                    </details>

                    {(adminUser?.role === 'MANAJEMEN' || adminUser?.role === 'OWNER') && (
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
                            {adminUser?.role === 'OWNER' && (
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

                {/* Header */}
                <header className={styles.header} style={{ marginBottom: '2rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        {campaignId && (
                            <button
                                onClick={() => router.push('/admin/donors')}
                                style={{
                                    background: '#f5f5f5', border: 'none', borderRadius: '50%', width: 40, height: 40,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                                    color: '#666'
                                }}
                            >
                                <ArrowLeft size={20} />
                            </button>
                        )}
                        <div>
                            <h1 className={styles.headerTitle}>
                                {campaignId
                                    ? (loading ? 'Memuat...' : (donations[0]?.campaign?.title || 'Detail Kampanye'))
                                    : 'Daftar Kampanye Donasi'}
                            </h1>
                            <p style={{ color: '#666', fontSize: '0.9rem', marginTop: '0.25rem' }}>
                                {campaignId ? 'Kelola donatur dan moderasi doa masuk' : 'Pilih kampanye untuk melihat donatur dan mengelola doa'}
                            </p>
                        </div>
                    </div>
                </header>

                {/* --- SEARCH & FILTER BAR --- */}
                <div style={{ background: 'white', padding: '1rem', borderRadius: '1rem', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', marginBottom: '1.5rem', display: 'flex', gap: '25px', alignItems: 'center' }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                        <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} size={18} />
                        <input
                            type="text"
                            placeholder={campaignId ? "Cari donatur atau doa..." : "Cari kampanye..."}
                            style={{ width: '100%', padding: '0.6rem 1rem 0.6rem 2.5rem', borderRadius: '0.5rem', border: '1px solid #ddd', outline: 'none' }}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    {/* Only show 'activeTab' quick toggles if NOT filtering via advanced panel, or just hide them if we use advanced panel */}
                    {campaignId && (
                        <button
                            onClick={() => setIsFilterOpen(!isFilterOpen)}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                padding: '0.6rem 1rem',
                                border: isFilterOpen ? '1px solid #00BA88' : '1px solid #ddd',
                                borderRadius: '0.5rem',
                                background: isFilterOpen ? '#f0fbf8' : 'white',
                                color: isFilterOpen ? '#00BA88' : '#666',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}
                        >
                            <Filter size={16} /> Filter
                        </button>
                    )}
                </div>

                {/* Filter Panel (Only for Donations view) */}
                {campaignId && isFilterOpen && (
                    <div style={{ background: 'white', padding: '1rem', borderRadius: '1rem', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', marginBottom: '1.5rem', border: '1px solid #eee' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 600, color: '#444' }}>Status Pembayaran</label>
                                <select
                                    value={donorFilters.paymentStatus}
                                    onChange={(e) => {
                                        setDonorFilters({ ...donorFilters, paymentStatus: e.target.value });
                                        setActiveTab('all'); // Reset quick tab
                                    }}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ddd', outline: 'none', fontSize: '0.9rem' }}
                                >
                                    <option value="all">Semua Status</option>
                                    <option value="PENDING">Menunggu (Pending)</option>
                                    <option value="SUCCESS">Berhasil (Success)</option>
                                    <option value="FAILED">Gagal / Ditolak</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 600, color: '#444' }}>Status Doa</label>
                                <select
                                    value={donorFilters.prayerStatus}
                                    onChange={(e) => setDonorFilters({ ...donorFilters, prayerStatus: e.target.value })}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ddd', outline: 'none', fontSize: '0.9rem' }}
                                >
                                    <option value="all">Semua Doa</option>
                                    <option value="PENDING">Perlu Moderasi</option>
                                    <option value="APPROVED">Ditampilkan</option>
                                    <option value="REJECTED">Disembunyikan</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 600, color: '#444' }}>Urutkan</label>
                                <select
                                    value={donorFilters.sort}
                                    onChange={(e) => setDonorFilters({ ...donorFilters, sort: e.target.value })}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ddd', outline: 'none', fontSize: '0.9rem' }}
                                >
                                    <option value="newest">Terbaru</option>
                                    <option value="oldest">Terlama</option>
                                    <option value="highest_amount">Donasi Terbesar</option>
                                    <option value="lowest_amount">Donasi Terkecil</option>
                                </select>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                                <button
                                    onClick={() => {
                                        setDonorFilters({ paymentStatus: 'all', prayerStatus: 'all', sort: 'newest' });
                                        setActiveTab('all');
                                    }}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px dashed #cfcfcf', background: 'transparent', color: '#666', fontSize: '0.9rem', cursor: 'pointer' }}
                                >
                                    Reset Filter
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* --- CONDITIONAL CONTENT --- */}

                {!campaignId ? (
                    /* VIEW 1: CAMPAIGN LIST */
                    <div className={styles.tableContainer}>
                        {loading ? (
                            <div className={styles.loading}>Memuat Kampanye...</div>
                        ) : (
                            <>
                                <table className={styles.table}>
                                    <thead>
                                        <tr>
                                            <th>JUDUL KAMPANYE</th>
                                            <th>KATEGORI</th>
                                            <th>TARGET</th>
                                            <th>TERKUMPUL</th>
                                            <th>SISA KEBUTUHAN</th>
                                            <th>STATUS</th>
                                            <th style={{ textAlign: 'right' }}>AKSI</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {paginatedData.length > 0 ? (paginatedData as any[]).map(camp => (
                                            <tr key={camp.id}>
                                                <td>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                        <div style={{ width: 32, height: 32, borderRadius: 6, background: '#eee', overflow: 'hidden' }}>
                                                            {camp.imageUrl && <img src={camp.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                                                        </div>
                                                        <div>
                                                            <div style={{ fontWeight: 600, color: '#1a1a1a', fontSize: '0.85rem' }}>{camp.title}</div>
                                                            <div style={{ fontSize: '0.75rem', color: '#888' }}>
                                                                {new Date(camp.createdAt).toLocaleDateString()}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>
                                                    <span className={styles.badge} style={{ background: '#f5f5f5', color: '#666' }}>
                                                        {camp.categoryDetail || camp.category || 'Medis'}
                                                    </span>
                                                </td>
                                                <td style={{ color: '#666', fontWeight: 500 }}>
                                                    {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(camp.targetAmount)}
                                                </td>
                                                <td style={{ color: '#00BA88', fontWeight: 600 }}>
                                                    {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(camp.currentAmount)}
                                                </td>
                                                <td style={{ color: '#666', fontWeight: 500 }}>
                                                    {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Math.max(0, camp.targetAmount - camp.currentAmount))}
                                                </td>
                                                <td>
                                                    {(() => {
                                                        const currentVal = Number(camp.currentAmount || 0);
                                                        const targetVal = Number(camp.targetAmount || 0);
                                                        const isTargetReached = currentVal >= targetVal;
                                                        const isWithdrawn = camp.status === 'WITHDRAWN';
                                                        const deadlineDate = camp.deadline ? new Date(camp.deadline) : null;
                                                        const isExpired = deadlineDate ? deadlineDate < new Date() : false;

                                                        if (isWithdrawn) {
                                                            return <span className={styles.badge} style={{ background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0', fontWeight: 700 }}>Dana Sudah Dicairkan</span>;
                                                        }

                                                        if (isTargetReached) {
                                                            return <span className={styles.badge} style={{ background: '#dcfce7', color: '#15803d', fontWeight: 700 }}>Target Tercapai</span>;
                                                        }

                                                        if (isExpired) {
                                                            return <span className={styles.badge} style={{ background: '#fee2e2', color: '#dc2626', fontWeight: 700 }}>Target Tidak Terpenuhi</span>;
                                                        }

                                                        return (
                                                            <span className={styles.badgeActive}>
                                                                {camp.status || 'Aktif'}
                                                            </span>
                                                        );
                                                    })()}
                                                </td>
                                                <td style={{ textAlign: 'right' }}>
                                                    <button
                                                        onClick={() => router.push(`/admin/donors?campaignId=${camp.id}`)}
                                                        className={styles.editBtn}
                                                        title="Lihat Donatur & Doa"
                                                        style={{
                                                            background: '#e0f2fe', color: '#0284c7',
                                                            padding: '6px 14px', borderRadius: '8px',
                                                            display: 'inline-flex', alignItems: 'center', gap: '8px'
                                                        }}
                                                    >
                                                        <Users size={16} /> <span style={{ fontSize: '0.8rem' }}>Donatur</span>
                                                    </button>
                                                </td>
                                            </tr>
                                        )) : (
                                            <tr>
                                                <td colSpan={4} style={{ textAlign: 'center', padding: '3rem', color: '#999' }}>
                                                    Tidak ada kampanye ditemukan.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                                {renderPagination()}
                            </>
                        )}
                    </div>
                ) : (
                    /* VIEW 2: DONOR LIST */
                    <>
                        {/* Stats Cards */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
                            <div className={styles.statCard} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <div style={{ width: 44, height: 44, borderRadius: '10px', background: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981' }}>
                                    <Wallet size={20} />
                                </div>
                                <div>
                                    <div style={{ fontSize: '0.8rem', color: '#666' }}>Total Donasi</div>
                                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#1a1a1a' }}>
                                        {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(totalAmount)}
                                    </div>
                                </div>
                            </div>

                            <div className={styles.statCard} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <div style={{ width: 44, height: 44, borderRadius: '10px', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#3b82f6' }}>
                                    <Users size={20} />
                                </div>
                                <div>
                                    <div style={{ fontSize: '0.8rem', color: '#666' }}>Total Donatur</div>
                                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#1a1a1a' }}>{donations.length} Orang</div>
                                </div>
                            </div>
                        </div>

                        <div className={styles.tableContainer}>
                            {loading ? (
                                <div className={styles.loading}>Memuat Data...</div>
                            ) : (
                                <>
                                    <table className={styles.table}>
                                        <thead>
                                            <tr>
                                                <th>DONATUR</th>
                                                <th>NOMINAL</th>
                                                <th>PESAN / DOA</th>
                                                <th>PEMBAYARAN</th>
                                                <th style={{ textAlign: 'right' }}>MODERASI</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {paginatedData.length > 0 ? (paginatedData as Donation[]).map(don => (
                                                <tr key={don.id}>
                                                    <td>
                                                        <div style={{ fontWeight: 600 }}>{don.user?.name || don.guestName || "Hamba Allah"}</div>
                                                        <div style={{ fontSize: '0.75rem', color: '#888' }}>
                                                            {don.user?.email || don.guestPhone || '-'} | {new Date(don.createdAt).toLocaleDateString('id-ID')}
                                                        </div>
                                                    </td>
                                                    <td style={{ fontWeight: 600, color: '#00BA88' }}>
                                                        {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(don.amount))}
                                                    </td>
                                                    <td style={{ maxWidth: 200 }}>
                                                        {don.prayer ? (
                                                            <div style={{ fontSize: '0.85rem', color: '#444', fontStyle: 'italic' }}>
                                                                "{don.prayer}" {don.prayerStatus === 'REJECTED' && <span style={{ color: '#ef4444', fontSize: '10px' }}>(HIDDEN)</span>}
                                                            </div>
                                                        ) : <span style={{ color: '#ccc' }}>-</span>}
                                                    </td>
                                                    <td>
                                                        <span className={styles.badge} style={{
                                                            background: don.paymentStatus === 'SUCCESS' ? '#dcfce7' : don.paymentStatus === 'FAILED' ? '#fee2e2' : '#fff7e6',
                                                            color: don.paymentStatus === 'SUCCESS' ? '#15803d' : don.paymentStatus === 'FAILED' ? '#b91c1c' : '#fa8c16'
                                                        }}>
                                                            {don.paymentStatus === 'SUCCESS' ? 'BERHASIL' : don.paymentStatus === 'FAILED' ? 'GAGAL / DITOLAK' : 'PENDING'}
                                                        </span>
                                                    </td>
                                                    <td style={{ textAlign: 'right' }}>
                                                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                                                            {don.paymentStatus === 'PENDING' ? (
                                                                <>
                                                                    <button
                                                                        onClick={() => handleVerifyDonation(don, true)}
                                                                        className={styles.editBtn}
                                                                        title="Terima Donasi & Doa"
                                                                        style={{ background: '#dcfce7', color: '#15803d', padding: '6px 12px', fontSize: '0.75rem', fontWeight: 700 }}
                                                                    >
                                                                        TERIMA
                                                                    </button>
                                                                    <button
                                                                        onClick={() => handleVerifyDonation(don, false)}
                                                                        className={styles.editBtn}
                                                                        title="Tolak Donasi & Doa"
                                                                        style={{ background: '#fee2e2', color: '#dc2626', padding: '6px 12px', fontSize: '0.75rem', fontWeight: 700 }}
                                                                    >
                                                                        TOLAK
                                                                    </button>
                                                                </>
                                                            ) : don.paymentStatus === 'FAILED' ? (
                                                                <span style={{ color: '#ef4444', fontSize: '0.8rem', fontStyle: 'italic' }}>Donasi Ditolak</span>
                                                            ) : (
                                                                <>
                                                                    {don.prayer && (
                                                                        don.prayerStatus === 'APPROVED' ? (
                                                                            <button
                                                                                onClick={() => handleUpdateStatus(don.id, 'REJECTED')}
                                                                                className={styles.editBtn}
                                                                                title="Sembunyikan Doa"
                                                                                style={{ background: '#fff1f0', color: '#ef4444' }}
                                                                            >
                                                                                <span style={{ fontSize: '0.75rem' }}>Hide Doa</span>
                                                                            </button>
                                                                        ) : don.prayerStatus === 'REJECTED' ? (
                                                                            <button
                                                                                onClick={() => handleUpdateStatus(don.id, 'APPROVED')}
                                                                                className={styles.editBtn}
                                                                                title="Tampilkan Doa"
                                                                                style={{ background: '#f6ffed', color: '#389e0d' }}
                                                                            >
                                                                                <span style={{ fontSize: '0.75rem' }}>Show Doa</span>
                                                                            </button>
                                                                        ) : (
                                                                            <button
                                                                                onClick={() => handleUpdateStatus(don.id, 'APPROVED')}
                                                                                className={styles.editBtn}
                                                                                title="Tampilkan Doa"
                                                                                style={{ background: '#e6f7ff', color: '#1890ff' }}
                                                                            >
                                                                                <span style={{ fontSize: '0.75rem' }}>Approve Doa</span>
                                                                            </button>
                                                                        )
                                                                    )}
                                                                    <button
                                                                        onClick={() => copyWATemplate(don)}
                                                                        className={styles.editBtn}
                                                                        title="Salin Template WA"
                                                                        style={{ background: '#f0f9ff', color: '#0369a1', padding: '6px' }}
                                                                    >
                                                                        <MessageSquare size={16} />
                                                                    </button>
                                                                </>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            )) : (
                                                <tr>
                                                    <td colSpan={5} style={{ textAlign: 'center', padding: '4rem', color: '#999' }}>
                                                        Tidak ada data donasi ditemukan.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                    {renderPagination()}
                                </>
                            )}
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}

export default function AdminDonorsPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <AdminDonorsContent />
        </Suspense>
    );
}
