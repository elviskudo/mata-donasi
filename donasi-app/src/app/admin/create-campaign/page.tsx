'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
    LayoutDashboard,
    HandHeart,
    Settings,
    LogOut,
    Users,
    Upload,
    ArrowLeft,
    Image as ImageIcon,
    Video,
    ArrowRight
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
        targetType: 'Organisasi',
        category: 'Medis',
        location: 'Bekasi, Jawa Barat',
        targetAmount: '',
        duration: '60',
        condition: '',
        whatsapp: '',
        liveMediaUrl: 'http://localhost:5555/live/stream.m3u8'
    });
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [selectedLiveFile, setSelectedLiveFile] = useState<File | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const categories = ['Medis', 'Pendidikan', 'Sosial', 'Bencana Alam', 'Rumah Ibadah', 'Lainnya'];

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

            data.append('category', 'GALANG_DANA');
            data.append('categoryDetail', formData.category);
            data.append('authorId', 'admin-id');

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
                    title: 'Kampanye Live Dibuat!',
                    text: 'Kampanye otomatis aktif sebagai Live Report selama 2 minggu.',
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
                    <a href="/admin/dashboard" className={styles.navItem}>
                        <LayoutDashboard size={20} /> Dashboard
                    </a>
                    <a href="/admin/campaigns" className={styles.navItem}>
                        <HandHeart size={20} /> Kampanye
                    </a>
                    <a href="#" className={styles.navItem}>
                        <Users size={20} /> Donatur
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
                            <h3 className={styles.bannerTitle}>Fitur Live Report Otomatis</h3>
                            <p className={styles.bannerText}>
                                Setiap kampanye yang dibuat melalui halaman admin ini akan otomatis mendapatkan status <strong>LIVE REPORT</strong> selama 14 hari. Anda dapat menyematkan video streaming atau liputan langsung dari lokasi.
                            </p>
                        </div>
                    </div>

                    {/* Section 1: Detail Kampanye */}
                    <div className={styles.formSection}>
                        <h3 className={styles.sectionTitle}>Detail Kampanye</h3>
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
                            </div>
                            <div className={styles.formGroup}>
                                <label className={styles.label}>Kategori</label>
                                <select
                                    className={styles.select}
                                    value={formData.category}
                                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                                >
                                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                            <div className={styles.formGroup}>
                                <label className={styles.label}>Lokasi</label>
                                <input
                                    type="text"
                                    className={styles.input}
                                    value={formData.location}
                                    onChange={e => setFormData({ ...formData, location: e.target.value })}
                                />
                            </div>
                            <div className={styles.formGroup}>
                                <label className={styles.label}>Target Donasi (Rp)</label>
                                <input
                                    type="text"
                                    className={styles.input}
                                    value={formatToIDR(formData.targetAmount)}
                                    onChange={e => setFormData({ ...formData, targetAmount: e.target.value })}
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
