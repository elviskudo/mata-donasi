'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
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
    ExternalLink,
    Banknote,
    Wallet,
    Loader2,
    Clock,
    FileText,
    CreditCard
} from 'lucide-react';
import { Alert, Toast } from '@/utils/swal';
import styles from '../dashboard/dashboard.module.css';

const formatToIDR = (value: number) => {
    return 'RP ' + Number(value).toLocaleString('id-ID');
};

interface DisbursementRequest {
    id: string;
    campaignId: string;
    amount: number;
    status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
    method: 'BANK_TRANSFER' | 'WALLET';
    bankName: string;
    bankAccountNumber: string;
    bankAccountName: string;
    adminNotes: string;
    purpose: string;
    receiptUrl: string;
    createdAt: string;
    campaign: {
        title: string;
        author: {
            name: string;
            email: string;
        }
    }
}

export default function AdminDisbursementsPage() {
    const [requests, setRequests] = useState<DisbursementRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [settings, setSettings] = useState<any>(null);
    const [user, setUser] = useState<any>(null);
    const router = useRouter();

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
            if (userData.role !== 'MANAJEMEN' && userData.role !== 'OWNER') {
                router.push('/admin/login');
                return false;
            }
            setUser(userData);
            return true;
        };

        if (checkAuth()) {
            fetchRequests();
            fetchSettings();
        }
    }, [router]);

    const fetchSettings = async () => {
        try {
            const res = await fetch('http://localhost:3001/settings');
            if (res.ok) {
                const data = await res.json();
                setSettings(data.data || data);
            }
        } catch (e) {
            console.error("Failed to fetch settings", e);
        }
    };

    const fetchRequests = async () => {
        try {
            const res = await fetch('http://localhost:3001/disbursements/admin/all', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            if (res.ok) {
                const response = await res.json();
                // Unwrap the data from the TransformInterceptor
                setRequests(response.data || []);
            }
        } catch (error) {
            console.error("Failed to fetch disbursement requests", error);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateStatus = async (id: string, newStatus: string) => {
        const actionText = newStatus === 'APPROVED' ? 'Setujui' : newStatus === 'REJECTED' ? 'Tolak' : 'Selesaikan';

        const { value: notes } = await Alert.fire({
            title: `${actionText} Pencairan?`,
            input: 'textarea',
            inputLabel: 'Catatan Admin (Opsional)',
            inputPlaceholder: 'Tulis keterangan di sini...',
            showCancelButton: true,
            confirmButtonText: 'Lanjutkan',
            cancelButtonText: 'Batal',
            confirmButtonColor: newStatus === 'REJECTED' ? '#ef4444' : '#00BA88',
        });

        if (notes === undefined) return; // Cancelled

        try {
            const res = await fetch(`http://localhost:3001/disbursements/${id}/status`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ status: newStatus, adminNotes: notes })
            });

            if (res.ok) {
                Toast.fire({
                    icon: 'success',
                    title: `Pencairan Berhasil di-${newStatus.toLowerCase()}`
                });
                fetchRequests();
            }
        } catch (error) {
            Toast.fire({
                icon: 'error',
                title: 'Gagal memperbarui status'
            });
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('isAdminLoggedIn');
        localStorage.removeItem('token');
        router.push('/admin/login');
    };

    const handleViewInvoice = (req: DisbursementRequest) => {
        const invoiceNo = `INV/DISB/${new Date(req.createdAt).getFullYear()}/${req.id.substring(0, 8).toUpperCase()}`;
        const feePercent = settings?.platformFeePercentage || 0;
        const taxAmount = Math.floor(req.amount * (Number(feePercent) / 100));
        const netAmount = req.amount - taxAmount;

        Alert.fire({
            width: '850px',
            padding: '0',
            background: '#fff',
            showConfirmButton: true,
            confirmButtonText: 'Cetak / Simpan PDF',
            showCancelButton: true,
            cancelButtonText: 'Tutup',
            html: `
                <div id="invoice-print-area" style="padding: 25px; text-align: left; font-family: 'Inter', sans-serif; color: #1a1a1a; line-height: 1.4; font-size: 13px;">
                    <!-- Header -->
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #f1f5f9; padding-bottom: 12px; margin-bottom: 12px;">
                        <div>
                            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 6px;">
                                <div style="width: 30px; height: 30px; background: #00BA88; border-radius: 6px; display: flex; align-items: center; justify-content: center; color: white; font-weight: 900; font-size: 16px;">M</div>
                                <h2 style="margin: 0; color: #00BA88; font-size: 18px; font-weight: 800; letter-spacing: -0.5px;">${settings?.siteName || 'MataDonasi'}</h2>
                            </div>
                            <h1 style="margin: 0; font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 1.5px;">Invoice Pencairan Dana</h1>
                        </div>
                        <div style="text-align: right;">
                            <div style="font-size: 15px; font-weight: 800; color: #1e293b; margin-bottom: 2px;"># ${invoiceNo}</div>
                            <p style="margin: 0; color: #64748b; font-size: 11px; font-weight: 500;">Dibuat: ${new Date(req.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                        </div>
                    </div>

                    <!-- Parties -->
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 25px; margin-bottom: 15px;">
                        <div>
                            <p style="margin: 0 0 5px 0; color: #94a3b8; font-size: 9px; text-transform: uppercase; font-weight: 800; letter-spacing: 0.8px;">Diberikan Kepada:</p>
                            <h4 style="margin: 0; font-size: 14px; font-weight: 800; color: #1e293b;">${req.campaign.author.name}</h4>
                            <p style="margin: 2px 0 0 0; color: #475569; font-size: 11px;">${req.campaign.author.email}</p>
                            <div style="margin-top: 6px; font-size: 11px; color: #64748b; background: #f8fafc; padding: 6px 10px; border-radius: 6px; border-left: 3px solid #cbd5e1;">
                                <strong>Tujuan:</strong> ${req.purpose || 'Kebutuhan Kampanye'}
                            </div>
                        </div>
                        <div>
                            <p style="margin: 0 0 5px 0; color: #94a3b8; font-size: 9px; text-transform: uppercase; font-weight: 800; letter-spacing: 0.8px;">Rincian Pembayaran:</p>
                            <div style="display: grid; grid-template-columns: 90px 1fr; gap: 4px; font-size: 11px;">
                                <span style="color: #64748b;">Metode:</span>
                                <span style="font-weight: 600; color: #1e293b;">${req.method === 'WALLET' ? 'Saldo Kebaikan' : 'Transfer Bank'}</span>
                                <span style="color: #64748b;">Lokasi:</span>
                                <span style="font-weight: 600; color: #1e293b;">${req.bankName || '-'}</span>
                                <span style="color: #64748b;">Rekening:</span>
                                <span style="font-weight: 600; color: #1e293b;">${req.bankAccountNumber || '-'}</span>
                                <span style="color: #64748b;">Atas Nama:</span>
                                <span style="font-weight: 600; color: #1e293b;">${req.bankAccountName || '-'}</span>
                            </div>
                        </div>
                    </div>

                    <!-- Items Table -->
                    <table style="width: 100%; border-collapse: collapse; margin-bottom: 12px;">
                        <thead>
                            <tr style="border-bottom: 2px solid #e2e8f0;">
                                <th style="padding: 6px 0; text-align: left; font-size: 9px; color: #94a3b8; text-transform: uppercase; font-weight: 800;">Deskripsi Pencairan</th>
                                <th style="padding: 6px 0; text-align: right; font-size: 9px; color: #94a3b8; text-transform: uppercase; font-weight: 800;">Nominal</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr style="border-bottom: 1px solid #f1f5f9;">
                                <td style="padding: 10px 0;">
                                    <div style="font-weight: 700; font-size: 13px; color: #1e293b; margin-bottom: 2px;">Pencairan Dana Donasi</div>
                                    <div style="font-size: 11px; color: #64748b;">Kampanye: ${req.campaign.title.substring(0, 60)}${req.campaign.title.length > 60 ? '...' : ''}</div>
                                </td>
                                <td style="padding: 10px 0; text-align: right; font-weight: 700; font-size: 14px; color: #1e293b;">
                                    ${formatToIDR(req.amount)}
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    <!-- Summary -->
                    <div style="display: flex; justify-content: flex-end; margin-bottom: 12px;">
                        <div style="width: 250px; background: #f8fafc; padding: 10px; border-radius: 8px;">
                            <div style="display: flex; justify-content: space-between; margin-bottom: 4px; font-size: 12px; color: #64748b;">
                                <span>Subtotal</span>
                                <span>${formatToIDR(req.amount)}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 4px; font-size: 12px; color: #ef4444;">
                                <span>Potongan PPh/Biaya (${feePercent}%)</span>
                                <span>- ${formatToIDR(taxAmount)}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; padding-top: 4px; border-top: 2px dashed #e2e8f0; font-size: 15px; font-weight: 800; color: #00BA88;">
                                <span>TOTAL CAIR</span>
                                <span>${formatToIDR(netAmount)}</span>
                            </div>
                        </div>
                    </div>

                    <!-- Status Label Overlay -->
                    <div style="position: absolute; top: 100px; right: 40px; transform: rotate(-15deg); border: 3px solid ${req.status === 'COMPLETED' ? '#00BA88' : '#cbd5e1'}; border-radius: 6px; padding: 4px 10px; color: ${req.status === 'COMPLETED' ? '#00BA88' : '#cbd5e1'}; font-weight: 900; font-size: 22px; opacity: 0.15; pointer-events: none; text-transform: uppercase;">
                        ${req.status}
                    </div>

                    <!-- Notes -->
                    <div style="margin-bottom: 15px;">
                        <p style="margin: 0 0 4px 0; font-size: 9px; font-weight: 800; color: #94a3b8; text-transform: uppercase;">Catatan Admin:</p>
                        <div style="font-size: 11px; color: #475569; font-style: italic;">
                            ${req.adminNotes || 'Bukti sah transaksi penarikan dana platform.'}
                        </div>
                    </div>

                    <!-- Footer -->
                    <div style="display: flex; justify-content: space-between; align-items: flex-end; border-top: 1px solid #f1f5f9; padding-top: 12px;">
                        <div style="font-size: 10px; color: #94a3b8; max-width: 300px; line-height: 1.3;">
                            <strong>MataDonasi Finance</strong><br>
                            ${settings?.address || 'Jakarta, Indonesia'}<br>
                            ${settings?.email || 'finance@matadonasi.com'}
                        </div>
                        <div style="text-align: center; min-width: 140px;">
                            <p style="margin: 0 0 30px 0; font-size: 11px; color: #64748b; font-weight: 600;">Authorized By,</p>
                            <div style="border-top: 1.5px solid #1e293b; padding-top: 6px; font-weight: 800; font-size: 11px; color: #1e293b; text-transform: uppercase;">
                                SYSTEM FINANCE
                            </div>
                        </div>
                    </div>
                </div>
            `,
            showDenyButton: true,
            denyButtonText: 'Download PDF',
            denyButtonColor: '#0070f3',
            preConfirm: () => {
                const content = document.getElementById('invoice-print-area')?.innerHTML;
                const printWindow = window.open('', '_blank');
                if (printWindow) {
                    printWindow.document.write(`
                        <html>
                            <head>
                                <title>Invoice ${invoiceNo}</title>
                                <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
                                <style>
                                    @page { size: A4; margin: 0; }
                                    body { 
                                        margin: 0; 
                                        padding: 0; 
                                        background: white; 
                                        -webkit-print-color-adjust: exact; 
                                        font-family: 'Inter', sans-serif;
                                    }
                                    #print-wrapper { 
                                        width: 210mm; /* A4 Width */
                                        margin: 0 auto; 
                                        padding: 15mm; 
                                        box-sizing: border-box;
                                        position: relative;
                                        min-height: 297mm;
                                    }
                                    @media print {
                                        body { background: none; }
                                        #print-wrapper { width: 100%; padding: 10mm; margin: 0; border: none; }
                                    }
                                </style>
                            </head>
                            <body>
                                <div id="print-wrapper">
                                    ${content}
                                </div>
                                <script>
                                    // Give font/render a moment
                                    setTimeout(() => {
                                        window.print();
                                        window.close();
                                    }, 500);
                                </script>
                            </body>
                        </html>
                    `);
                    printWindow.document.close();
                }
                return false;
            },
            preDeny: () => {
                const content = document.getElementById('invoice-print-area');
                if (!content) return false;

                // Load html2pdf dynamically
                const script = document.createElement('script');
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
                document.head.appendChild(script);

                script.onload = () => {
                    const opt = {
                        margin: 10,
                        filename: `Invoice-Disbursements-${invoiceNo.replace(/\//g, '-')}.pdf`,
                        image: { type: 'jpeg', quality: 0.98 },
                        html2canvas: { scale: 2, useCORS: true },
                        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
                    };
                    //@ts-ignore
                    window.html2pdf().from(content).set(opt).save();
                };
                return false;
            }
        });
    };

    if (loading) return <div className={styles.loading}>Memuat Data Pencairan...</div>;

    return (
        <div className={styles.dashboardContainer}>
            {/* Sidebar */}
            <aside className={styles.sidebar}>
                <div className={styles.sidebarTitle}>
                    <HandHeart size={28} color="#00BA88" />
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
                                <a href="/admin/disbursements" className={`${styles.navItem} ${styles.navItemActive}`}>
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
                        <h1 className={styles.headerTitle}>Pencairan Dana</h1>
                        <p style={{ color: '#666', fontSize: '0.9rem', marginTop: '0.25rem' }}>Kelola permintaan penarikan dana kampanye</p>
                    </div>
                </header>

                <div className={styles.tableContainer}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>KAMPANYE</th>
                                <th>PENGGALANG</th>
                                <th>JUMLAH</th>
                                <th>REKENING</th>
                                <th style={{ textAlign: 'center' }}>STATUS</th>
                                <th style={{ textAlign: 'right' }}>AKSI</th>
                            </tr>
                        </thead>
                        <tbody>
                            {requests.map((req) => (
                                <tr key={req.id}>
                                    <td>{req.campaign.title}</td>
                                    <td>
                                        <div style={{ fontWeight: 600 }}>{req.campaign.author.name}</div>
                                        <div style={{ fontSize: '0.8rem', color: '#888' }}>{req.campaign.author.email}</div>
                                    </td>
                                    <td style={{ fontWeight: 700, color: '#00BA88' }}>{formatToIDR(req.amount)}</td>
                                    <td>
                                        {req.method === 'WALLET' ? (
                                            <div style={{ color: '#00BA88', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <Wallet size={14} /> Saldo Kebaikan
                                            </div>
                                        ) : (
                                            <>
                                                <div style={{ fontWeight: 600 }}>{req.bankAccountNumber}</div>
                                                <div style={{ fontSize: '0.8rem', color: '#888' }}>{req.bankName} a.n {req.bankAccountName}</div>
                                            </>
                                        )}
                                    </td>
                                    <td style={{ textAlign: 'center' }}>
                                        <span className={styles.badge} style={{
                                            background:
                                                req.status === 'PENDING' ? '#fff7e6' :
                                                    req.status === 'APPROVED' ? '#e6f7ff' :
                                                        req.status === 'COMPLETED' ? '#f6ffed' : '#fff1f0',
                                            color:
                                                req.status === 'PENDING' ? '#fa8c16' :
                                                    req.status === 'APPROVED' ? '#1890ff' :
                                                        req.status === 'COMPLETED' ? '#52c41a' : '#ff4d4f',
                                            border: '1px solid currentColor'
                                        }}>
                                            {req.status}
                                        </span>
                                    </td>
                                    <td style={{ textAlign: 'right' }}>
                                        <div className={styles.actions} style={{ justifyContent: 'flex-end', gap: '8px' }}>
                                            <button onClick={() => handleViewInvoice(req)} className={styles.editBtn} style={{ background: '#f1f5f9', color: '#475569' }} title="Lihat Invoice">
                                                <FileText size={16} /> Invoice
                                            </button>
                                            {req.status === 'PENDING' && (
                                                <>
                                                    <button onClick={() => handleUpdateStatus(req.id, 'APPROVED')} className={styles.editBtn} style={{ background: '#f6ffed', color: '#52c41a' }}>
                                                        <Check size={16} /> Setujui
                                                    </button>
                                                    <button onClick={() => handleUpdateStatus(req.id, 'REJECTED')} className={styles.editBtn} style={{ background: '#fff1f0', color: '#ff4d4f' }}>
                                                        <X size={16} /> Tolak
                                                    </button>
                                                </>
                                            )}
                                            {req.status === 'APPROVED' && (
                                                <button onClick={() => handleUpdateStatus(req.id, 'COMPLETED')} className={styles.editBtn} style={{ background: '#00BA88', color: 'white' }}>
                                                    Selesaikan Transfer
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {requests.length === 0 && (
                                <tr>
                                    <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: '#999' }}>Belum ada permintaan pencairan.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Simulation Legend */}
                <div style={{ marginTop: '2.5rem', padding: '1.5rem', background: 'white', borderRadius: '1rem', border: '1px solid #eee' }}>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1rem' }}>
                        <Wallet size={24} color="#00BA88" />
                        <h3 style={{ fontWeight: 700 }}>Alur Dana (Simulasi)</h3>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem' }}>
                        <div style={{ padding: '1rem', borderRadius: '0.75rem', background: '#f8fafc' }}>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, marginBottom: '0.25rem' }}>Langkah 1</div>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Donasi Masuk</div>
                            <p style={{ fontSize: '0.8rem', color: '#666', marginTop: '0.5rem' }}>Dana dari Midtrans & Saldo Kebaikan tercatat di sistem sebagai Saldo Kampanye.</p>
                        </div>
                        <div style={{ padding: '1rem', borderRadius: '0.75rem', background: '#f8fafc' }}>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, marginBottom: '0.25rem' }}>Langkah 2</div>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Permintaan Tarik</div>
                            <p style={{ fontSize: '0.8rem', color: '#666', marginTop: '0.5rem' }}>Penggalang dana mengajukan penarikan ke rekening bank mereka.</p>
                        </div>
                        <div style={{ padding: '1rem', borderRadius: '0.75rem', background: '#f8fafc' }}>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, marginBottom: '0.25rem' }}>Langkah 3</div>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Verifikasi & Cair</div>
                            <p style={{ fontSize: '0.8rem', color: '#666', marginTop: '0.5rem' }}>Admin memverifikasi dan mentransfer dana ke rekening yang dituju.</p>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
