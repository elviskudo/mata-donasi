'use client';

import React, { useState } from 'react';
import { Share2, Heart, User, ChevronLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import UsageDetailModal from '@/components/UsageDetailModal';
import DonationActionModal from '@/components/DonationActionModal';
import styles from './zakatDetail.module.css';

export default function ZakatDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = React.use(params);
    const router = useRouter();
    const [activeTab, setActiveTab] = useState('cerita');
    const [isUsageModalOpen, setIsUsageModalOpen] = useState(false);
    const [isActionModalOpen, setIsActionModalOpen] = useState(false);

    const campaign = {
        id: id,
        title: "Sedekah Yatim Piatu melalui ayosedekah",
        image: "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?q=80&w=2070&auto=format&fit=crop",
        organizer: "Akmal Tauhid",
        collected: "Rp25.772.303",
        target: "Rp100.000.000",
        percentage: 25,
        donorCount: 342,
        daysLeft: 16,
        description: `
            Foto ini merekam detik detik paling jujur dan menyayat hati dari dampak bencana yang baru saja terjadi. Di sebuah sudut pengungsian yang dingin, beralaskan tikar tipis dan bersandar pada tembok beton yang kusam, dua gadis kecil ini mencoba bertahan di tengah situasi yang tak pernah mereka bayangkan sebelumnya.
            Tidak ada mainan, tidak ada kasur empuk, dan tidak ada rasa aman. Hanya ada ransel kusam berisi sisa harta benda yang sempat terselamatkan, serta botol-botol air mineral yang menjadi penyambung hidup mereka saat ini.
            Berikut adalah kondisi mendesak yang terekam dari potret mereka:
            
            Trauma Psikologis yang Mendalam: Lihatlah gadis kecil berbaju merah muda di sebelah kanan. Tangannya pelan, matanya terpejam erat, dan mulutnya terbuka lebar meneriakkan ketakutan. Ia mewakili jeritan ribuan anak-anak lain yang syok akibat guncangan bencana atau konflik. Rasa takut kehilangan orang tua dan rumah membuat mental mereka terguncang hebat.
        `,
        donors: [
            { name: "Admin Donasi", amount: "Rp10.000", time: "1 menit yang lalu" },
            { name: "Orang Baik", amount: "Rp25.000", time: "10 menit yang lalu" },
            { name: "Orang Baik", amount: "Rp100.000", time: "12 menit yang lalu" },
        ],
        prayers: [
            { name: "Orang Baik", time: "1 menit yang lalu", content: "Mari yang terbaik untuk adik fulana, semoga diberi ketabahan. Sebelumnya saya minta tolong doakan saya agar diberi nilai semester perkuliahan yang baik, amin!" },
            { name: "Orang Baik", time: "10 menit yang lalu", content: "Bismillahirahmanirahim sedekah buat anak kami 'Thakayra Salsabila Mashita'" },
        ]
    };

    return (
        <div className={styles.main}>
            <Navbar />

            <div className="container">
                {/* Main Layout */}
                <div className={styles.layout}>

                    {/* Left Column */}
                    <div className={styles.leftCol}>
                        {/* Breadcrumbs */}
                        <div className={styles.breadcrumbSection}>
                            <button className={styles.backBtn} onClick={() => router.back()}>
                                <ChevronLeft size={24} />
                            </button>
                            <span className={styles.tag}>Membutuhkan</span>
                            <span className={styles.tag}>Pendidikan</span>
                        </div>

                        {/* Hero Section */}
                        <div className={styles.heroContent}>
                            <img src={campaign.image} alt={campaign.title} className={styles.heroImage} />
                            <div className={styles.heroOverlay}>
                                <h1 className={styles.mainTitle}>{campaign.title}</h1>
                                <p className={styles.heroSubtext}>Yuk bantu mereka bertahan di pengungsian. Donasi Anda sangat berarti bagi kelangsungan hidup saudara kita.</p>
                            </div>
                        </div>

                        <div className={styles.contentCard}>
                            <h2 className={styles.campaignName}>{campaign.title}</h2>
                            <div className={styles.price}>
                                {campaign.collected} <span className={styles.targetText}>terkumpul dari {campaign.target}</span>
                            </div>

                            <div className={styles.progressBar}>
                                <div className={styles.progressFill} style={{ width: `${campaign.percentage}%` }}></div>
                            </div>

                            <div className={styles.statsRow}>
                                <span>{campaign.percentage}% tercapai</span>
                                <span>{campaign.daysLeft} hari lagi</span>
                            </div>

                            <div className={styles.actionButtons}>
                                <button className={styles.iconBtn}>
                                    <Heart size={24} fill="#ef5350" />
                                    <span>{campaign.donorCount} Donasi</span>
                                </button>
                                <button className={`${styles.iconBtn} ${styles.iconBtnShare}`}>
                                    <Share2 size={24} />
                                    <span>Bagikan</span>
                                </button>
                            </div>

                            {/* Organizer */}
                            <div className={styles.organizerSection}>
                                <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Informasi Penggalangan Dana</h3>
                                <div className={styles.organizerBox}>
                                    <div className={styles.orgInfo}>
                                        <div className={styles.orgAvatar} style={{ background: '#eee', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <User size={24} color="#999" />
                                        </div>
                                        <div>
                                            <div className={styles.orgName}>{campaign.organizer}</div>
                                            <div className={styles.orgStatus}>Identitas terverifikasi</div>
                                        </div>
                                    </div>
                                    <button className={styles.detailBtn} onClick={() => setIsUsageModalOpen(true)}>Rincian penggunaan dana</button>
                                </div>
                            </div>

                            {/* Tabs */}
                            <div className={styles.tabs}>
                                <div className={`${styles.tab} ${activeTab === 'cerita' ? styles.activeTab : ''}`} onClick={() => setActiveTab('cerita')}>Cerita</div>
                                <div className={`${styles.tab} ${activeTab === 'kabar' ? styles.activeTab : ''}`} onClick={() => setActiveTab('kabar')}>Kabar Terbaru</div>
                                <div className={`${styles.tab} ${activeTab === 'pencairan' ? styles.activeTab : ''}`} onClick={() => setActiveTab('pencairan')}>Pencairan Dana</div>
                                <div className={`${styles.tab} ${activeTab === 'donasi' ? styles.activeTab : ''}`} onClick={() => setActiveTab('donasi')}>Donasi ({campaign.donorCount})</div>
                            </div>

                            {/* Story Section */}
                            <div className={styles.storySection}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 }}>
                                    <h3 className={styles.storyTitle}>Cerita Penggalangan Dana</h3>
                                    <span style={{ fontSize: 12, color: '#999' }}>28 Des 2022</span>
                                </div>
                                <p className={styles.storyContent}>{campaign.description}</p>
                                <button style={{ background: 'none', border: 'none', color: '#10B981', fontWeight: 700, fontSize: 14, cursor: 'pointer', marginTop: 10 }}>Baca selengkapnya</button>
                            </div>

                            {/* Donors List */}
                            <div className={styles.donorSection}>
                                <h3 className={styles.storyTitle}>Donasi Terbaru</h3>
                                <div className={styles.donorList}>
                                    {campaign.donors.map((d, i) => (
                                        <div key={i} className={styles.donorItem}>
                                            <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                <User size={20} color="#ccc" />
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <span className={styles.donorName}>{d.name}</span>
                                                    <span style={{ fontSize: 11, color: '#999' }}>{d.time}</span>
                                                </div>
                                                <div className={styles.donorAmount}>Berdonasi sebesar <span style={{ color: '#333' }}>{d.amount}</span></div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <button style={{ width: '100%', padding: '12px', background: 'none', border: '1px solid #10B981', color: '#10B981', borderRadius: 8, fontWeight: 700, marginTop: 20 }}>Lihat Semua Donatur</button>
                            </div>

                            {/* Prayer Wall */}
                            <div className={styles.donorSection} style={{ marginTop: 60 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 }}>
                                    <h3 className={styles.storyTitle}>Doa-doa Orang Baik</h3>
                                    <span style={{ padding: '4px 12px', background: '#f5f5f5', borderRadius: 4, fontSize: 11, fontWeight: 700 }}>118 Doa</span>
                                </div>
                                {campaign.prayers.map((p, i) => (
                                    <div key={i} className={styles.prayerCard}>
                                        <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                                            <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#eee', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                <User size={18} color="#999" />
                                            </div>
                                            <div>
                                                <div className={styles.donorName}>{p.name}</div>
                                                <div style={{ fontSize: 10, color: '#999' }}>{p.time}</div>
                                            </div>
                                        </div>
                                        <p style={{ fontSize: 13, color: '#444', lineHeight: 1.6, marginBottom: 15 }}>"{p.content}"</p>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #f0f0f0', paddingTop: 12 }}>
                                            <span style={{ fontSize: 11, color: '#999' }}>Apakah doa ini membantu?</span>
                                            <div style={{ display: 'flex', gap: 12 }}>
                                                <button style={{ background: 'none', border: 'none', display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#999' }}><Heart size={14} /> Bantu</button>
                                                <button style={{ background: 'none', border: 'none', display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#999' }}><Share2 size={14} /> Bagikan</button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Right Column / Sticky Sidebar */}
                    <aside className={styles.stickySidebar}>
                        <div className={styles.donationSidebar}>
                            <h3 className={styles.sidebarTitle}>Mau ikut bantu?</h3>
                            <p style={{ fontSize: 12, color: '#666', marginBottom: 20 }}>Kontribusi donasimu sangat berarti.</p>

                            <div className={styles.amountGrid}>
                                <div className={styles.amountChip}>Rp. 20.000</div>
                                <div className={styles.amountChip}>Rp. 50.000</div>
                                <div className={styles.amountChip}>Rp. 100.000</div>
                                <div className={styles.amountChip}>Rp. 200.000</div>
                            </div>

                            <div style={{ position: 'relative' }}>
                                <input type="text" placeholder="Alias" className={styles.customInput} />
                            </div>

                            <div style={{ position: 'relative' }}>
                                <select className={styles.customInput} style={{ appearance: 'none' }}>
                                    <option>BRI</option>
                                    <option>Mandiri</option>
                                    <option>BCA</option>
                                </select>
                            </div>

                            <div style={{ display: 'flex', gap: 10, background: '#ECFDF5', padding: '12px', borderRadius: 8, marginBottom: 20 }}>
                                <div style={{ minWidth: 20, height: 20, background: '#10B981', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Share2 size={12} color="white" />
                                </div>
                                <p style={{ fontSize: 10, color: '#10B981', fontWeight: 600 }}>Donasimu akan diberikan secara transparan, laporan penggunaan dana akan dikirim secara berkala melalui email.</p>
                            </div>

                            <button className={styles.donateSubmitBtn}>Donasi Sekarang</button>
                            <button className={styles.shareSubmitBtn}>
                                <Share2 size={18} color="#10B981" /> Bagikan
                            </button>
                        </div>

                        <div className={styles.contactBox}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%' }}>
                                <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <User size={24} color="white" />
                                </div>
                                <div>
                                    <div className={styles.orgName}>{campaign.organizer}</div>
                                    <div style={{ fontSize: 12, color: '#999' }}>Penggalang Dana Terpercaya</div>
                                </div>
                            </div>
                            <button className={styles.contactBtn}>Hubungi Penggalang Dana</button>
                        </div>
                    </aside>

                </div>
            </div>

            <Footer />

            <UsageDetailModal
                isOpen={isUsageModalOpen}
                onClose={() => setIsUsageModalOpen(false)}
                themeColor="emerald"
            />

            {/* Persistent Mobile Donation Card */}
            <DonationActionModal
                isOpen={true}
                onClose={() => { }}
                themeColor="emerald"
                title="Zakat"
            />
        </div>
    );
}
