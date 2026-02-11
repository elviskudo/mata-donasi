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
    Users,
    Search,
    Filter,
    ArrowLeft,
    ChevronLeft,
    ChevronRight,
    Clock
} from 'lucide-react';
import { Alert, Toast } from '@/utils/swal';
import styles from '../dashboard/dashboard.module.css';

// Utility to format number to IDR string
const formatToIDR = (value: string | number) => {
    if (!value) return 'RP 0';
    const numeric = typeof value === 'string' ? value.replace(/[^0-9]/g, '') : value.toString();
    if (!numeric) return 'RP 0';
    return 'RP ' + Number(numeric).toLocaleString('id-ID');
};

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
    isLive?: boolean;
    imageUrl?: string;
    liveMediaUrl?: string;
    updates?: { activityDate: string }[];
}

export default function AdminCampaignsPage() {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);

    // Update Feature
    const [modalTab, setModalTab] = useState<'info' | 'update'>('info');
    const [updateForm, setUpdateForm] = useState({ title: '', content: '', videoUrl: '' });
    const [countdown, setCountdown] = useState('');

    const router = useRouter();

    const lastUpdateDate = selectedCampaign?.updates?.[0]?.activityDate
        ? new Date(selectedCampaign.updates[0].activityDate)
        : null;

    const cooldownTarget = lastUpdateDate
        ? new Date(lastUpdateDate.getTime() + 24 * 60 * 60 * 1000)
        : null;

    const isCooldownActive = cooldownTarget
        ? cooldownTarget > new Date()
        : false;

    useEffect(() => {
        let timer: any;
        if (editModalOpen && modalTab === 'update' && isCooldownActive && cooldownTarget) {
            const updateTimer = () => {
                const now = new Date();
                const diff = cooldownTarget.getTime() - now.getTime();

                if (diff <= 0) {
                    setCountdown('');
                    return;
                }

                const h = Math.floor(diff / (1000 * 60 * 60));
                const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                const s = Math.floor((diff % (1000 * 60)) / 1000);

                setCountdown(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
            };

            updateTimer();
            timer = setInterval(updateTimer, 1000);
        }

        return () => {
            if (timer) clearInterval(timer);
        };
    }, [editModalOpen, modalTab, isCooldownActive, cooldownTarget]);

    useEffect(() => {
        const checkAuth = () => {
            const isAdmin = localStorage.getItem('isAdminLoggedIn');
            const token = localStorage.getItem('token');
            if (!isAdmin || !token) {
                router.push('/admin/login');
                return false;
            }
            return true;
        };

        if (checkAuth()) {
            fetchCampaigns();
        }
    }, []);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm]);

    const fetchCampaigns = async () => {
        try {
            const res = await fetch('http://localhost:3001/campaigns');
            if (res.ok) {
                const response = await res.json();
                if (response.success && Array.isArray(response.data)) {
                    setCampaigns(response.data);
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

    const handleEdit = (camp: Campaign) => {
        setSelectedCampaign(camp);
        // If has donations, default to 'update' tab, otherwise 'info'
        setModalTab(camp.currentAmount > 0 ? 'update' : 'info');
        setUpdateForm({ title: '', content: '', videoUrl: '' }); // Reset form
        setEditModalOpen(true);
    };

    const handleSendUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedCampaign) return;

        try {
            const res = await fetch(`http://localhost:3001/campaigns/${selectedCampaign.id}/updates`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(updateForm),
            });

            if (res.ok) {
                Toast.fire({
                    icon: 'success',
                    title: 'Berhasil',
                    text: 'Kabar terbaru berhasil ditambahkan.'
                });
                setUpdateForm({ title: '', content: '', videoUrl: '' });
                setEditModalOpen(false); // Close or stay? Close seems safer.
            } else {
                const data = await res.json();
                Toast.fire({
                    icon: 'error',
                    title: 'Gagal',
                    text: data.message || 'Gagal menambahkan update'
                });
            }
        } catch (error) {
            Toast.fire({
                icon: 'error',
                title: 'Error',
                text: 'Terjadi kesalahan jaringan'
            });
        }
    };

    const handleDelete = async (id: string) => {
        const result = await Alert.fire({
            title: 'Hapus Kampanye?',
            text: "Data yang dihapus tidak dapat dikembalikan!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Ya, Hapus!',
            cancelButtonText: 'Batal',
            reverseButtons: true
        });

        if (result.isConfirmed) {
            try {
                const res = await fetch(`http://localhost:3001/campaigns/${id}/delete`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    }
                });
                if (res.ok) {
                    setCampaigns(campaigns.filter(c => c.id !== id));
                    Toast.fire({
                        icon: 'success',
                        title: 'Dihapus!',
                        text: 'Kampanye telah berhasil dihapus.'
                    });
                }
            } catch (error) {
                Toast.fire({
                    icon: 'error',
                    title: 'Error',
                    text: 'Gagal menghapus campaign'
                });
            }
        }
    };

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedCampaign) return;

        try {
            const res = await fetch(`http://localhost:3001/campaigns/${selectedCampaign.id}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    title: selectedCampaign.title,
                    description: selectedCampaign.description,
                    targetAmount: selectedCampaign.targetAmount,
                    categoryDetail: selectedCampaign.categoryDetail,
                    liveMediaUrl: selectedCampaign.liveMediaUrl,
                }),
            });

            if (res.ok) {
                setEditModalOpen(false);
                fetchCampaigns();
                Toast.fire({
                    icon: 'success',
                    title: 'Diperbarui!',
                    text: 'Data kampanye berhasil disimpan.'
                });
            }
        } catch (error) {
            Toast.fire({
                icon: 'error',
                title: 'Gagal',
                text: 'Terjadi kesalahan saat menyimpan data.'
            });
        }
    };

    const filteredCampaigns = campaigns.filter(c =>
        c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.categoryDetail || c.category).toLowerCase().includes(searchTerm.toLowerCase())
    );

    const ITEMS_PER_PAGE = 5;
    const indexOfLastItem = currentPage * ITEMS_PER_PAGE;
    const indexOfFirstItem = indexOfLastItem - ITEMS_PER_PAGE;
    const paginatedCampaigns = filteredCampaigns.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredCampaigns.length / ITEMS_PER_PAGE);

    if (loading) return <div className={styles.loading}>Memuat Data Kampanye...</div>;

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
                    <a href="/admin/campaigns" className={`${styles.navItem} ${styles.navItemActive}`}>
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
                    <div>
                        <h1 className={styles.headerTitle}>Manajemen Kampanye</h1>
                        <p style={{ color: '#666', fontSize: '0.9rem', marginTop: '0.25rem' }}>Kelola semua aktivitas penggalangan dana</p>
                    </div>
                    <button
                        className={styles.saveBtn}
                        onClick={() => router.push('/admin/create-campaign')}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                    >
                        <Plus size={18} /> Buat Kampanye Baru
                    </button>
                </header>

                {/* Filters & Search - Keeping Tailwind for inner components where appropriate, or converting to inline styles to match theme */}
                <div style={{ background: 'white', padding: '1rem', borderRadius: '1rem', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', marginBottom: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ position: 'relative', width: '100%', maxWidth: '400px' }}>
                        <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} size={18} />
                        <input
                            type="text"
                            placeholder="Cari kampanye..."
                            style={{ width: '100%', padding: '0.6rem 1rem 0.6rem 2.5rem', borderRadius: '0.5rem', border: '1px solid #ddd', outline: 'none' }}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1rem', border: '1px solid #ddd', borderRadius: '0.5rem', background: 'white', color: '#666', cursor: 'pointer' }}>
                        <Filter size={16} /> Filter
                    </button>
                </div>

                {/* Table */}
                <div className={styles.tableContainer}>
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
                            {paginatedCampaigns.length > 0 ? paginatedCampaigns.map((camp) => {
                                const hasDonations = camp.currentAmount > 0;
                                return (
                                    <tr key={camp.id}>
                                        <td className={styles.campaignName}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: '#eee', overflow: 'hidden' }}>
                                                    {camp.imageUrl && <img src={camp.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                                                </div>
                                                <div>
                                                    <div style={{ fontWeight: 600 }}>{camp.title}</div>
                                                    <div style={{ fontSize: '0.8rem', color: '#888' }}>{new Date(camp.createdAt).toLocaleDateString('id-ID')}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <span className={styles.badge} style={{ background: '#f5f5f5', color: '#666' }}>
                                                {camp.categoryDetail || camp.category}
                                            </span>
                                            {camp.isLive && (
                                                <span style={{ marginLeft: '8px', fontSize: '0.7rem', background: '#ffeef0', color: '#f5222d', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>
                                                    LIVE
                                                </span>
                                            )}
                                        </td>
                                        <td style={{ fontWeight: 500, color: '#666' }}>
                                            {formatToIDR(camp.targetAmount)}
                                        </td>
                                        <td style={{ fontWeight: 500, color: '#00BA88' }}>
                                            {formatToIDR(camp.currentAmount)}
                                        </td>
                                        <td style={{ fontWeight: 500, color: '#666' }}>
                                            {formatToIDR(Math.max(0, camp.targetAmount - camp.currentAmount))}
                                        </td>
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
                                        <td style={{ textAlign: 'right' }}>
                                            <div className={styles.actions} style={{ justifyContent: 'flex-end' }}>
                                                <button
                                                    onClick={() => router.push(`/admin/donors?campaignId=${camp.id}`)}
                                                    className={styles.editBtn}
                                                    title="Lihat Donatur & Doa"
                                                    style={{ background: '#e0f2fe', color: '#0284c7' }}
                                                >
                                                    <Users size={16} />
                                                </button>
                                                <button
                                                    onClick={() => handleEdit(camp)}
                                                    className={styles.editBtn}
                                                    title="Edit Kampanye & Laporan"
                                                >
                                                    <Edit size={16} />
                                                </button>
                                                <button
                                                    onClick={() => !hasDonations && handleDelete(camp.id)}
                                                    className={`${styles.editBtn} ${hasDonations ? styles.disabledBtn : ''}`}
                                                    style={hasDonations ? {} : { background: '#fff1f0', color: '#ff4d4f' }}
                                                    title={hasDonations ? "Tidak dapat menghapus kampanye yang sudah memiliki donasi" : "Hapus"}
                                                    disabled={hasDonations}
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            }) : (
                                <tr>
                                    <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: '#999' }}>
                                        Tidak ada kampanye ditemukan.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>

                    {/* Pagination Controls */}
                    {totalPages > 1 && (
                        <div className={styles.pagination}>
                            <div className={styles.paginationInfo}>
                                Menampilkan {indexOfFirstItem + 1} - {Math.min(indexOfLastItem, filteredCampaigns.length)} dari {filteredCampaigns.length} Kampanye
                            </div>
                            <div className={styles.paginationControls}>
                                <button
                                    className={styles.pageBtn}
                                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                    disabled={currentPage === 1}
                                >
                                    <ChevronLeft size={18} />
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
                                    <ChevronRight size={18} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            {/* Edit Modal */}
            {editModalOpen && selectedCampaign && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modal}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h2 className={styles.modalTitle}>Manajemen Kampanye</h2>
                            <button onClick={() => setEditModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#999' }}>
                                <Plus size={24} style={{ transform: 'rotate(45deg)' }} />
                            </button>
                        </div>

                        {/* Tabs */}
                        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', borderBottom: '1px solid #eee' }}>
                            <button
                                onClick={() => setModalTab('info')}
                                style={{
                                    padding: '0.5rem 1rem',
                                    background: 'none',
                                    border: 'none',
                                    borderBottom: modalTab === 'info' ? '2px solid #00BA88' : 'none',
                                    color: modalTab === 'info' ? '#00BA88' : '#666',
                                    fontWeight: modalTab === 'info' ? 600 : 400,
                                    cursor: 'pointer'
                                }}
                            >
                                Info Kampanye
                            </button>
                            <button
                                onClick={() => setModalTab('update')}
                                style={{
                                    padding: '0.5rem 1rem',
                                    background: 'none',
                                    border: 'none',
                                    borderBottom: modalTab === 'update' ? '2px solid #00BA88' : 'none',
                                    color: modalTab === 'update' ? '#00BA88' : '#666',
                                    fontWeight: modalTab === 'update' ? 600 : 400,
                                    cursor: 'pointer'
                                }}
                            >
                                Laporan Harian
                            </button>
                        </div>

                        {modalTab === 'info' ? (
                            <form onSubmit={handleUpdate}>
                                {selectedCampaign.currentAmount > 0 && (
                                    <div style={{ padding: '12px', background: '#FFF4E5', color: '#663C00', borderRadius: '8px', marginBottom: '20px', fontSize: '14px', border: '1px solid #FFEDD5' }}>
                                        <strong>Kampanye Memiliki Donasi</strong>
                                        <p style={{ margin: '4px 0 0 0' }}>Informasi utama kampanye ini dikunci demi transparansi. Silakan gunakan tab <strong>Laporan Harian</strong> untuk memberikan update kepada donatur.</p>
                                    </div>
                                )}
                                <div className={styles.formField}>
                                    <label className={styles.statLabel}>Judul</label>
                                    <input
                                        className={styles.input}
                                        value={selectedCampaign.title}
                                        onChange={(e) => setSelectedCampaign({ ...selectedCampaign, title: e.target.value })}
                                        disabled={selectedCampaign.currentAmount > 0}
                                        style={selectedCampaign.currentAmount > 0 ? { background: '#f5f5f5', cursor: 'not-allowed' } : {}}
                                    />
                                </div>
                                <div className={styles.formField}>
                                    <label className={styles.statLabel}>Deskripsi</label>
                                    <textarea
                                        className={styles.input}
                                        style={{ height: '100px', resize: 'none', fontFamily: 'inherit', ...(selectedCampaign.currentAmount > 0 ? { background: '#f5f5f5', cursor: 'not-allowed' } : {}) }}
                                        value={selectedCampaign.description}
                                        onChange={(e) => setSelectedCampaign({ ...selectedCampaign, description: e.target.value })}
                                        disabled={selectedCampaign.currentAmount > 0}
                                    />
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    <div className={styles.formField}>
                                        <label className={styles.statLabel}>Kategori</label>
                                        <input
                                            className={styles.input}
                                            value={selectedCampaign.categoryDetail}
                                            onChange={(e) => setSelectedCampaign({ ...selectedCampaign, categoryDetail: e.target.value })}
                                            disabled={selectedCampaign.currentAmount > 0}
                                            style={selectedCampaign.currentAmount > 0 ? { background: '#f5f5f5', cursor: 'not-allowed' } : {}}
                                        />
                                    </div>
                                    <div className={styles.formField}>
                                        <label className={styles.statLabel}>Target (Rp)</label>
                                        <input
                                            type="text"
                                            className={styles.input}
                                            value={formatToIDR(selectedCampaign.targetAmount)}
                                            onChange={(e) => setSelectedCampaign({
                                                ...selectedCampaign,
                                                targetAmount: parseFormattedNumeric(e.target.value)
                                            })}
                                            disabled={selectedCampaign.currentAmount > 0}
                                            style={selectedCampaign.currentAmount > 0 ? { background: '#f5f5f5', cursor: 'not-allowed' } : {}}
                                        />
                                    </div>
                                </div>

                                <div className={styles.formField}>
                                    <label className={styles.statLabel}>Link Live Stream / YouTube</label>
                                    <input
                                        className={styles.input}
                                        placeholder="https://www.youtube.com/watch?v=..."
                                        value={selectedCampaign.liveMediaUrl || ''}
                                        onChange={(e) => setSelectedCampaign({ ...selectedCampaign, liveMediaUrl: e.target.value })}
                                        disabled={selectedCampaign.currentAmount > 0}
                                        style={selectedCampaign.currentAmount > 0 ? { background: '#f5f5f5', cursor: 'not-allowed' } : {}}
                                    />
                                </div>

                                <div className={styles.modalActions}>
                                    <button type="button" className={styles.cancelBtn} onClick={() => setEditModalOpen(false)}>Butuh Bantuan?</button>
                                    {!selectedCampaign.currentAmount && (
                                        <button type="submit" className={styles.saveBtn}>Simpan Perubahan</button>
                                    )}
                                    {selectedCampaign.currentAmount > 0 && (
                                        <button type="button" onClick={() => setModalTab('update')} className={styles.saveBtn}>Ke Laporan Harian →</button>
                                    )}
                                </div>
                            </form>
                        ) : (
                            <form onSubmit={handleSendUpdate}>
                                {isCooldownActive && (
                                    <div style={{ padding: '12px', background: '#FEF2F2', color: '#991B1B', borderRadius: '8px', marginBottom: '20px', fontSize: '14px', border: '1px solid #FECACA' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                            <Clock size={16} />
                                            <strong>Batas Update Tercapai</strong>
                                        </div>
                                        <p style={{ margin: '0 0 10px 0', opacity: 0.8 }}>Anda sudah mengirim kabar untuk kampanye ini. Sesuai kebijakan transparansi, Anda dapat mengirim laporan berikutnya 24 jam setelah laporan terakhir.</p>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'rgba(153, 27, 27, 0.05)', padding: '8px', borderRadius: '6px', border: '1px dashed rgba(153, 27, 27, 0.2)' }}>
                                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600, opacity: 0.7 }}>Reset Dalam</span>
                                                <span style={{ fontSize: '18px', fontWeight: 800, fontFamily: 'monospace', letterSpacing: '1px' }}>{countdown}</span>
                                            </div>
                                            <div style={{ height: '24px', width: '1px', background: 'rgba(153, 27, 27, 0.2)' }}></div>
                                            <p style={{ fontSize: '12px', margin: 0, lineHeight: 1.4 }}>
                                                Update Terakhir: <br />
                                                <strong>{lastUpdateDate?.toLocaleString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB</strong>
                                            </p>
                                        </div>
                                    </div>
                                )}
                                <div className={styles.formField}>
                                    <label className={styles.statLabel}>Judul Kabar</label>
                                    <input
                                        className={styles.input}
                                        placeholder="Contoh: Penyerahan dana tahap 1"
                                        value={updateForm.title}
                                        onChange={(e) => setUpdateForm({ ...updateForm, title: e.target.value })}
                                        required
                                        disabled={isCooldownActive}
                                        style={isCooldownActive ? { background: '#f5f5f5', cursor: 'not-allowed' } : {}}
                                    />
                                </div>
                                <div className={styles.formField}>
                                    <label className={styles.statLabel}>Isi Laporan / Cerita</label>
                                    <textarea
                                        className={styles.input}
                                        placeholder="Ceritakan perkembangan terbaru..."
                                        style={{ height: '100px', resize: 'none', fontFamily: 'inherit', ...(isCooldownActive ? { background: '#f5f5f5', cursor: 'not-allowed' } : {}) }}
                                        value={updateForm.content}
                                        onChange={(e) => setUpdateForm({ ...updateForm, content: e.target.value })}
                                        required
                                        disabled={isCooldownActive}
                                    />
                                </div>
                                <div className={styles.formField}>
                                    <label className={styles.statLabel}>Link Video (YouTube) - Opsional</label>
                                    <input
                                        className={styles.input}
                                        placeholder="https://youtube.com/..."
                                        value={updateForm.videoUrl}
                                        onChange={(e) => setUpdateForm({ ...updateForm, videoUrl: e.target.value })}
                                        disabled={isCooldownActive}
                                        style={isCooldownActive ? { background: '#f5f5f5', cursor: 'not-allowed' } : {}}
                                    />
                                </div>
                                <div className={styles.modalActions}>
                                    <button type="button" className={styles.cancelBtn} onClick={() => setEditModalOpen(false)}>Batal</button>
                                    {!isCooldownActive && (
                                        <button type="submit" className={styles.saveBtn}>Kirim Laporan</button>
                                    )}
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
