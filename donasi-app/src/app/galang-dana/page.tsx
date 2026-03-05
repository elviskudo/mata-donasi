'use client';

import { useState, useEffect } from 'react';
import { ChevronLeft, Upload, Heart, Hospital, Book, Users, Home, Info, ChevronDown, ArrowRight, FileText } from 'lucide-react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import styles from './galangdana.module.css';
import { useRouter } from 'next/navigation';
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


export default function GalangDanaPage() {
    const router = useRouter();
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        title: '',
        campaignType: 'GALANG_DANA', // 'GALANG_DANA' | 'ZAKAT'
        targetType: 'Organisasi',
        category: 'Medis',
        location: '',
        targetAmount: '32.000.000',
        duration: '60',
        condition: '', // This will map to description
        whatsapp: '',
        tags: [] as string[]
    });
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [locationSuggestions, setLocationSuggestions] = useState<any[]>([]);
    const [isSearchingLocation, setIsSearchingLocation] = useState(false);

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

    const targetChips = [
        'Rp. 1.000.000', 'Rp. 2.000.000', 'Rp. 4.000.000', 'Rp. 8.000.000',
        'Rp. 16.000.000', 'Rp. 32.000.000', 'Rp. 640.000.000', 'Rp. 1.280.000.000',
        'Rp. 3.000.000.000'
    ];

    const categories = [
        { id: 'Medis', label: 'Bantuan Medis', icon: <Hospital size={32} /> },
        { id: 'Sosial', label: 'Bantuan Sosial', icon: <Users size={32} /> },
        { id: 'Pendidikan', label: 'Pendidikan', icon: <Book size={32} /> },
        { id: 'Bencana', label: 'Bencana Alam', icon: <Info size={32} /> },
        { id: 'Rumah Ibadah', label: 'Rumah Ibadah', icon: <Home size={32} /> },
        { id: 'Lainnya', label: 'Lainnya', icon: <Heart size={32} /> },
    ];

    const availableTags = [
        { id: 'Mendesak', label: 'Mendesak', color: '#ef4444', bgColor: '#fee2e2' },
        { id: 'Zakat-Fitrah', label: 'Zakat Fitrah', color: '#10b981', bgColor: '#ecfdf5' },
        { id: 'Pilihan-Editor', label: 'Pilihan Editor', color: '#6366f1', bgColor: '#e0e7ff' },
        { id: 'Penyaluran-Cepat', label: 'Penyaluran Cepat', color: '#f59e0b', bgColor: '#fffbeb' },
    ];

    const validateStep = (currentStep: number) => {
        if (currentStep === 1) {
            if (!formData.title.trim()) {
                Alert.fire('Perhatian', 'Judul kampanye harus diisi!', 'warning');
                return false;
            }
            if (!formData.location.trim()) {
                Alert.fire('Perhatian', 'Lokasi harus diisi!', 'warning');
                return false;
            }
            return true;
        }
        if (currentStep === 2) {
            const amount = parseInt(formData.targetAmount.replace(/[^0-9]/g, ''));
            if (!amount || amount <= 0) {
                Alert.fire('Perhatian', 'Target donasi tidak valid!', 'warning');
                return false;
            }
            if (!formData.duration.trim() || parseInt(formData.duration) <= 0) {
                Alert.fire('Perhatian', 'Durasi harus valid!', 'warning');
                return false;
            }
            if (!formData.condition.trim()) {
                Alert.fire('Perhatian', 'Cerita kondisi harus diisi!', 'warning');
                return false;
            }
            return true;
        }
        if (currentStep === 3) {
            if (!selectedFile) {
                Alert.fire('Perhatian', 'Anda wajib mengupload gambar utama!', 'warning');
                return false;
            }
            if (!formData.whatsapp.trim()) {
                Alert.fire('Perhatian', 'Nomor Whatsapp harus diisi!', 'warning');
                return false;
            }
            return true;
        }
        return true;
    };

    const nextStep = () => {
        if (validateStep(step)) {
            setStep(prev => Math.min(prev + 1, 3));
        }
    };

    const prevStep = () => setStep(prev => Math.max(prev - 1, 1));

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            if (file.size > 5 * 1024 * 1024) {
                Alert.fire('Perhatian', 'Ukuran file maksimal 5MB', 'warning');
                return;
            }
            setSelectedFile(file);
        }
    };

    const handleSubmit = async () => {
        if (!validateStep(3)) return;

        setIsSubmitting(true);
        try {
            const data = new FormData();
            data.append('title', formData.title || `Bantuan ${formData.category} di ${formData.location}`);
            data.append('description', formData.condition);
            // Remove non-numeric chars from targetAmount before sending
            const cleanAmount = formData.targetAmount.replace(/[^0-9]/g, '');
            data.append('targetAmount', cleanAmount);

            // Calculate deadline based on duration
            const deadline = new Date();
            deadline.setDate(deadline.getDate() + parseInt(formData.duration));
            data.append('deadline', deadline.toISOString());

            data.append('category', formData.campaignType);
            data.append('categoryDetail', formData.category);
            data.append('location', formData.location);
            data.append('tags', formData.tags.join(','));

            // Hardcoded authorId for now (Default User)
            // You should fetch the actual user ID or use a known one.
            // Using a placeholder or fetching first user.
            // For this implementation, I will rely on the backend potentially using a default if not provided? 
            // No, backend requires authorId.
            // Assuming I can get a user. I'll use a fixed UUID if I knew one. 
            // For now let's hope I can get a user ID. 
            // FIXME: Need a valid user ID. I'll fetch it first or use a known one.
            // Since I cannot fetch here easily without auth, I'll use a hardcoded ID of the user I just seeded if I knew it.
            // But I don't know the ID since it is UUID.
            // I will update the backend to optional authorId and default to the first user if missing for this demo.
            data.append('authorId', 'dummy-author-id');

            if (selectedFile) {
                data.append('file', selectedFile);
            }

            // Need to fetch a real user ID? 
            // Actually, I should update the backend CampaignService to handle "if authorId is dummy, find the default user".
            // See backend changes below.

            const token = localStorage.getItem('token');
            if (!token) {
                Toast.fire({
                    icon: 'warning',
                    title: 'Harap Login',
                    text: 'Anda harus login terlebih dahulu untuk membuat kampanye.'
                });
                router.push('/login');
                return;
            }

            const response = await fetch('http://localhost:3001/campaigns', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: data,
            });

            if (response.ok) {
                await Alert.fire({
                    icon: 'success',
                    title: 'Berhasil!',
                    text: 'Kampanye Anda telah berhasil dibuat dan sedang dalam peninjauan.',
                    confirmButtonText: 'Kembali ke Beranda',
                });
                router.push('/');
            } else {
                const err = await response.json();
                Toast.fire({
                    icon: 'error',
                    title: 'Gagal',
                    text: `Gagal membuat kampanye: ${err.message || 'Cek kembali data Anda'}`
                });
            }

        } catch (error) {
            console.error('Error submitting form:', error);
            Toast.fire({
                icon: 'error',
                title: 'Error',
                text: 'Terjadi kesalahan jaringan saat mengirim data.'
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const renderStep = () => {
        switch (step) {
            case 1:
                return (
                    <>
                        <h1 className={styles.stepTitle}>Buat Kampanye Baru</h1>
                        <p className={styles.stepDesc}>
                            Pilih tipe penggalangan dan isi detailnya secara transparan.
                        </p>

                        <div className={styles.typeSelector}>
                            <button
                                className={`${styles.typeBtn} ${formData.campaignType === 'GALANG_DANA' ? styles.typeBtnActive : ''}`}
                                onClick={() => setFormData({ ...formData, campaignType: 'GALANG_DANA' })}
                            >
                                <Heart size={20} /> Donasi Umum
                            </button>
                            <button
                                className={`${styles.typeBtn} ${formData.campaignType === 'ZAKAT' ? styles.typeBtnActive : ''}`}
                                onClick={() => setFormData({ ...formData, campaignType: 'ZAKAT' })}
                            >
                                <Info size={20} /> Program Zakat
                            </button>
                        </div>

                        <div className={styles.innerSection}>
                            <h2 className={styles.sectionTitle}>Tujuan</h2>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>Judul Kampanye</label>
                                <div style={{ position: 'relative' }}>
                                    <input
                                        type="text"
                                        placeholder="Contoh: Bantuan Medis untuk Bu Ani"
                                        className={styles.input}
                                        value={formData.title || ''}
                                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    />
                                    <div style={{ position: 'absolute', right: 0, top: '50%', transform: 'translateY(-50%)', display: 'flex', gap: 4 }}>
                                        {formData.tags.map(tag => {
                                            const tagInfo = availableTags.find(t => t.id === tag);
                                            return (
                                                <span key={tag} style={{ fontSize: 10, padding: '2px 8px', borderRadius: 10, background: tagInfo?.bgColor, color: tagInfo?.color, fontWeight: 700 }}>
                                                    {tagInfo?.label.split(' ')[0]}
                                                </span>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>Siapa yang mau dibantu?</label>
                                <div className={styles.selectWrapper}>
                                    <select
                                        className={styles.select}
                                        value={formData.targetType}
                                        onChange={(e) => setFormData({ ...formData, targetType: e.target.value })}
                                    >
                                        <option value="Organisasi">Organisasi</option>
                                        <option value="Individu">Individu</option>
                                    </select>
                                    <ChevronDown size={18} className={styles.selectIcon} />
                                </div>
                            </div>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>Pilih Badge / Tag Spesial</label>
                                <div className={styles.badgeGrid}>
                                    {availableTags.map(tag => (
                                        <button
                                            key={tag.id}
                                            className={`${styles.badgeItem} ${formData.tags.includes(tag.id) ? styles.badgeItemActive : ''}`}
                                            onClick={() => {
                                                const newTags = formData.tags.includes(tag.id)
                                                    ? formData.tags.filter(t => t !== tag.id)
                                                    : [...formData.tags, tag.id];
                                                setFormData({ ...formData, tags: newTags });
                                            }}
                                            style={{
                                                borderColor: formData.tags.includes(tag.id) ? tag.color : '#eee',
                                                color: formData.tags.includes(tag.id) ? tag.color : '#666',
                                                background: formData.tags.includes(tag.id) ? tag.bgColor : 'white'
                                            }}
                                        >
                                            {tag.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>Kategori</label>
                                <div className={styles.categoryChips}>
                                    {categories.map(cat => (
                                        <button
                                            key={cat.id}
                                            className={`${styles.catChip} ${formData.category === cat.id ? styles.catChipActive : ''}`}
                                            onClick={() => setFormData({ ...formData, category: cat.id })}
                                        >
                                            {cat.icon}
                                            <span>{cat.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>Lokasi Penerima (Google Maps Search)</label>
                                <div className={styles.locationSearchWrapper}>
                                    <input
                                        type="text"
                                        placeholder="Cari Kota atau Daerah di Indonesia..."
                                        className={styles.locationInput}
                                        value={formData.location || ''}
                                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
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
                                                    {place.display_name}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className={styles.actions}>
                            <button className={styles.btnNext} onClick={nextStep}>
                                Lanjut <ArrowRight size={16} />
                            </button>
                        </div>
                    </>
                );
            case 2:
                return (
                    <>
                        <h1 className={styles.stepTitle}>Target & Cerita</h1>
                        <p className={styles.stepDesc}>
                            Ceritakan kebutuhan dana secara detail.
                        </p>

                        <div className={styles.innerSection}>
                            <h2 className={styles.sectionTitle}>Detail</h2>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>Berapa target Donasinya?</label>
                                <div className={styles.selectWrapper}>
                                    <span className={styles.inputPrefix}>RP.</span>
                                    <input
                                        type="text"
                                        className={`${styles.input} ${styles.inputWithPrefix}`}
                                        value={formatToIDR(formData.targetAmount).replace('RP ', '')}
                                        onChange={(e) => setFormData({ ...formData, targetAmount: parseFormattedNumeric(e.target.value) })}
                                    />
                                    <ChevronDown size={18} className={styles.selectIcon} />
                                </div>
                                <div className={styles.chipGroup}>
                                    {targetChips.map(chip => (
                                        <button
                                            key={chip}
                                            className={styles.chip}
                                            onClick={() => setFormData({ ...formData, targetAmount: chip.replace(/[^0-9]/g, '') })}
                                        >
                                            {chip}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className={styles.formGroup} style={{ marginTop: 30 }}>
                                <label className={styles.label}>Batas Waktu Galang Dana</label>
                                <div className={styles.selectWrapper}>
                                    <input
                                        type="text"
                                        className={`${styles.input} ${styles.inputWithSuffix}`}
                                        value={formData.duration || ''}
                                        onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                                    />
                                    <span className={styles.inputSuffix}>Hari</span>
                                    <ChevronDown size={18} className={styles.selectIcon} />
                                </div>
                            </div>

                            <div className={styles.formGroup} style={{ marginTop: 30 }}>
                                <label className={styles.label}>Ceritakan Kondisi</label>
                                <textarea
                                    className={styles.textarea}
                                    style={{ border: '1px solid #eee', borderRadius: 8, padding: 16, borderBottom: '1px solid #eee' }}
                                    placeholder="Ceritakan kronologinya: Siapa yang sakit? Sejak kapan? Apa kata dokter? Kenapa butuh biaya ini?"
                                    value={formData.condition || ''}
                                    onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className={styles.actions}>
                            <button className={styles.btnNext} onClick={nextStep}>
                                Lanjut <ArrowRight size={16} />
                            </button>
                        </div>
                    </>
                );
            case 3:
                return (
                    <>
                        <h1 className={styles.stepTitle}>Upload Berkas</h1>
                        <p className={styles.stepDesc}>
                            Sertakan foto untuk validasi.
                        </p>

                        <div className={styles.innerSection}>
                            <h2 className={styles.sectionTitle}>Dokumen & Kontak</h2>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>Gambar Utama (Wajib)</label>
                                <div className={styles.uploadPlaceholder} onClick={() => document.getElementById('fileInput')?.click()}>
                                    {selectedFile ? (
                                        <div style={{ textAlign: 'center' }}>
                                            <p>{selectedFile.name}</p>
                                            <p style={{ fontSize: 12, color: 'green' }}>Terpilih</p>
                                        </div>
                                    ) : (
                                        <>
                                            <FileText className={styles.uploadIconLarge} />
                                            <p className={styles.note}>Klik untuk pilih gambar</p>
                                        </>
                                    )}
                                    <input
                                        type="file"
                                        id="fileInput"
                                        style={{ display: 'none' }}
                                        accept="image/*"
                                        onChange={handleFileChange}
                                    />
                                </div>
                            </div>

                            <div className={styles.formGroup} style={{ marginTop: 40 }}>
                                <label className={styles.label}>Nomor Whatsapp Aktif</label>
                                <div className={styles.phoneInputWrapper}>
                                    <span className={styles.phonePrefix}>62+</span>
                                    <input
                                        type="tel"
                                        className={styles.phoneInput}
                                        value={formData.whatsapp || ''}
                                        onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className={styles.actions}>
                            <button className={styles.btnNext} onClick={handleSubmit} disabled={isSubmitting}>
                                {isSubmitting ? 'Mengirim...' : 'Kirim Formulir'} <ArrowRight size={16} />
                            </button>
                        </div>
                    </>
                );
            default:
                return null;
        }
    };

    return (
        <div style={{ background: '#FAFAFA', minHeight: '100vh', paddingBottom: 60 }}>
            <Navbar />
            <main className={styles.main}>
                <div className="container">
                    <div className={styles.formContainer}>
                        <div className={styles.stepper}>
                            <div className={`${styles.stepDot} ${step === 1 ? styles.stepDotActive : ''}`}></div>
                            <div className={styles.stepLine}></div>
                            <div className={`${styles.stepDot} ${step === 2 ? styles.stepDotActive : ''}`}></div>
                            <div className={styles.stepLine}></div>
                            <div className={`${styles.stepDot} ${step === 3 ? styles.stepDotActive : ''}`}></div>
                        </div>

                        {renderStep()}
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
