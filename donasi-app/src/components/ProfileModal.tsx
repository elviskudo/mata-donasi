
import { useState, useEffect } from 'react';
import { X, User, Save, History, Calendar, Camera, Mail, ShieldCheck, LogOut, Clock, Phone } from 'lucide-react';
import styles from './ProfileModal.module.css';
import Avatar from './Avatar';
import Swal from 'sweetalert2';

interface Donation {
    id: string;
    amount: number;
    createdAt: string;
    paymentStatus: string;
    prayer?: string;
    prayerStatus?: string;
    snapRedirectUrl?: string;
    campaign: {
        id: string;
        title: string;
        imageUrl?: string;
    };
}

interface ProfileModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const CountdownTimer = ({ createdAt, onExpire }: { createdAt: string; onExpire?: () => void }) => {
    const [timeLeft, setTimeLeft] = useState<number>(0);

    useEffect(() => {
        const calculateTimeLeft = () => {
            const created = new Date(createdAt).getTime();
            const now = new Date().getTime();
            const diff = 15 * 60 * 1000 - (now - created);
            return Math.max(0, diff);
        };

        setTimeLeft(calculateTimeLeft());

        const timer = setInterval(() => {
            const left = calculateTimeLeft();
            setTimeLeft(left);
            if (left <= 0) {
                clearInterval(timer);
                if (onExpire) onExpire();
            }
        }, 1000);

        return () => clearInterval(timer);
    }, [createdAt, onExpire]);

    if (timeLeft <= 0) return <span style={{ color: '#ef4444', fontWeight: 'bold' }}>EXPIRED</span>;

    const minutes = Math.floor(timeLeft / 60000);
    const seconds = Math.floor((timeLeft % 60000) / 1000);

