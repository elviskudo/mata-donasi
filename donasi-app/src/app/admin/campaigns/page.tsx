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
    Plus,
    Users,
    Search,
    Filter,
    ArrowLeft,
    ChevronLeft,
    ChevronRight,
    Clock,
    Banknote,
    CreditCard
} from 'lucide-react';
import { Alert, Toast } from '@/utils/swal';
import styles from './campaigns.module.css';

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
    updatedAt: string;
    isLive?: boolean;
    imageUrl?: string;
    liveMediaUrl?: string;
    updates?: { activityDate: string }[];
    deadline?: string;
    liveEndsAt?: string;
    availableBalance?: number;
}

export default function AdminCampaignsPage() {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<any>(null);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);

    // Filter States
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [filters, setFilters] = useState({
        status: 'all',
        category: '',
        sort: 'smart'
    });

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
            const userStr = localStorage.getItem('admin_user');

            if (!isAdmin || !token || !userStr) {
                router.push('/admin/login');
                return false;
            }

            const userData = JSON.parse(userStr);
            if (userData.role !== 'ADMIN' && userData.role !== 'OWNER' && userData.role !== 'MANAJEMEN') {
                router.push('/admin/login');
                return false;
            }

            setUser(userData);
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

        let isReportAllowed = false;
        if (camp.isLive && camp.liveEndsAt) {
            const now = new Date();
            const endsAt = new Date(camp.liveEndsAt);
            if (now <= endsAt) {
                const startedAt = new Date(endsAt.getTime() - 7 * 24 * 60 * 60 * 1000);
                const diffMs = now.getTime() - startedAt.getTime();
                const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                if (diffDays <= 7) {
                    isReportAllowed = true;
                }
            }
        }

        // If has donations AND report is allowed, default to 'update' tab, otherwise 'info'
        setModalTab(camp.currentAmount > 0 && isReportAllowed ? 'update' : 'info');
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

    const handleWithdraw = async (id: string, amount: number) => {
        setLoading(true);
        try {
            // 1. Fetch real available balance
            const balRes = await fetch(`http://localhost:3001/disbursements/available/${id}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            const response = await balRes.json();
            const balData = response.data || {};
            const available = balData.availableBalance || 0;
            const author = balData.author || {};

            if (available <= 0) {
                setLoading(false);
                return Toast.fire({ icon: 'error', title: 'Saldo 0', text: 'Tidak ada dana yang bisa dicairkan saat ini.' });
            }

            setLoading(false);

            // 2. Select Method
            const { value: method } = await Alert.fire({
                title: 'Pilih Metode Pencairan',
                input: 'radio',
                inputOptions: {
                    'BANK_TRANSFER': 'Transfer Bank (Manual)',
                    'WALLET': 'Masuk Saldo Kebaikan (Instan)'
                },
                inputValue: 'BANK_TRANSFER',
                confirmButtonText: 'Lanjutkan',
                confirmButtonColor: '#00BA88',
                showCancelButton: true,
                cancelButtonText: 'Batal'
            });

            if (!method) return;

            // 3. Show detail modal
            const isWallet = method === 'WALLET';
            const { value: formValues } = await Alert.fire({
                title: 'Konfirmasi Pencairan Dana',
                html: `
                    <div style="text-align: left; padding: 1rem; background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 20px;">
                        <div style="margin-bottom: 0;">
                            <label style="font-size: 0.75rem; color: #64748b; font-weight: 700; text-transform: uppercase;">Dana Tersedia</label>
                            <div style="font-size: 1.5rem; font-weight: 800; color: #00BA88;">${formatToIDR(available)}</div>
                        </div>
                    </div>
                    
                    <div style="text-align: left;">
                        <label style="font-weight: 700; font-size: 14px; margin-bottom: 8px; display: block; color: #1a1a1a;">Jumlah Penarikan (IDR)</label>
                        <input id="swal-amount" type="text" class="swal2-input" value="${available.toLocaleString('id-ID')}" style="width: 100%; margin: 0 0 15px 0; border-radius: 8px; border: 1px solid #ddd; height: 44px; padding: 0 12px; box-sizing: border-box;">
                        
                        ${!isWallet ? `
                        <div style="margin-top: 15px; padding: 15px; background: #fffbeb; border: 1px solid #fef3c7; border-radius: 10px; margin-bottom: 15px;">
                            <label style="font-weight: 800; font-size: 12px; margin-bottom: 12px; display: block; color: #92400e; text-transform: uppercase;">Informasi Rekening Tujuan</label>
                            
                            <label style="font-weight: 600; font-size: 12px; margin-bottom: 4px; display: block; color: #444;">Nama Bank / Kartu</label>
                            <input id="swal-bank-name" type="text" class="swal2-input" value="${author.bankName || ''}" placeholder="Contoh: BCA, Mandiri, BNI..." style="width: 100%; margin: 0 0 10px 0; border-radius: 6px; border: 1px solid #ddd; height: 38px; font-size: 14px;">
                            
                            <label style="font-weight: 600; font-size: 12px; margin-bottom: 4px; display: block; color: #444;">Nomor Rekening / Card Number</label>
                            <input id="swal-bank-account" type="text" class="swal2-input" value="${author.bankAccount || ''}" placeholder="Masukkan nomor rekening..." style="width: 100%; margin: 0 0 10px 0; border-radius: 6px; border: 1px solid #ddd; height: 38px; font-size: 14px;">
                            
                            <label style="font-weight: 600; font-size: 12px; margin-bottom: 4px; display: block; color: #444;">Nama Pemilik Rekening</label>
                            <input id="swal-bank-host" type="text" class="swal2-input" value="${author.bankHost || ''}" placeholder="Nama sesuai di buku tabungan..." style="width: 100%; margin: 0; border-radius: 6px; border: 1px solid #ddd; height: 38px; font-size: 14px;">
                        </div>
                        ` : `
                        <div style="margin-top: 15px; padding: 15px; background: #f0fdf4; border: 1px solid #dcfce7; border-radius: 10px; margin-bottom: 15px;">
                            <label style="font-weight: 800; font-size: 11px; color: #15803d; text-transform: uppercase;">Tujuan: Saldo Kebaikan (Internal)</label>
                            <div style="font-weight: 600; color: #166534; font-size: 14px; margin-top: 4px;">Akun: ${author.name}</div>
                        </div>
                        `}

                        <label style="font-weight: 700; font-size: 14px; margin-bottom: 8px; display: block; color: #1a1a1a;">Catatan Penggunaan (Publik)</label>
                        <textarea id="swal-purpose" class="swal2-textarea" placeholder="Contoh: Pembelian sembako tahap 1, Biaya operasional rumah sakit..." style="width: 100%; margin: 0; min-height: 80px; border-radius: 8px; border: 1px solid #ddd; padding: 12px; font-family: inherit; font-size: 14px; box-sizing: border-box;"></textarea>
                    </div>
                `,
                didOpen: () => {
                    const amountInput = document.getElementById('swal-amount') as HTMLInputElement;
                    amountInput.addEventListener('input', (e) => {
                        let value = amountInput.value.replace(/[^0-9]/g, '');
                        if (value) {
                            amountInput.value = Number(value).toLocaleString('id-ID');
                        } else {
                            amountInput.value = '';
                        }
                    });
                },
                focusConfirm: false,
                showCancelButton: true,
                confirmButtonText: 'Ajukan Pencairan',
                confirmButtonColor: '#00BA88',
                cancelButtonText: 'Batal',
                preConfirm: () => {
                    const rawAmount = (document.getElementById('swal-amount') as HTMLInputElement).value;
                    const amount = parseFormattedNumeric(rawAmount);
                    const purpose = (document.getElementById('swal-purpose') as HTMLTextAreaElement).value;

                    // Manual Credentials
                    const bName = !isWallet ? (document.getElementById('swal-bank-name') as HTMLInputElement).value : '';
                    const bAccount = !isWallet ? (document.getElementById('swal-bank-account') as HTMLInputElement).value : '';
                    const bHost = !isWallet ? (document.getElementById('swal-bank-host') as HTMLInputElement).value : '';

                    if (!amount || amount < 10000) {
                        Alert.showValidationMessage('Minimal penarikan Rp 10.000');
                        return false;
                    }
                    if (amount > available) {
                        Alert.showValidationMessage('Saldo tidak mencukupi');
                        return false;
                    }

                    if (!isWallet) {
                        if (!bName) { Alert.showValidationMessage('Nama Bank wajib diisi'); return false; }
                        if (!bAccount) { Alert.showValidationMessage('Nomor Rekening wajib diisi'); return false; }
                        if (!bHost) { Alert.showValidationMessage('Nama Pemilik Rekening wajib diisi'); return false; }
                    }

                    if (!purpose || purpose.length < 10) {
                        Alert.showValidationMessage('Catatan minimal 10 karakter untuk transparansi');
                        return false;
                    }

                    return {
                        amount: amount,
                        purpose: purpose,
                        bankName: bName,
                        bankAccountNumber: bAccount,
                        bankAccountName: bHost
                    };
                }
            });

            if (formValues) {
                // 4. Submit request
                const res = await fetch(`http://localhost:3001/disbursements/request`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    },
                    body: JSON.stringify({
                        campaignId: id,
                        amount: formValues.amount,
                        method: method,
                        purpose: formValues.purpose,
                        bankName: formValues.bankName,
                        bankAccountNumber: formValues.bankAccountNumber,
                        bankAccountName: formValues.bankAccountName
                    })
                });

                const result = await res.json();

                if (res.ok) {
                    Toast.fire({
                        icon: 'success',
                        title: 'Permintaan Terkirim',
                        text: 'Pencairan dana sedang diproses oleh tim keuangan.'
                    });
                    fetchCampaigns();
                } else {
                    Toast.fire({ icon: 'error', title: 'Gagal', text: result.message || 'Terjadi kesalahan sistem' });
                }
            }
        } catch (error) {
            setLoading(false);
            Toast.fire({ icon: 'error', title: 'Terjadi Kesalahan' });
        }
    };

    const handleDelete = async (id: string) => {
        const camp = campaigns.find(c => c.id === id);
        if (!camp) return;

        const currentVal = Number(camp.currentAmount || 0);
        const hasDonations = currentVal > 0;
        const available = camp.availableBalance ?? currentVal;
        const isWithdrawn = camp.status === 'WITHDRAWN';
        const isFullyRequested = available <= 0 && hasDonations;

        const result = await Alert.fire({
            title: 'Hapus Kampanye?',
            text: "Data yang dihapus (termasuk riwayat donasi dan laporan) tidak dapat dikembalikan!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Ya, Hapus!',
            cancelButtonText: 'Batal',
            reverseButtons: true,
            confirmButtonColor: '#ff4d4f'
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
                } else {
                    const error = await res.json();
                    Toast.fire({
                        icon: 'error',
                        title: 'Gagal Menghapus',
                        text: error.message || 'Terjadi kesalahan pada server'
                    });
                }
            } catch (error) {
                Toast.fire({
                    icon: 'error',
                    title: 'Error Jaringan',
                    text: 'Gagal menghubungi server'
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

    const filteredCampaigns = campaigns.filter(c => {
        const matchesSearch = c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (c.categoryDetail || c.category).toLowerCase().includes(searchTerm.toLowerCase());

        // Category Filter
        let matchesCategory = true;
        if (filters.category) {
            if (filters.category === 'DONASI_UMUM') {
                matchesCategory = c.category !== 'ZAKAT';
            } else if (filters.category === 'ZAKAT') {
                matchesCategory = c.category === 'ZAKAT';
            } else {
                matchesCategory = (c.categoryDetail === filters.category || c.category === filters.category);
            }
        }

        // Status Filter
        let matchesStatus = true;
        const currentVal = Number(c.currentAmount || 0);
        const targetVal = Number(c.targetAmount || 0);
        const isTargetReached = currentVal >= targetVal;
        const isWithdrawn = c.status === 'WITHDRAWN';
        const deadlineDate = c.deadline ? new Date(c.deadline) : null;
        const isExpired = deadlineDate ? deadlineDate < new Date() : false;

        if (filters.status === 'active') matchesStatus = !isTargetReached && !isExpired && !isWithdrawn;
        else if (filters.status === 'reached') matchesStatus = isTargetReached && !isWithdrawn;
        else if (filters.status === 'expired') matchesStatus = isExpired && !isWithdrawn && !isTargetReached;
        else if (filters.status === 'withdrawn') matchesStatus = isWithdrawn;

        return matchesSearch && matchesCategory && matchesStatus;
    });

    const sortedCampaigns = [...filteredCampaigns].sort((a, b) => {
        if (filters.sort === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        if (filters.sort === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        if (filters.sort === 'highest_fund') return Number(b.currentAmount || 0) - Number(a.currentAmount || 0);
        if (filters.sort === 'lowest_fund') return Number(a.currentAmount || 0) - Number(b.currentAmount || 0);
        if (filters.sort === 'highest_target') return Number(b.targetAmount || 0) - Number(a.targetAmount || 0);

        // Default 'smart' sort (Actionable first, then by activity)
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

        // Priority 1: Actionable but NOT yet withdrawn (Reached or Expired)
        const aActionable = (aReached || aExpired) && !aWithdrawn;
        const bActionable = (bReached || bExpired) && !bWithdrawn;

        if (aActionable && !bActionable) return -1;
        if (!aActionable && bActionable) return 1;

        // Priority 2: Withdrawn (Lower than actionable)
        if (aWithdrawn && !bWithdrawn) return 1;
        if (!aWithdrawn && bWithdrawn) return -1;

        // Priority 3: Latest activity (updatedAt)
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

    const ITEMS_PER_PAGE = 5;
    const indexOfLastItem = currentPage * ITEMS_PER_PAGE;
    const indexOfFirstItem = indexOfLastItem - ITEMS_PER_PAGE;
    const paginatedCampaigns = sortedCampaigns.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(sortedCampaigns.length / ITEMS_PER_PAGE);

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
                    <details className={styles.navDetails} open>
                        <summary className={styles.navCategory}>Utama <ChevronDown size={14} /></summary>
                        <div className={styles.navGroup}>
                            <a href="/admin/dashboard" className={`${styles.navItem}`}>
                                <LayoutDashboard size={20} /> Dashboard
                            </a>
                            {(user?.role === 'ADMIN' || user?.role === 'OWNER') && (
                                <>
                                    <a href="/admin/campaigns" className={`${styles.navItem} ${styles.navItemActive}`}>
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

                {/* Filters & Search */}
                <div style={{ background: 'white', padding: '1rem', borderRadius: '1rem', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', marginBottom: '1.5rem' }}>
                    <div style={{ display: 'flex', gap: '25px', alignItems: 'center' }}>
                        <div style={{ position: 'relative', flex: 1 }}>
                            <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} size={18} />
                            <input
                                type="text"
                                placeholder="Cari kampanye..."
                                style={{ width: '100%', padding: '0.6rem 1rem 0.6rem 2.5rem', borderRadius: '0.5rem', border: '1px solid #ddd', outline: 'none' }}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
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
                    </div>

                    {/* Filter Panel */}
                    {isFilterOpen && (
                        <div style={{ marginTop: '1rem', borderTop: '1px solid #eee', paddingTop: '1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 600, color: '#444' }}>Status</label>
                                <select
                                    value={filters.status}
                                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ddd', outline: 'none', fontSize: '0.9rem' }}
                                >
                                    <option value="all">Semua Status</option>
                                    <option value="active">Aktif (Belum Tercapai)</option>
                                    <option value="reached">Target Tercapai</option>
                                    <option value="expired">Waktu Habis</option>
                                    <option value="withdrawn">Dana Sudah Cair</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 600, color: '#444' }}>Kategori</label>
                                <select
                                    value={filters.category}
                                    onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ddd', outline: 'none', fontSize: '0.9rem' }}
                                >
                                    <option value="">Semua Kategori</option>
                                    <option value="DONASI_UMUM">Donasi Umum</option>
                                    <option value="ZAKAT">Program Zakat</option>
                                    <optgroup label="Kategori Spesifik">
                                        {Array.from(new Set(campaigns.map(c => c.categoryDetail || c.category))).filter(Boolean).filter(cat => cat !== 'ZAKAT' && cat !== 'DONASI_UMUM' && cat !== 'GALANG_DANA').map(cat => (
                                            <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                    </optgroup>
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 600, color: '#444' }}>Urutkan</label>
                                <select
                                    value={filters.sort}
                                    onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ddd', outline: 'none', fontSize: '0.9rem' }}
                                >
                                    <option value="smart">Prioritas (Default)</option>
                                    <option value="newest">Paling Baru</option>
                                    <option value="oldest">Paling Lama</option>
                                    <option value="highest_fund">Dana Terbanyak</option>
                                    <option value="lowest_fund">Dana Sedikit</option>
                                    <option value="highest_target">Target Terbesar</option>
                                </select>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                                <button
                                    onClick={() => setFilters({ status: 'all', category: '', sort: 'smart' })}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px dashed #cfcfcf', background: 'transparent', color: '#666', fontSize: '0.9rem', cursor: 'pointer' }}
                                >
                                    Reset Filter
                                </button>
                            </div>
                        </div>
                    )}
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
                                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                                                <div style={{ width: '48px', height: '48px', borderRadius: '8px', background: '#f1f5f9', overflow: 'hidden', flexShrink: 0, border: '1px solid #e2e8f0' }}>
                                                    {camp.imageUrl && <img src={camp.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                                                </div>
                                                <div style={{ minWidth: 0 }}>
                                                    <div className={styles.campaignTitleText} title={camp.title}>{camp.title}</div>
                                                    <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 500 }}>{new Date(camp.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
                                                <span className={styles.badge} style={{ background: '#f1f5f9', color: '#475569' }}>
                                                    {camp.categoryDetail || camp.category}
                                                </span>
                                                {(() => {
                                                    if (!camp.isLive || !camp.liveEndsAt) return null;
                                                    const now = new Date();
                                                    const endsAt = new Date(camp.liveEndsAt);
                                                    if (now > endsAt) return null;

                                                    const startedAt = new Date(endsAt.getTime() - 7 * 24 * 60 * 60 * 1000);
                                                    const diffMs = now.getTime() - startedAt.getTime();
                                                    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

                                                    if (diffDays <= 7) {
                                                        return (
                                                            <span className={styles.badge} style={{ background: '#fff1f2', color: '#e11d48', fontSize: '0.65rem' }}>
                                                                LIVE
                                                            </span>
                                                        );
                                                    }
                                                    return null;
                                                })()}
                                            </div>
                                        </td>
                                        <td style={{ fontWeight: 600, color: '#475569', whiteSpace: 'nowrap' }}>
                                            {formatToIDR(camp.targetAmount)}
                                        </td>
                                        <td style={{ fontWeight: 700, color: '#00BA88', whiteSpace: 'nowrap' }}>
                                            {formatToIDR(camp.currentAmount)}
                                        </td>
                                        <td style={{ fontWeight: 600, color: '#64748b', whiteSpace: 'nowrap' }}>
                                            {formatToIDR(Math.max(0, camp.targetAmount - camp.currentAmount))}
                                        </td>
                                        <td>
                                            {(() => {
                                                const currentVal = Number(camp.currentAmount || 0);
                                                const targetVal = Number(camp.targetAmount || 0);
                                                const hasDonations = currentVal > 0;
                                                const isTargetReached = currentVal >= targetVal;
                                                const isWithdrawn = camp.status === 'WITHDRAWN';
                                                const isFullyRequested = camp.availableBalance !== undefined && camp.availableBalance <= 0 && hasDonations;
                                                const deadlineDate = camp.deadline ? new Date(camp.deadline) : null;
                                                const isExpired = deadlineDate ? deadlineDate < new Date() : false;

                                                if (isWithdrawn) {
                                                    return (
                                                        <span className={styles.badge} style={{ background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' }}>
                                                            Dana Dicairkan
                                                        </span>
                                                    );
                                                }

                                                if (isFullyRequested && !isWithdrawn) {
                                                    return (
                                                        <span className={styles.badge} style={{ background: '#fff7ed', color: '#9a3412', border: '1px solid #ffedd5' }}>
                                                            Proses Cair
                                                        </span>
                                                    );
                                                }

                                                if (isTargetReached) {
                                                    return (
                                                        <span className={styles.badge} style={{ background: '#f0fdf4', color: '#166534' }}>
                                                            Tercapai
                                                        </span>
                                                    );
                                                }

                                                if (isExpired) {
                                                    return (
                                                        <span className={styles.badge} style={{ background: '#fef2f2', color: '#991b1b' }}>
                                                            Waktu Habis
                                                        </span>
                                                    );
                                                }

                                                return (
                                                    <span className={styles.badgeActive} style={{ textTransform: 'uppercase' }}>
                                                        {camp.status || 'Aktif'}
                                                    </span>
                                                );
                                            })()}
                                        </td>
                                        <td style={{ textAlign: 'right' }}>
                                            <div className={styles.actions} style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                                                {(() => {
                                                    const currentVal = Number(camp.currentAmount || 0);
                                                    const targetVal = Number(camp.targetAmount || 0);
                                                    const isTargetReached = currentVal >= targetVal;
                                                    const isWithdrawn = camp.status === 'WITHDRAWN';
                                                    const hasDonations = currentVal > 0;
                                                    const isFullyRequested = camp.availableBalance !== undefined && camp.availableBalance <= 0 && hasDonations;

                                                    const availableBal = Number(camp.availableBalance || 0);
                                                    const isProcessing = isFullyRequested && !isWithdrawn;
                                                    // Show Withdraw button if there is available balance, regardless of status
                                                    const showWithdraw = !isProcessing && (availableBal > 0 || (hasDonations && !isWithdrawn));
                                                    const withdrawDisabled = isProcessing;

                                                    // Can delete ONLY if withdrawn or never had donations
                                                    const canDelete = isWithdrawn || !hasDonations;

                                                    return (
                                                        <>
                                                            {showWithdraw && (
                                                                <button
                                                                    onClick={() => !withdrawDisabled && handleWithdraw(camp.id, currentVal)}
                                                                    className={styles.editBtn}
                                                                    title={withdrawDisabled ? "Pencairan sedang diproses" : "Tarik Dana"}
                                                                    style={{
                                                                        background: withdrawDisabled ? '#f1f5f9' : '#00BA88',
                                                                        color: withdrawDisabled ? '#94a3b8' : 'white',
                                                                        padding: '8px 16px',
                                                                        fontSize: '0.7rem',
                                                                        fontWeight: 800,
                                                                        borderRadius: '8px',
                                                                        cursor: withdrawDisabled ? 'not-allowed' : 'pointer',
                                                                        border: 'none',
                                                                        boxShadow: withdrawDisabled ? 'none' : '0 2px 4px rgba(0, 186, 136, 0.2)',
                                                                        whiteSpace: 'nowrap'
                                                                    }}
                                                                    disabled={withdrawDisabled}
                                                                >
                                                                    {withdrawDisabled ? 'DIPROSES' : 'TARIK DANA'}
                                                                </button>
                                                            )}
                                                            <button
                                                                onClick={() => router.push(`/admin/donors?campaignId=${camp.id}`)}
                                                                className={styles.editBtn}
                                                                title="Lihat Donatur & Doa"
                                                                style={{ background: '#f0f9ff', color: '#0369a1', padding: '8px', borderRadius: '8px' }}
                                                            >
                                                                <Users size={18} />
                                                            </button>
                                                            <button
                                                                onClick={() => handleEdit(camp)}
                                                                className={styles.editBtn}
                                                                title="Edit Kampanye & Laporan"
                                                                style={{ background: '#f0f9ff', color: '#0369a1', padding: '8px', borderRadius: '8px' }}
                                                            >
                                                                <Edit size={18} />
                                                            </button>
                                                            <button
                                                                onClick={() => canDelete && handleDelete(camp.id)}
                                                                className={`${styles.editBtn} ${!canDelete ? styles.disabledBtn : ''}`}
                                                                style={canDelete ? { background: '#fef2f2', color: '#b91c1c', padding: '8px', borderRadius: '8px' } : { padding: '8px', borderRadius: '8px' }}
                                                                title={!canDelete ? "Hanya dapat dihapus setelah Tarik Dana" : "Hapus"}
                                                                disabled={!canDelete}
                                                            >
                                                                <Trash2 size={18} />
                                                            </button>
                                                        </>
                                                    );
                                                })()}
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
                            {(() => {
                                let isReportAllowed = false;
                                if (selectedCampaign.isLive && selectedCampaign.liveEndsAt) {
                                    const now = new Date();
                                    const endsAt = new Date(selectedCampaign.liveEndsAt);
                                    if (now <= endsAt) {
                                        const startedAt = new Date(endsAt.getTime() - 7 * 24 * 60 * 60 * 1000);
                                        const diffMs = now.getTime() - startedAt.getTime();
                                        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                                        if (diffDays <= 7) {
                                            isReportAllowed = true;
                                        }
                                    }
                                }

                                if (isReportAllowed) {
                                    return (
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
                                    );
                                }
                                return null;
                            })()}
                        </div>

                        {modalTab === 'info' ? (
                            <form onSubmit={handleUpdate}>
                                {selectedCampaign.currentAmount > 0 && (
                                    <div style={{ padding: '12px', background: '#FFF4E5', color: '#663C00', borderRadius: '8px', marginBottom: '20px', fontSize: '14px', border: '1px solid #FFEDD5' }}>
                                        <strong>Kampanye Memiliki Donasi</strong>
                                        <p style={{ margin: '4px 0 0 0' }}>Informasi utama kampanye ini dikunci demi transparansi. Jika memenuhi syarat, silakan gunakan tab <strong>Laporan Harian</strong> untuk memberikan update kepada donatur.</p>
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
                                    {(() => {
                                        let isReportAllowed = false;
                                        if (selectedCampaign.isLive && selectedCampaign.liveEndsAt) {
                                            const now = new Date();
                                            const endsAt = new Date(selectedCampaign.liveEndsAt);
                                            if (now <= endsAt) {
                                                const startedAt = new Date(endsAt.getTime() - 7 * 24 * 60 * 60 * 1000);
                                                const diffMs = now.getTime() - startedAt.getTime();
                                                const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                                                if (diffDays <= 7) {
                                                    isReportAllowed = true;
                                                }
                                            }
                                        }

                                        if (selectedCampaign.currentAmount > 0 && isReportAllowed) {
                                            return (
                                                <button type="button" onClick={() => setModalTab('update')} className={styles.saveBtn}>Ke Laporan Harian →</button>
                                            );
                                        }
                                        return null;
                                    })()}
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
