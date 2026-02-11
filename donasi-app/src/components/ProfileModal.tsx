
import { useState, useEffect } from 'react';
import { X, User, Save, History, Calendar } from 'lucide-react';
import styles from './ProfileModal.module.css';
import Swal from 'sweetalert2';

interface Donation {
    id: string;
    amount: number;
    createdAt: string;
    prayer?: string;
    prayerStatus?: string;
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

export default function ProfileModal({ isOpen, onClose }: ProfileModalProps) {
    const [activeTab, setActiveTab] = useState<'profile' | 'history'>('profile');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [donations, setDonations] = useState<Donation[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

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
                setEmail(data.email);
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
            const res = await fetch('http://localhost:3001/user/profile', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ name })
            });

            if (res.ok) {
                await Swal.fire('Sukses', 'Profil berhasil diperbarui!', 'success');
                // Update local storage to reflect name change instantly
                const user = JSON.parse(localStorage.getItem('user') || '{}');
                user.name = name;
                localStorage.setItem('user', JSON.stringify(user));
                window.location.reload(); // Refresh to update Navbar
            } else {
                Swal.fire('Gagal', 'Gagal memperbarui profil.', 'error');
            }
        } catch (error) {
            console.error(error);
            Swal.fire('Oops...', 'Terjadi kesalahan.', 'error');
        } finally {
            setSaving(false);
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

    if (!isOpen) return null;

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
                <div className={styles.header}>
                    <h2 className={styles.title}><User /> Profil Saya</h2>
                    <button className={styles.closeBtn} onClick={onClose}><X size={20} /></button>
                </div>

                <div className={styles.tabs}>
                    <button
                        className={`${styles.tab} ${activeTab === 'profile' ? styles.activeTab : ''}`}
                        onClick={() => setActiveTab('profile')}
                    >
                        Edit Profil
                    </button>
                    <button
                        className={`${styles.tab} ${activeTab === 'history' ? styles.activeTab : ''}`}
                        onClick={() => setActiveTab('history')}
                    >
                        Riwayat Donasi
                    </button>
                </div>

                {activeTab === 'profile' ? (
                    <div>
                        <div className={styles.formGroup}>
                            <label className={styles.label}>Nama Lengkap</label>
                            <input
                                type="text"
                                className={styles.input}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
                        <div className={styles.formGroup}>
                            <label className={styles.label}>Email (Tidak dapat diubah)</label>
                            <input
                                type="email"
                                className={styles.input}
                                value={email}
                                disabled
                                style={{ background: '#f3f4f6', cursor: 'not-allowed' }}
                            />
                        </div>
                        <button className={styles.saveBtn} onClick={handleSave} disabled={saving}>
                            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </button>
                    </div>
                ) : (
                    <div className={styles.historyList}>
                        {donations.length === 0 ? (
                            <div className={styles.emptyState}>Belum ada riwayat donasi.</div>
                        ) : donations.map(d => (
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
                                    <div style={{ fontSize: 9, color: '#999', marginTop: 4 }}>
                                        {d.prayerStatus || 'SUCCESS'}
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
