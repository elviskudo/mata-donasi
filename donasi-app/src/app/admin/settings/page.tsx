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
    Save,
    Image,
    CreditCard,
    Bell,
    Building2,
    Palette,
    Banknote,
    Clock
} from 'lucide-react';
import styles from './settings.module.css';
import { Toast } from '@/utils/swal';

export default function AdminSettings() {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState(() => {
        if (typeof window !== 'undefined') {
            const userStr = localStorage.getItem('admin_user');
            if (userStr) {
                const userData = JSON.parse(userStr);
                return userData.role === 'OWNER' ? 'umum' : 'keamanan';
            }
        }
        return 'keamanan';
    });
    const [loading, setLoading] = useState(false);
    const [user, setUser] = useState<any>(null);

    // Change Password State
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    // 2FA State
    const [tfaLoading, setTfaLoading] = useState(false);
    const [qrCode, setQrCode] = useState('');
    const [tfaCode, setTfaCode] = useState('');

    // Mock Settings State
    const [settings, setSettings] = useState({
        siteName: 'MataDonasi',
        description: 'Platform donasi terpercaya untuk membantu sesama.',
        email: 'admin@matadonasi.com',
        phone: '+62 812 3456 7890',
        address: 'Jl. Kebaikan No. 1, Jakarta Selatan',
        logoUrl: '/logo.png',

        midtransServerKey: 'SB-Mid-server-xxxxxxxxxxxx',
        midtransClientKey: 'SB-Mid-client-xxxxxxxxxxxx',
        paymentMode: 'sandbox',

        emailNotif: true,
        waNotif: false,

        primaryColor: '#00BA88',
        secondaryColor: '#1a1a1a',
        platformFeePercentage: 5
    });

    useEffect(() => {
        // Check Auth
        const userStr = localStorage.getItem('admin_user');
        if (!userStr) {
            router.push('/admin/login');
            return;
        }
        const userData = JSON.parse(userStr);
        setUser(userData);

        // If not OWNER, only allow 'keamanan' tab
        if (userData.role !== 'OWNER' && activeTab !== 'keamanan') {
            setActiveTab('keamanan');
        }

        // Load settings from API
        const fetchSettings = async () => {
            try {
                const token = localStorage.getItem('token');
                const res = await fetch('http://localhost:3001/settings', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    setSettings(data.data || data);
                }
            } catch (error) {
                console.error("Failed to load settings:", error);
            }
        };

        fetchSettings();
    }, [router]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        // Handle checkbox
        if (type === 'checkbox') {
            const checked = (e.target as HTMLInputElement).checked;
            setSettings(prev => ({ ...prev, [name]: checked }));
        } else {
            setSettings(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleSave = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const payload = { ...settings };
            delete (payload as any).id;
            delete (payload as any).updatedAt;
            delete (payload as any).success;
            delete (payload as any).code;
            delete (payload as any).message;
            delete (payload as any).data;
            delete (payload as any).meta;
            delete (payload as any).errors;
            delete (payload as any).timestamp;
            delete (payload as any).request_id;

            const res = await fetch('http://localhost:3001/settings', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                Toast.fire({
                    icon: 'success',
                    title: 'Pengaturan berhasil disimpan'
                });
            } else {
                Toast.fire({
                    icon: 'error',
                    title: 'Gagal menyimpan pengaturan'
                });
            }
        } catch (error) {
            console.error(error);
            Toast.fire({
                icon: 'error',
                title: 'Terjadi kesalahan jaringan'
            });
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateName = async () => {
        try {
            const res = await fetch('http://localhost:3001/user/profile', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ name: user.name })
            });
            if (res.ok) {
                localStorage.setItem('admin_user', JSON.stringify(user));
                Toast.fire({ icon: 'success', title: 'Nama berhasil diubah' });
            }
        } catch (error) {
            Toast.fire({ icon: 'error', title: 'Gagal mengubah nama' });
        }
    };

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            Toast.fire({ icon: 'error', title: 'Konfirmasi password tidak cocok' });
            return;
        }

        try {
            const res = await fetch('http://localhost:3001/user/security/change-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ oldPassword, newPassword })
            });

            if (res.ok) {
                Toast.fire({ icon: 'success', title: 'Password berhasil diubah' });
                setOldPassword('');
                setNewPassword('');
                setConfirmPassword('');
            } else {
                const data = await res.json();
                Toast.fire({ icon: 'error', title: 'Gagal', text: data.message });
            }
        } catch (error) {
            Toast.fire({ icon: 'error', title: 'Error', text: 'Gagal mengubah password' });
        }
    };

    const handleGenerate2FA = async () => {
        setTfaLoading(true);
        try {
            const res = await fetch('http://localhost:3001/user/2fa/generate', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            if (res.ok) {
                const response = await res.json();
                setQrCode(response.data.qrCode);
            }
        } catch (error) {
            Toast.fire({ icon: 'error', title: 'Gagal generate 2FA' });
        } finally {
            setTfaLoading(false);
        }
    };

    const handleTurnOn2FA = async () => {
        try {
            const res = await fetch('http://localhost:3001/user/2fa/turn-on', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ code: tfaCode })
            });
            if (res.ok) {
                setUser({ ...user, isTwoFactorAuthenticationEnabled: true });
                localStorage.setItem('admin_user', JSON.stringify({ ...user, isTwoFactorAuthenticationEnabled: true }));
                setQrCode('');
                setTfaCode('');
                Toast.fire({ icon: 'success', title: '2FA Aktif!' });
            } else {
                Toast.fire({ icon: 'error', title: 'Kode salah' });
            }
        } catch (error) {
            Toast.fire({ icon: 'error', title: 'Gagal mengaktifkan 2FA' });
        }
    };

    const handleTurnOff2FA = async () => {
        try {
            const res = await fetch('http://localhost:3001/user/2fa/turn-off', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            if (res.ok) {
                setUser({ ...user, isTwoFactorAuthenticationEnabled: false });
                localStorage.setItem('admin_user', JSON.stringify({ ...user, isTwoFactorAuthenticationEnabled: false }));
                Toast.fire({ icon: 'success', title: '2FA Dinonaktifkan' });
            }
        } catch (error) {
            Toast.fire({ icon: 'error', title: 'Gagal menonaktifkan 2FA' });
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('isAdminLoggedIn');
        localStorage.removeItem('token');
        localStorage.removeItem('admin_user');
        router.push('/admin/login');
    };

    // Render Tab Content
    const renderContent = () => {
        // Security check for non-owners
        if (user?.role !== 'OWNER' && activeTab !== 'keamanan') {
            return null;
        }

        switch (activeTab) {
            case 'umum':
                return (
                    <div className={styles.tabContent}>
                        <h3 className={styles.sectionTitle}><Building2 size={20} style={{ marginRight: 8, verticalAlign: 'text-bottom' }} /> Identitas Yayasan/Platform</h3>

                        <div className={styles.formGroup}>
                            <label className={styles.label}>Nama Platform</label>
                            <input
                                type="text"
                                name="siteName"
                                value={settings.siteName}
                                onChange={handleChange}
                                className={styles.input}
                            />
                        </div>

                        <div className={styles.formGroup}>
                            <label className={styles.label}>Deskripsi Singkat</label>
                            <textarea
                                name="description"
                                value={settings.description}
                                onChange={handleChange}
                                className={styles.textarea}
                            />
                        </div>

                        <div className={styles.formGroup}>
                            <label className={styles.label}>Alamat Lengkap</label>
                            <textarea
                                name="address"
                                value={settings.address}
                                onChange={handleChange}
                                className={styles.textarea}
                                style={{ minHeight: 80 }}
                            />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                            <div className={styles.formGroup}>
                                <label className={styles.label}>Email Kontak</label>
                                <input
                                    type="email"
                                    name="email"
                                    value={settings.email}
                                    onChange={handleChange}
                                    className={styles.input}
                                />
                            </div>
                            <div className={styles.formGroup}>
                                <label className={styles.label}>Nomor Telepon / WA</label>
                                <input
                                    type="text"
                                    name="phone"
                                    value={settings.phone}
                                    onChange={handleChange}
                                    className={styles.input}
                                />
                            </div>
                        </div>
                    </div>
                );
            case 'pembayaran':
                return (
                    <div className={styles.tabContent}>
                        <h3 className={styles.sectionTitle}><CreditCard size={20} style={{ marginRight: 8, verticalAlign: 'text-bottom' }} /> Konfigurasi Payment Gateway (Midtrans)</h3>

                        <div className={styles.formGroup}>
                            <label className={styles.label}>Mode Lingkungan</label>
                            <select
                                name="paymentMode"
                                value={settings.paymentMode}
                                onChange={handleChange}
                                className={styles.select}
                            >
                                <option value="sandbox">Sandbox (Testing)</option>
                                <option value="production">Production (Review)</option>
                            </select>
                            <p className={styles.helperText}>Gunakan Sandbox untuk pengujian transaksi tanpa uang asli.</p>
                        </div>

                        <div className={styles.formGroup}>
                            <label className={styles.label}>Server Key</label>
                            <input
                                type="password"
                                name="midtransServerKey"
                                value={settings.midtransServerKey}
                                onChange={handleChange}
                                className={styles.input}
                            />
                        </div>

                        <div className={styles.formGroup}>
                            <label className={styles.label}>Client Key</label>
                            <input
                                type="text"
                                name="midtransClientKey"
                                value={settings.midtransClientKey}
                                onChange={handleChange}
                                className={styles.input}
                            />
                        </div>

                        <div className={styles.formGroup}>
                            <label className={styles.label}>Biaya Platform (%)</label>
                            <input
                                type="number"
                                name="platformFeePercentage"
                                value={(settings as any).platformFeePercentage}
                                onChange={handleChange}
                                className={styles.input}
                                min="0"
                                max="100"
                                step="0.1"
                            />
                            <p className={styles.helperText}>Persentase biaya transaksi dan teknologi yang akan dipotong dari total donasi (misal: 5).</p>
                        </div>
                    </div>
                );
            case 'notifikasi':
                return (
                    <div className={styles.tabContent}>
                        <h3 className={styles.sectionTitle}><Bell size={20} style={{ marginRight: 8, verticalAlign: 'text-bottom' }} /> Pengaturan Notifikasi</h3>

                        <div className={styles.formGroup}>
                            <div className={styles.checkboxGroup}>
                                <input
                                    type="checkbox"
                                    id="emailNotif"
                                    name="emailNotif"
                                    checked={settings.emailNotif}
                                    onChange={handleChange}
                                    className={styles.checkbox}
                                />
                                <label htmlFor="emailNotif" style={{ cursor: 'pointer', fontWeight: 500 }}>Email Notifikasi</label>
                            </div>
                            <p className={styles.helperText} style={{ marginLeft: 30 }}>Kirim email ke admin setiap ada donasi baru yang masuk.</p>
                        </div>

                        <div className={styles.formGroup}>
                            <div className={styles.checkboxGroup}>
                                <input
                                    type="checkbox"
                                    id="waNotif"
                                    name="waNotif"
                                    checked={settings.waNotif}
                                    onChange={handleChange}
                                    className={styles.checkbox}
                                />
                                <label htmlFor="waNotif" style={{ cursor: 'pointer', fontWeight: 500 }}>WhatsApp Notifikasi</label>
                            </div>
                            <p className={styles.helperText} style={{ marginLeft: 30 }}>Kirim pesan WhatsApp ke donatur dan admin (memerlukan integrasi WA Gateway).</p>
                        </div>

                        {settings.waNotif && (
                            <div className={styles.formGroup} style={{ marginLeft: 30, marginTop: -10, borderLeft: '2px solid #e2e8f0', paddingLeft: 20 }}>
                                <label className={styles.label}>Fonnte API Key</label>
                                <input
                                    type="password"
                                    name="waGatewayKey"
                                    value={(settings as any).waGatewayKey || ''}
                                    onChange={handleChange}
                                    className={styles.input}
                                    placeholder="Masukkan API Key dari Fonnte"
                                />
                                <p className={styles.helperText}>Dapatkan API Key Anda di dashboard <a href="https://fonnte.com" target="_blank" rel="noreferrer" style={{ color: '#00BA88', textDecoration: 'underline' }}>Fonnte</a>.</p>
                            </div>
                        )}
                    </div>
                );
            case 'tampilan':
                return (
                    <div className={styles.tabContent}>
                        <h3 className={styles.sectionTitle}><Palette size={20} style={{ marginRight: 8, verticalAlign: 'text-bottom' }} /> Kustomisasi Tampilan</h3>

                        <div className={styles.formGroup}>
                            <label className={styles.label}>Logo Website</label>
                            <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
                                <div className={styles.logoPreview}>
                                    <Image size={32} color="#cbd5e1" />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <input
                                        type="text"
                                        name="logoUrl"
                                        value={settings.logoUrl}
                                        onChange={handleChange}
                                        className={styles.input}
                                        placeholder="https://..."
                                    />
                                    <p className={styles.helperText}>Masukkan URL logo (rekomendasi: PNG transparan, max 200px).</p>
                                </div>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                            <div className={styles.formGroup}>
                                <label className={styles.label}>Warna Utama (Primary)</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <input
                                        type="color"
                                        name="primaryColor"
                                        value={settings.primaryColor}
                                        onChange={handleChange}
                                        style={{ width: 50, height: 40, padding: 0, border: 'none', borderRadius: 4, cursor: 'pointer' }}
                                    />
                                    <input
                                        type="text"
                                        name="primaryColor"
                                        value={settings.primaryColor}
                                        onChange={handleChange}
                                        className={styles.input}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case 'keamanan':
                return (
                    <div className={styles.tabContent}>
                        <div style={{ marginBottom: 40 }}>
                            <h3 className={styles.sectionTitle}>Profil Admin</h3>
                            <div className={styles.formGroup}>
                                <label className={styles.label}>Nama Lengkap</label>
                                <div style={{ display: 'flex', gap: 10 }}>
                                    <input
                                        type="text"
                                        value={user?.name || ''}
                                        onChange={(e) => setUser({ ...user, name: e.target.value })}
                                        className={styles.input}
                                    />
                                    <button onClick={handleUpdateName} className={styles.btnPrimary} style={{ width: 'auto', padding: '0 20px' }}>Ubah</button>
                                </div>
                            </div>
                        </div>

                        <div style={{ marginBottom: 40 }}>
                            <h3 className={styles.sectionTitle}>Ubah Password</h3>
                            <form onSubmit={handleChangePassword}>
                                <div className={styles.formGroup}>
                                    <label className={styles.label}>Password Lama</label>
                                    <input
                                        type="password"
                                        className={styles.input}
                                        value={oldPassword}
                                        onChange={e => setOldPassword(e.target.value)}
                                        required
                                    />
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                                    <div className={styles.formGroup}>
                                        <label className={styles.label}>Password Baru</label>
                                        <input
                                            type="password"
                                            className={styles.input}
                                            value={newPassword}
                                            onChange={e => setNewPassword(e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className={styles.formGroup}>
                                        <label className={styles.label}>Konfirmasi Password Baru</label>
                                        <input
                                            type="password"
                                            className={styles.input}
                                            value={confirmPassword}
                                            onChange={e => setConfirmPassword(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>
                                <button type="submit" className={styles.btnPrimary} style={{ width: 'auto', padding: '0 20px' }}>Simpan Password Baru</button>
                            </form>
                        </div>

                        <div>
                            <h3 className={styles.sectionTitle}>Verifikasi 2 Langkah (2FA)</h3>
                            <div style={{ background: '#f8fafc', padding: 20, borderRadius: 12, border: '1px solid #e2e8f0' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <p style={{ fontWeight: 600, margin: 0, color: user?.isTwoFactorAuthenticationEnabled ? '#00BA88' : '#64748b' }}>
                                            Status: {user?.isTwoFactorAuthenticationEnabled ? 'AKTIF' : 'NON-AKTIF'}
                                        </p>
                                        <p style={{ fontSize: '0.85rem', color: '#666', margin: '4px 0 0 0' }}>Amankan akun Anda dengan kode unik dari aplikasi authenticator (Google/Microsoft Authenticator).</p>
                                    </div>
                                    {user?.isTwoFactorAuthenticationEnabled ? (
                                        <button onClick={handleTurnOff2FA} className={styles.btnPrimary} style={{ background: '#ef4444', width: 'auto', padding: '0 20px' }}>Nonaktifkan</button>
                                    ) : (
                                        !qrCode && <button onClick={handleGenerate2FA} className={styles.btnPrimary} style={{ width: 'auto', padding: '0 20px' }}>{tfaLoading ? 'Loading...' : 'Aktifkan 2FA'}</button>
                                    )}
                                </div>

                                {qrCode && (
                                    <div style={{ marginTop: 20, borderTop: '1px solid #e2e8f0', paddingTop: 20, textAlign: 'center' }}>
                                        <p style={{ fontWeight: 600, marginBottom: 15 }}>Scan QR Code ini:</p>
                                        <img src={qrCode} alt="2FA QR Code" style={{ border: '4px solid white', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                        <div className={styles.formGroup} style={{ maxWidth: 300, margin: '20px auto 10px auto' }}>
                                            <label className={styles.label}>Masukkan 6 Digit Kode</label>
                                            <input
                                                type="text"
                                                className={styles.input}
                                                style={{ textAlign: 'center', letterSpacing: 4, fontWeight: 700 }}
                                                placeholder="000000"
                                                maxLength={6}
                                                value={tfaCode}
                                                onChange={e => setTfaCode(e.target.value)}
                                            />
                                        </div>
                                        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                                            <button onClick={() => setQrCode('')} className={styles.tabBtn} style={{ padding: '8px 20px' }}>Batal</button>
                                            <button onClick={handleTurnOn2FA} className={styles.btnPrimary} style={{ width: 'auto', padding: '0 20px' }}>Verifikasi & Aktifkan</button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <div className={styles.dashboardContainer}>
            {/* Sidebar (Copied for consistency, should be a component ideally) */}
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
                            <a href="/admin/settings" className={`${styles.navItem} ${styles.navItemActive}`}>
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
                    <h1 className={styles.headerTitle}>Pengaturan {user?.role === 'OWNER' ? 'Sistem' : 'Profil & Keamanan'}</h1>
                </header>

                <div className={styles.settingsContainer}>
                    {/* Tabs */}
                    <div className={styles.tabs}>
                        {user?.role === 'OWNER' && (
                            <>
                                <button
                                    className={`${styles.tabBtn} ${activeTab === 'umum' ? styles.tabBtnActive : ''}`}
                                    onClick={() => setActiveTab('umum')}
                                >
                                    Umum
                                </button>
                                <button
                                    className={`${styles.tabBtn} ${activeTab === 'pembayaran' ? styles.tabBtnActive : ''}`}
                                    onClick={() => setActiveTab('pembayaran')}
                                >
                                    Pembayaran
                                </button>
                                <button
                                    className={`${styles.tabBtn} ${activeTab === 'notifikasi' ? styles.tabBtnActive : ''}`}
                                    onClick={() => setActiveTab('notifikasi')}
                                >
                                    Notifikasi
                                </button>
                                <button
                                    className={`${styles.tabBtn} ${activeTab === 'tampilan' ? styles.tabBtnActive : ''}`}
                                    onClick={() => setActiveTab('tampilan')}
                                >
                                    Tampilan
                                </button>
                            </>
                        )}
                        <button
                            className={`${styles.tabBtn} ${activeTab === 'keamanan' ? styles.tabBtnActive : ''}`}
                            onClick={() => setActiveTab('keamanan')}
                        >
                            Keamanan
                        </button>
                    </div>

                    {/* Content */}
                    {renderContent()}

                    {/* Actions */}
                    {user?.role === 'OWNER' && activeTab !== 'keamanan' && (
                        <div className={styles.saveActions} style={{ padding: '0 2rem 2rem 2rem', marginTop: 0 }}>
                            <button className={styles.btnPrimary} onClick={handleSave} disabled={loading}>
                                <Save size={18} /> {loading ? 'Menyimpan...' : 'Simpan Perubahan'}
                            </button>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
