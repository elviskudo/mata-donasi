'use client';

import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
    LayoutDashboard,
    ChevronDown,
    HandHeart,
    Settings,
    LogOut,
    Users,
    Upload,
    ArrowLeft,
    Image as ImageIcon,
    Video,
    ArrowRight,
    Search,
    MapPin,
    Heart,
    Info,
    Check,
    Banknote,
    CreditCard,
    Clock
} from 'lucide-react';
import styles from './create-campaign.module.css';
import { Alert, Toast } from '@/utils/swal';

// Utility to format number to IDR string
const formatToIDR = (value: string | number) => {
    if (value === undefined || value === null || value === '') return 'RP 0';
    const numeric = typeof value === 'string' ? value.replace(/[^0-9]/g, '') : value.toString();
    if (!numeric) return 'RP 0';
    return 'RP ' + Number(numeric).toLocaleString('id-ID');
};

const parseFormattedNumeric = (value: string) => {
    return value.replace(/[^0-9]/g, '');
};

export default function AdminCreateCampaignPage() {
    const router = useRouter();
    const [formData, setFormData] = useState({
        title: '',
        campaignType: 'GALANG_DANA',
        targetType: 'Organisasi',
        category: 'Medis',
        location: '',
        targetAmount: '',
        duration: '60',
        condition: '',
        whatsapp: '',
        liveMediaUrl: 'http://localhost:5555/live/stream.m3u8',
        isLiveRequest: true,
        tags: [] as string[]
    });
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [selectedLiveFile, setSelectedLiveFile] = useState<File | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [locationSuggestions, setLocationSuggestions] = useState<any[]>([]);
    const [isSearchingLocation, setIsSearchingLocation] = useState(false);
    const [user, setUser] = useState<any>(null);

    // Auth & Role check
    useEffect(() => {
        const storedAdmin = localStorage.getItem('admin_user');
        const token = localStorage.getItem('token');
        const isAdmin = localStorage.getItem('isAdminLoggedIn');

        if (!storedAdmin || !token || !isAdmin) {
            router.push('/admin/login');
            return;
        }

        const userData = JSON.parse(storedAdmin);
        // ONLY Admin and Owner can create campaigns
        if (userData.role !== 'ADMIN' && userData.role !== 'OWNER') {
            router.push('/admin/dashboard');
            return;
        }

        setUser(userData);
    }, [router]);

    const categories = ['Medis', 'Pendidikan', 'Sosial', 'Bencana Alam', 'Rumah Ibadah', 'Lainnya'];
    const availableTags = [
        { id: 'Mendesak', label: 'Mendesak', color: '#ef4444', bgColor: '#fee2e2' },
        { id: 'Pilihan-Editor', label: 'Pilihan Editor', color: '#6366f1', bgColor: '#e0e7ff' },
        { id: 'Zakat-Maal', label: 'Zakat Maal', color: '#10b981', bgColor: '#d1fae5' },
        { id: 'Zakat-Fitrah', label: 'Zakat Fitrah', color: '#b45309', bgColor: '#fffbeb' },
        { id: 'Penyaluran-Cepat', label: 'Penyaluran Cepat', color: '#f59e0b', bgColor: '#fef3c7' }
    ];

    useEffect(() => {
        const timer = setTimeout(async () => {
            if (formData.location.length > 2) {
                setIsSearchingLocation(true);
                try {
                    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${formData.location}&countrycodes=id&limit=5`);
                    const data = await res.json();
                    setLocationSuggestions(data);
                } catch (err) {
                    console.error("Location search failed", err);
                } finally {
                    setIsSearchingLocation(false);
                }
            } else {
                setLocationSuggestions([]);
            }
        }, 500);
        return () => clearTimeout(timer);
    }, [formData.location]);

    const toggleTag = (tagId: string) => {
        setFormData(prev => ({
            ...prev,
            tags: prev.tags.includes(tagId)
                ? prev.tags.filter(t => t !== tagId)
                : [...prev.tags, tagId]
        }));
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'main' | 'live') => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            if (file.size > 50 * 1024 * 1024) { // 50MB limit for video
                Toast.fire({ icon: 'warning', title: 'Perhatian', text: 'Ukuran file maksimal 50MB' });
                return;
            }
            if (type === 'main') setSelectedFile(file);
            else setSelectedLiveFile(file);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('isAdminLoggedIn');
        localStorage.removeItem('token');
        localStorage.removeItem('admin_user');
        router.push('/admin/login');
    };

    const handleSubmit = async () => {
        if (!selectedFile) {
            Toast.fire({ icon: 'warning', title: 'Gambar Utama Wajib Diisi' });
            return;
        }

        setIsSubmitting(true);
        try {
            const data = new FormData();
            data.append('title', formData.title);
            data.append('description', formData.condition);
            data.append('targetAmount', parseFormattedNumeric(formData.targetAmount));

            const deadline = new Date();
            deadline.setDate(deadline.getDate() + parseInt(formData.duration || '30'));
            data.append('deadline', deadline.toISOString());

            data.append('category', formData.campaignType);
            data.append('categoryDetail', formData.category);
            data.append('location', formData.location);
            data.append('tags', formData.tags.join(','));
            data.append('isLiveRequest', String(formData.isLiveRequest));

            if (selectedFile) data.append('file', selectedFile);
            if (selectedLiveFile) {
                data.append('liveFile', selectedLiveFile);
            } else if (formData.liveMediaUrl) {
                data.append('liveMediaUrl', formData.liveMediaUrl);
            }

            const token = localStorage.getItem('token');
            if (!token) {
                Toast.fire({ icon: 'error', title: 'Auth Error', text: 'Silahkan login kembali' });
                return;
            }

            const response = await fetch('http://localhost:3001/campaigns/admin/create', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: data,
            });

            if (response.ok) {
                await Alert.fire({
                    icon: 'success',
                    title: 'Kampanye Dibuat!',
                    text: formData.isLiveRequest
                        ? 'Kampanye aktif sebagai Live Report selama 7 hari otomatis.'
                        : 'Kampanye berhasil diterbitkan.',
                });
                router.push('/admin/campaigns');
            } else {
                const err = await response.json();
                Toast.fire({ icon: 'error', title: 'Gagal', text: err.message });
            }
        } catch (error) {
            console.error(error);
            Toast.fire({ icon: 'error', title: 'Error', text: 'Terjadi kesalahan sistem' });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className={styles.container}>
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
                {/* Header */}
                <div className={styles.header}>
                    <button onClick={() => router.back()} className={styles.backBtn}>
                        <ArrowLeft size={24} />
                    </button>
                    <div>
                        <h1 className={styles.title}>Buat Kampanye Baru</h1>
                        <p className={styles.subtitle}>Isi formulir untuk membuat kampanye dan mengaktifkan Live Report.</p>
                    </div>
                </div>

                <div className={styles.formCard}>
                    {/* Live Report Banner */}
                    <div className={styles.banner}>
                        <div className={styles.bannerIcon}>
                            <Video size={24} color="white" />
                        </div>
                        <div>
                            <h3 className={styles.bannerTitle}>Fitur Live Report (Opsional)</h3>
                            <p className={styles.bannerText}>
                                Gunakan fitur ini untuk bencana alam atau situasi darurat. Status <strong>LIVE REPORT</strong> akan aktif otomatis selama 7 hari pertama.
                            </p>
                        </div>
                    </div>

                    {/* Section 1: Detail Kampanye */}
                    <div className={styles.formSection}>
                        <h3 className={styles.sectionTitle}>Tipe & Detail Kampanye</h3>

                        <div className={styles.typeSelector}>
                            <button
                                className={`${styles.typeBtn} ${formData.campaignType === 'GALANG_DANA' ? styles.typeBtnActive : ''}`}
                                onClick={() => setFormData({ ...formData, campaignType: 'GALANG_DANA' })}
                            >
                                <Heart size={20} /> Donasi Umum
                            </button>
                            <button
                                className={`${styles.typeBtn} ${formData.campaignType === 'ZAKAT' ? styles.typeBtnZakatActive : ''}`}
                                onClick={() => setFormData({ ...formData, campaignType: 'ZAKAT' })}
                            >
                                <Info size={20} /> Program Zakat
                            </button>
                        </div>

                        <div className={styles.grid}>
                            <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                                <label className={styles.label}>Judul Kampanye</label>
                                <input
                                    type="text"
                                    className={styles.input}
                                    placeholder="Contoh: Bantuan Medis Darurat Cianjur"
                                    value={formData.title}
                                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                                />
                                {formData.tags.length > 0 && (
                                    <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }}>
                                        {formData.tags.map(t => {
                                            const tag = availableTags.find(at => at.id === t);
                                            return (
                                                <span key={t} style={{ fontSize: '11px', background: tag?.bgColor, color: tag?.color, padding: '4px 10px', borderRadius: '12px', fontWeight: 700 }}>
                                                    {tag?.label}
                                                </span>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                                <label className={styles.label}>Pilih Lencana Khusus (Tags)</label>
                                <div className={styles.badgeGrid}>
                                    {availableTags.map(tag => {
                                        const isZakatTag = tag.id.toLowerCase().includes('zakat');
                                        const isZakatCampaign = formData.campaignType === 'ZAKAT';

                                        // If ZAKAT campaign, disable non-zakat tags. If DONASI campaign, disable zakat tags.
                                        const isMismatched = (isZakatCampaign && !isZakatTag) || (!isZakatCampaign && isZakatTag);

                                        return (
                                            <div
                                                key={tag.id}
                                                className={`${styles.badgeItem} ${formData.tags.includes(tag.id) ? styles.badgeItemActive : ''}`}
                                                style={{
                                                    borderColor: formData.tags.includes(tag.id) ? tag.color : '#f1f5f9',
                                                    background: formData.tags.includes(tag.id) ? tag.bgColor : 'white',
                                                    color: formData.tags.includes(tag.id) ? tag.color : '#475569',
                                                    opacity: isMismatched ? 0.4 : 1,
                                                    pointerEvents: isMismatched ? 'none' : 'auto',
                                                    cursor: isMismatched ? 'not-allowed' : 'pointer'
                                                }}
                                                onClick={() => !isMismatched && toggleTag(tag.id)}
                                            >
                                                {tag.label}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>Kategori</label>
                                <div className={styles.categoryChips}>
                                    {categories.map(c => (
                                        <button
                                            key={c}
                                            className={`${styles.catChip} ${formData.category === c ? styles.catChipActive : ''}`}
                                            onClick={() => setFormData({ ...formData, category: c })}
                                        >
                                            {c}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>Lokasi</label>
                                <div className={styles.locationSearchWrapper}>
                                    <input
                                        type="text"
                                        className={styles.input}
                                        placeholder="Cari Kota/Kabupaten..."
                                        value={formData.location}
                                        onChange={e => setFormData({ ...formData, location: e.target.value })}
                                    />
                                    {isSearchingLocation && (
                                        <div style={{ position: 'absolute', right: '12px', top: '12px' }}>
                                            <div className={styles.spinnerSmall}></div>
                                        </div>
                                    )}
                                    {locationSuggestions.length > 0 && (
                                        <div className={styles.locationSuggestions}>
                                            {locationSuggestions.map((place, idx) => (
                                                <div
                                                    key={idx}
                                                    className={styles.suggestion}
                                                    onClick={() => {
                                                        setFormData({ ...formData, location: place.display_name });
                                                        setLocationSuggestions([]);
                                                    }}
                                                >
                                                    <span>{place.display_name}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>Target Donasi (Rp)</label>
                                <input
                                    type="text"
                                    className={styles.input}
                                    value={formatToIDR(formData.targetAmount)}
                                    onChange={e => setFormData({ ...formData, targetAmount: parseFormattedNumeric(e.target.value) })}
                                    style={{ color: '#00BA88', fontWeight: 'bold' }}
                                />
                            </div>
                            <div className={styles.formGroup}>
                                <label className={styles.label}>Durasi (Hari)</label>
                                <input
                                    type="number"
                                    className={styles.input}
                                    value={formData.duration}
                                    onChange={e => setFormData({ ...formData, duration: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                            <label className={styles.label}>Cerita & Deskripsi Lengkap</label>
                            <textarea
                                className={styles.textarea}
                                rows={5}
                                placeholder="Ceritakan latar belakang, tujuan, dan rincian kebutuhan donasi..."
                                value={formData.condition}
                                onChange={e => setFormData({ ...formData, condition: e.target.value })}
                            />
                        </div>
                        <div className={`${styles.formGroup} ${styles.fullWidth}`}>
                            <div className={styles.checkboxWrapper} style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#f8fafc', padding: '15px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                                <input
                                    type="checkbox"
                                    id="isLiveRequest"
                                    style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                                    checked={formData.isLiveRequest}
                                    onChange={e => setFormData({ ...formData, isLiveRequest: e.target.checked })}
                                />
                                <label htmlFor="isLiveRequest" style={{ fontSize: '14px', fontWeight: 700, color: '#1e293b', cursor: 'pointer' }}>
                                    Aktifkan sebagai Live Report (Bencana Alam / Darurat) 🔴
                                </label>
                            </div>
                        </div>
                    </div>

                    {/* Section 2: Upload Files */}
                    <div className={styles.formSection}>
                        <h3 className={styles.sectionTitle}>Media & Dokumentasi</h3>
                        <div className={styles.uploadGrid}>
                            {/* Cover Image */}
                            <div>
                                <label className={styles.label} style={{ marginBottom: '1rem', display: 'block' }}>Gambar Utama (Cover)</label>
                                <div
                                    className={`${styles.uploadBox} ${selectedFile ? styles.activeFile : ''}`}
                                    onClick={() => document.getElementById('mainFile')?.click()}
                                >
                                    {selectedFile ? (
                                        <>
                                            <div className={`${styles.uploadIcon} ${styles.activeFileIcon}`}>
                                                <ImageIcon size={24} />
                                            </div>
                                            <p className={styles.uploadText}>{selectedFile.name}</p>
                                            <p className={styles.uploadSubtext} style={{ color: '#00BA88' }}>Siap diupload</p>
                                        </>
                                    ) : (
                                        <>
                                            <div className={styles.uploadIcon}>
                                                <Upload size={24} />
                                            </div>
                                            <p className={styles.uploadText}>Klik untuk upload gambar</p>
                                            <p className={styles.uploadSubtext}>JPG, PNG (Max 5MB)</p>
                                        </>
                                    )}
                                    <input type="file" id="mainFile" className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, 'main')} hidden />
                                </div>
                            </div>

                            {/* Live Report Media */}
                            <div>
                                <label className={styles.label} style={{ marginBottom: '1rem', display: 'block' }}>Media Live Report</label>
                                <div
                                    className={`${styles.uploadBox} ${selectedLiveFile ? styles.activeFile : ''}`}
                                    onClick={() => document.getElementById('liveFile')?.click()}
                                >
                                    {selectedLiveFile ? (
                                        <>
                                            <div className={`${styles.uploadIcon} ${styles.activeFileIcon}`}>
                                                <Video size={24} />
                                            </div>
                                            <p className={styles.uploadText}>{selectedLiveFile.name}</p>
                                            <p className={styles.uploadSubtext} style={{ color: '#00BA88' }}>Video siap</p>
                                        </>
                                    ) : (
                                        <>
                                            <div className={styles.uploadIcon}>
                                                <Video size={24} />
                                            </div>
                                            <p className={styles.uploadText}>Upload Video/Gambar Live</p>
                                            <p className={styles.uploadSubtext}>MP4, JPG (Max 50MB)</p>
                                        </>
                                    )}
                                    <input type="file" id="liveFile" className="hidden" accept="image/*,video/*" onChange={(e) => handleFileChange(e, 'live')} hidden />
                                </div>

                                <div className={styles.urlInputGroup}>
                                    <span className={styles.urlInputIcon}>URL</span>
                                    <input
                                        type="text"
                                        className={styles.urlInput}
                                        placeholder="Stream URL (Localhost/RTSP)"
                                        value={formData.liveMediaUrl}
                                        onChange={e => setFormData({ ...formData, liveMediaUrl: e.target.value })}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Footer Action */}
                    <div className={styles.footer}>
                        <button
                            onClick={() => router.back()}
                            className={styles.btnCancel}
                        >
                            Batal
                        </button>
                        <button
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                            className={styles.btnSubmit}
                        >
                            {isSubmitting ? 'Publication...' : 'Terbitkan Kampanye'}
                            {!isSubmitting && <ArrowRight size={20} />}
                        </button>
                    </div>
                </div>
            </main>
        </div>
    );
}
