'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
    LayoutDashboard,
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
    MessageSquare
} from 'lucide-react';
import styles from '../dashboard/dashboard.module.css'; // Reusing dashboard styles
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
            if (!isAdmin || !token) {
                router.push('/admin/login');
                return false;
            }
            if (storedAdmin) setAdminUser(JSON.parse(storedAdmin));
            return true;
        };
        checkAuth();
    }, []);

    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 5;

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

    const handleVerifyDonation = async (don: Donation, isPrayerApproved: boolean) => {
        const { value: editedPrayer } = await Swal.fire({
            title: isPrayerApproved ? 'Terima Donasi & Doa' : 'Terima Donasi (Sembunyikan Doa)',
            html: `
                <div style="text-align: left; font-size: 14px;">
                    <p><b>Nominal:</b> Rp ${Number(don.amount).toLocaleString('id-ID')}</p>
                    <p><b>Donatur:</b> ${don.user?.name || don.guestName || 'Hamba Allah'}</p>
                    <p><b>Kontak:</b> ${don.user?.email || don.guestPhone || '-'}</p>
                    <hr/>
                    <label><b>Review/Edit Doa (Opsional):</b></label>
                    <textarea id="swal-input-prayer" class="swal2-textarea" style="width: 100%; margin: 10px 0; border: 1px solid #ddd; border-radius: 8px;">${don.prayer || ''}</textarea>
                    ${!isPrayerApproved ? '<p style="color: #ef4444; font-size: 12px;">* Doa akan di-set ke HIDDEN (DITOLAK) agar tidak muncul di publik.</p>' : ''}
                </div>
            `,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: isPrayerApproved ? 'Setujui & Publikasi' : 'Terima Duit Saja',
            confirmButtonColor: isPrayerApproved ? '#10b981' : '#f59e0b',
            cancelButtonText: 'Batal',
            preConfirm: () => {
                return (document.getElementById('swal-input-prayer') as HTMLTextAreaElement).value;
            }
        });

        if (editedPrayer === undefined) return;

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
                    prayerStatus: isPrayerApproved ? 'APPROVED' : 'REJECTED',
                    prayer: editedPrayer
                })
            });

            if (res.ok) {
                Toast.fire({ icon: 'success', title: 'Donasi berhasil diterima!' });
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

    const filteredDonations = donations.filter(don => {
        const donorName = don.user?.name || don.guestName || '';
        const matchesSearch = donorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            don.campaign.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (don.prayer && don.prayer.toLowerCase().includes(searchTerm.toLowerCase()));

        if (activeTab === 'pending') {
            return matchesSearch && don.paymentStatus === 'PENDING';
        }
        return matchesSearch;
    });

    // --- VIEW: CAMPAIGN LIST ---
    const filteredCampaigns = campaigns.filter(c =>
        c.title.toLowerCase().includes(searchTerm.toLowerCase())
    );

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
                    <a href="/admin/dashboard" className={styles.navItem}>
                        <LayoutDashboard size={20} /> Dashboard
                    </a>
                    <a href="/admin/campaigns" className={styles.navItem}>
                        <HandHeart size={20} /> Kampanye
                    </a>
                    <a href="/admin/donors" className={`${styles.navItem} ${styles.navItemActive}`}>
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
                <div style={{ background: 'white', padding: '1rem', borderRadius: '1rem', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', marginBottom: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ position: 'relative', width: '100%', maxWidth: '400px' }}>
                        <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} size={18} />
                        <input
                            type="text"
                            placeholder={campaignId ? "Cari donatur atau doa..." : "Cari kampanye..."}
                            style={{ width: '100%', padding: '0.6rem 1rem 0.6rem 2.5rem', borderRadius: '0.5rem', border: '1px solid #ddd', outline: 'none' }}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    {campaignId && (
                        <div style={{ display: 'flex', gap: '0.5rem', background: '#f5f5f5', padding: '4px', borderRadius: '8px' }}>
                            <button
                                onClick={() => setActiveTab('all')}
                                style={{
                                    padding: '0.5rem 1rem', border: 'none', borderRadius: '6px',
                                    background: activeTab === 'all' ? 'white' : 'transparent',
                                    cursor: 'pointer', color: activeTab === 'all' ? '#0070f3' : '#666',
                                    fontWeight: 600, fontSize: '0.85rem'
                                }}
                            >
                                Semua
                            </button>
                            <button
                                onClick={() => setActiveTab('pending')}
                                style={{
                                    padding: '0.5rem 1rem', border: 'none', borderRadius: '6px',
                                    background: activeTab === 'pending' ? 'white' : 'transparent',
                                    cursor: 'pointer', color: activeTab === 'pending' ? '#ef4444' : '#666',
                                    fontWeight: 600, fontSize: '0.85rem'
                                }}
                            >
                                Konfirmasi {pendingCount > 0 && `(${pendingCount})`}
                            </button>
                        </div>
                    )}
                    {!campaignId && (
                        <button style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1rem', border: '1px solid #ddd', borderRadius: '0.5rem', background: 'white', color: '#666', cursor: 'pointer' }}>
                            <Filter size={16} /> Filter
                        </button>
                    )}
                </div>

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
                                                        const createdAt = new Date(camp.createdAt);
                                                        const now = new Date();
                                                        const diffTime = Math.abs(now.getTime() - createdAt.getTime());
                                                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                                                        if (diffDays > 50 && camp.currentAmount < (camp.targetAmount * 0.1)) {
                                                            return (
                                                                <span className={styles.badgeFailed}>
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
                                                            {don.paymentStatus === 'SUCCESS' ? 'BERHASIL' : don.paymentStatus === 'FAILED' ? 'GAGAL' : 'PENDING'}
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
                                                                        title="Terima Donasi tapi Sembunyikan Doa"
                                                                        style={{ background: '#fff7e6', color: '#fa8c16', padding: '6px 12px', fontSize: '0.75rem', fontWeight: 700 }}
                                                                    >
                                                                        MODERASI
                                                                    </button>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <button
                                                                        onClick={() => copyWATemplate(don)}
                                                                        className={styles.editBtn}
                                                                        title="Salin Template WA"
                                                                        style={{ background: '#f0f9ff', color: '#0369a1', padding: '6px' }}
                                                                    >
                                                                        <MessageSquare size={16} />
                                                                    </button>
                                                                    <span style={{ color: '#ccc', fontSize: '0.8rem', display: 'flex', alignItems: 'center' }}>Selesai</span>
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