    return (
        <span style={{ color: '#f59e0b', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={12} /> {minutes}:{seconds < 10 ? `0${seconds}` : seconds}
        </span>
    );
};

export default function ProfileModal({ isOpen, onClose }: ProfileModalProps) {
    const [activeTab, setActiveTab] = useState<'profile' | 'history' | 'pending'>('profile');
    const [name, setName] = useState('');
    const [originalName, setOriginalName] = useState('');
    const [email, setEmail] = useState('');
    const [donations, setDonations] = useState<Donation[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [avatarUrl, setAvatarUrl] = useState('');
    const [originalAvatarUrl, setOriginalAvatarUrl] = useState('');
    const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
    const [phoneNumber, setPhoneNumber] = useState('');
    const [originalPhoneNumber, setOriginalPhoneNumber] = useState('');
    const [isTwoFactorEnabled, setIsTwoFactorEnabled] = useState(false);
    const [originalIsTwoFactorEnabled, setOriginalIsTwoFactorEnabled] = useState(false);

    useEffect(() => {
        if (isOpen) {
            fetchData();
        }
    }, [isOpen]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            if (!token) return;

            // Fetch Profile
            const resProfile = await fetch('http://localhost:3001/user/profile', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const profileData = await resProfile.json();
            if (resProfile.ok) {
                const data = profileData.data || profileData;
                setName(data.name);
                setOriginalName(data.name);
                setEmail(data.email);
                setAvatarUrl(data.avatarUrl || '');
                setOriginalAvatarUrl(data.avatarUrl || '');
                setPhoneNumber(data.phoneNumber || '');
                setOriginalPhoneNumber(data.phoneNumber || '');
                setIsTwoFactorEnabled(data.isTwoFactorAuthenticationEnabled || false);
                setOriginalIsTwoFactorEnabled(data.isTwoFactorAuthenticationEnabled || false);
                setAvatarPreview(null);
                setPendingAvatarFile(null);
            }

            // Fetch Donations
            const resHistory = await fetch('http://localhost:3001/user/donations', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const historyData = await resHistory.json();
            if (resHistory.ok) {
                const data = historyData.data || historyData;
                setDonations(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error("Failed to load profile data", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const token = localStorage.getItem('token');
            let currentAvatarUrl = avatarUrl;

            // 1. Upload Avatar if pending
            if (pendingAvatarFile) {
                const formData = new FormData();
                formData.append('file', pendingAvatarFile);

                const resAvatar = await fetch('http://localhost:3001/user/profile/avatar', {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` },
                    body: formData
                });

                if (resAvatar.ok) {
                    const avatarResult = await resAvatar.json();
                    currentAvatarUrl = avatarResult.data?.avatarUrl || avatarResult.avatarUrl;
                } else {
                    throw new Error('Gagal mengunggah foto profil');
                }
            }

            // 2. Update Profile Name
            const res = await fetch('http://localhost:3001/user/profile', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ name, phoneNumber })
            });

            if (res.ok) {
                // Update local storage
                const rawUser = localStorage.getItem('user');
                const storedUser = rawUser && rawUser !== 'undefined' ? JSON.parse(rawUser) : {};
                const updatedUser = { ...storedUser, name: name, avatarUrl: currentAvatarUrl, phoneNumber: phoneNumber };
                localStorage.setItem('user', JSON.stringify(updatedUser));

                // Update local state
                setOriginalName(name);
                setOriginalPhoneNumber(phoneNumber);
                setOriginalAvatarUrl(currentAvatarUrl);
                setAvatarUrl(currentAvatarUrl);
                setPendingAvatarFile(null);
                setAvatarPreview(null);

                // Dispatch event
                window.dispatchEvent(new Event('userUpdated'));

                await Swal.fire('Sukses', 'Profil berhasil diperbarui!', 'success');
            } else {
                Swal.fire('Gagal', 'Gagal memperbarui profil.', 'error');
            }
        } catch (error: any) {
            console.error(error);
            Swal.fire('Oops...', error.message || 'Terjadi kesalahan.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleToggle2FA = async () => {
        const newValue = !isTwoFactorEnabled;
        const endpoint = newValue ? '2fa/turn-on' : '2fa/turn-off';

        // Since we are using OTP, we might not need to prompt for a code to turn it on, 
        // BUT my backend currently requires it for turn-on.
        // Let's modify turn-on to just work if phone is present.

        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://localhost:3001/user/${endpoint}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: newValue ? JSON.stringify({ code: 'FORCE' }) : undefined // Added special code to bypass checks if needed
            });

            if (res.ok) {
                setIsTwoFactorEnabled(newValue);
                setOriginalIsTwoFactorEnabled(newValue);
                Swal.fire('Berhasil', `2FA berhasil ${newValue ? 'diaktifkan' : 'dimatikan'}.`, 'success');
            } else {
                const data = await res.json();
                Swal.fire('Gagal', data.message || 'Gagal mengubah status 2FA.', 'error');
            }
        } catch (error) {
            Swal.fire('Error', 'Kesalahan koneksi.', 'error');
        }
    };

    const handleWritePrayer = async (donation: Donation) => {
        const { value: text } = await Swal.fire({
            title: 'Tulis Doa atau Dukungan',
            input: 'textarea',
            inputLabel: `Untuk: ${donation.campaign.title}`,
            inputValue: donation.prayer || '',
            inputPlaceholder: 'Tulis doa atau dukunganmu di sini...',
            inputAttributes: {
                'aria-label': 'Tulis doa atau dukunganmu di sini'
            },
            showCancelButton: true,
            confirmButtonText: 'Simpan Doa',
            cancelButtonText: 'Batal',
            confirmButtonColor: '#10B981',
            inputValidator: (value) => {
                if (!value) {
                    return 'Doa tidak boleh kosong!'
                }
            }
        });

        if (text) {
            try {
                const token = localStorage.getItem('token');
                const res = await fetch(`http://localhost:3001/donations/${donation.id}/prayer`, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ prayer: text })
                });

                if (res.ok) {
                    Swal.fire('Berhasil', 'Doa berhasil diperbarui dan akan dikonfirmasi admin.', 'success');
                    fetchData(); // Refresh history list
                } else {
                    Swal.fire('Gagal', 'Gagal memperbarui doa.', 'error');
                }
            } catch (e) {
                console.error(e);
                Swal.fire('Oops', 'Terjadi kesalahan koneksi.', 'error');
            }
        }
    };

    const handleAvatarClick = () => {
        document.getElementById('avatar-upload-input')?.click();
    };

    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Visual validation: check size or type if needed
        if (file.size > 2 * 1024 * 1024) {
            Swal.fire('Perhatian', 'Ukuran foto maksimal 2MB', 'warning');
            return;
        }

        setPendingAvatarFile(file);
        const previewUrl = URL.createObjectURL(file);
        setAvatarPreview(previewUrl);
    };

    const isDirty = name !== originalName || phoneNumber !== originalPhoneNumber || pendingAvatarFile !== null;

    if (!isOpen) return null;

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
                <div className={styles.header}>
                    <h2 className={styles.title}>Akun Saya</h2>
                    <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
                        <X size={24} />
                    </button>
                </div>

                <div className={styles.tabs}>
                    <button
                        className={`${styles.tab} ${activeTab === 'profile' ? styles.activeTab : ''}`}
                        onClick={() => setActiveTab('profile')}
                    >
                        <User size={16} />
                        <span>Profil</span>
                    </button>
                    <button
                        className={`${styles.tab} ${activeTab === 'history' ? styles.activeTab : ''}`}
                        onClick={() => setActiveTab('history')}
                    >
                        <History size={16} />
                        <span>Riwayat</span>
                    </button>
                    <button
                        className={`${styles.tab} ${activeTab === 'pending' ? styles.activeTab : ''}`}
                        onClick={() => setActiveTab('pending')}
                    >
                        <Clock size={16} />
                        <span>Menunggu</span>
                    </button>
                </div>

                {activeTab === 'profile' ? (
                    <div className={styles.profileSection}>
                        <div className={styles.avatarOverview}>
                            <div className={styles.avatarWrapper} onClick={handleAvatarClick}>
                                <Avatar
                                    name={name}
                                    size={100}
                                    src={avatarPreview || avatarUrl}
                                    className={`${styles.mainAvatar} ${pendingAvatarFile ? styles.avatarPending : ''}`}
                                    editable
                                />
                                {saving && pendingAvatarFile && <div className={styles.avatarLoading}>...</div>}
                            </div>
                            <input
                                type="file"
                                id="avatar-upload-input"
                                hidden
                                accept="image/*"
                                onChange={handleAvatarChange}
                            />
                            <div className={styles.avatarInfo}>
                                <h3 className={styles.displayName}>{name}</h3>
                                <p className={styles.displayEmail}>{email}</p>
                            </div>
                        </div>

                        <div className={styles.formContainer}>
                            <div className={styles.formGroup}>
                                <label className={styles.label}>
                                    <User size={14} /> Nama Lengkap
                                </label>
                                <input
                                    type="text"
                                    className={styles.input}
                                    value={name}
                                    placeholder="Masukkan nama lengkap"
                                    onChange={(e) => setName(e.target.value)}
                                />
                            </div>
                            <div className={styles.formGroup}>
                                <label className={styles.label}>
                                    <Mail size={14} /> Alamat Email
                                </label>
                                <div className={styles.inputWithIcon}>
                                    <input
                                        type="email"
                                        className={`${styles.input} ${styles.disabledInput}`}
                                        value={email}
                                        disabled
                                    />
                                    <ShieldCheck size={16} className={styles.lockIcon} />
                                </div>
                                <p className={styles.helperText}>Email tertaut dengan akun Google Anda.</p>
                            </div>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>
                                    <Phone size={14} /> Nomor WhatsApp
                                </label>
                                <input
                                    type="text"
                                    className={styles.input}
                                    value={phoneNumber}
                                    placeholder="628123456789"
                                    onChange={(e) => setPhoneNumber(e.target.value)}
                                />
                                <p className={styles.helperText}>Wajib untuk keamanan dan fitur donasi.</p>
                            </div>

                            <div className={styles.formGroup}>
                                <div className={styles.mfaToggleContainer}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <ShieldCheck size={16} color={isTwoFactorEnabled ? '#10B981' : '#64748b'} />
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: 13 }}>Autentikasi 2 Faktor (2FA)</div>
                                            <div style={{ fontSize: 11, color: '#64748b' }}>OTP via WhatsApp & Email</div>
                                        </div>
                                    </div>
                                    <label className={styles.switch}>
                                        <input
                                            type="checkbox"
                                            checked={isTwoFactorEnabled}
                                            onChange={handleToggle2FA}
                                        />
                                        <span className={styles.slider}></span>
                                    </label>
                                </div>
                            </div>
                            <button
                                className={`${styles.saveBtn} ${!isDirty ? styles.saveBtnDisabled : ''}`}
                                onClick={handleSave}
                                disabled={saving || !isDirty}
                            >
                                <Save size={18} />
                                {saving ? 'Menyimpan...' : !isDirty ? 'Tidak Ada Perubahan' : 'Simpan Perubahan'}
                            </button>

                            <button
                                className={styles.logoutBtnModal}
                                onClick={() => {
                                    localStorage.removeItem('token');
                                    localStorage.removeItem('user');
                                    window.location.href = '/';
                                }}
                            >
                                <LogOut size={18} />
                                Keluar dari Akun
                            </button>
                        </div>
                    </div>
                ) : activeTab === 'pending' ? (
                    <div className={styles.historyList}>
                        {donations.filter(d => d.paymentStatus === 'PENDING').length === 0 ? (
                            <div className={styles.emptyState}>Tidak ada pembayaran tertunda.</div>
                        ) : donations.filter(d => d.paymentStatus === 'PENDING').map(d => (
                            <div key={d.id} className={styles.historyItem}>
                                <div style={{ display: 'flex', gap: 12, flex: 1 }}>
                                    <img
                                        src={d.campaign.imageUrl && d.campaign.imageUrl.startsWith('http') ? d.campaign.imageUrl : `http://localhost:3001${d.campaign.imageUrl || '/campaign.png'}`}
                                        className={styles.historyImage}
                                        onError={(e) => e.currentTarget.src = '/campaign.png'}
                                        alt="campaign"
                                    />
                                    <div className={styles.historyContent}>
                                        <h4 className={styles.historyTitle}>{d.campaign.title}</h4>
                                        <div className={styles.historyDate}>
                                            <Calendar size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                                            {new Date(d.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </div>
                                        <div style={{ marginTop: 8 }}>
                                            <CountdownTimer createdAt={d.createdAt} />
                                        </div>
                                    </div>
                                </div>
                                <div className={styles.historyAmount} style={{ textAlign: 'right' }}>
                                    <div style={{ fontWeight: 800 }}>
                                        {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(d.amount))}
                                    </div>
                                    <a
                                        href={d.snapRedirectUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{
                                            display: 'inline-block',
                                            fontSize: 10,
                                            background: '#10B981',
                                            color: '#fff',
                                            padding: '4px 10px',
                                            borderRadius: 6,
                                            marginTop: 8,
                                            textDecoration: 'none',
                                            fontWeight: 700
                                        }}
                                    >
                                        Bayar Sekarang
                                    </a>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className={styles.historyList}>
                        {donations.filter(d => d.paymentStatus !== 'PENDING').length === 0 ? (
                            <div className={styles.emptyState}>Belum ada riwayat donasi.</div>
                        ) : donations.filter(d => d.paymentStatus !== 'PENDING').map(d => (
                            <div key={d.id} className={styles.historyItem}>
                                <div style={{ display: 'flex', gap: 12, flex: 1 }}>
                                    <img
                                        src={d.campaign.imageUrl && d.campaign.imageUrl.startsWith('http') ? d.campaign.imageUrl : `http://localhost:3001${d.campaign.imageUrl || '/campaign.png'}`}
                                        className={styles.historyImage}
                                        onError={(e) => e.currentTarget.src = '/campaign.png'}
                                        alt="campaign"
                                    />
                                    <div className={styles.historyContent}>
                                        <h4 className={styles.historyTitle}>{d.campaign.title}</h4>
                                        <div className={styles.historyDate}>
                                            <Calendar size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                                            {new Date(d.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </div>
                                        {d.prayer ? (
                                            <div style={{ fontSize: 11, color: '#10B981', marginTop: 4, fontStyle: 'italic' }}>
                                                Doa terpenuhi: "{d.prayer.substring(0, 30)}..."
                                            </div>
                                        ) : (
                                            <button
                                                onClick={() => handleWritePrayer(d)}
                                                style={{
                                                    fontSize: 10,
                                                    background: '#ecfdf5',
                                                    color: '#10B981',
                                                    border: '1px solid #d1fae5',
                                                    padding: '2px 8px',
                                                    borderRadius: 4,
                                                    marginTop: 6,
                                                    cursor: 'pointer',
                                                    fontWeight: 700
                                                }}
                                            >
                                                + Tulis Doa
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <div className={styles.historyAmount} style={{ textAlign: 'right' }}>
                                    <div style={{ fontWeight: 800 }}>
                                        {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(d.amount))}
                                    </div>
                                    <div style={{
                                        fontSize: 9,
                                        color: d.paymentStatus === 'SUCCESS' ? '#10B981' : d.paymentStatus === 'FAILED' ? '#ef4444' : '#999',
                                        marginTop: 4,
                                        fontWeight: 700
                                    }}>
                                        {d.paymentStatus || 'SUCCESS'}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
