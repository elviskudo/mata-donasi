'use client';

import { Share2, Heart, User, ChevronLeft, ChevronRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Swal from 'sweetalert2';
import UsageDetailModal from '@/components/UsageDetailModal';
import DonationActionModal from '@/components/DonationActionModal';
import PaymentModal from '@/components/PaymentModal';
import styles from './detail.module.css';

import { useState, useEffect } from 'react';
import React from 'react';

export default function DonationDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = React.use(params);
    const router = useRouter();
    const [activeTab, setActiveTab] = useState('cerita');
    const [isUsageModalOpen, setIsUsageModalOpen] = useState(false);
    const [isActionModalOpen, setIsActionModalOpen] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [donationAmount, setDonationAmount] = useState<number>(0);
    const [user, setUser] = useState<any>(null);
    const [donorName, setDonorName] = useState('');

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            try {
                setUser(JSON.parse(storedUser));
            } catch (e) {
                console.error(e);
            }
        }
    }, []);

    interface Donor {
        name: string;
        amount: string;
        time: string;
    }

    interface Prayer {
        name: string;
        time: string;
        content: string;
    }

    interface Update {
        id: string;
        title: string;
        content: string;
        date: string;
        videoUrl?: string;
    }

    interface CampaignDetail {
        id: string;
        title: string;
        image: string; // Internal helper for UI
        organizer: string;
        collected: string;
        target: string;
        percentage: number;
        donorCount: number;
        daysLeft: number;
        description: string;
        donors: Donor[];
        prayers: Prayer[];
        updates: Update[];
        categoryDetail?: string;
        isLive?: boolean;
        liveEndDate?: string;
        liveMediaUrl?: string; // URL from DB (file or stream)
    }

    const [campaign, setCampaign] = useState<CampaignDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [currentSlide, setCurrentSlide] = useState(0);

    React.useEffect(() => {
        const fetchCampaign = async () => {
            try {
                const res = await fetch(`http://localhost:3001/campaigns/${id}`);
                if (res.ok) {
                    const response = await res.json();
                    const data = response.data;

                    const current = Number(data.currentAmount);
                    const target = Number(data.targetAmount);
                    const percentage = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;

                    let daysLeft = 0;
                    if (data.deadline) {
                        const diffTime = new Date(data.deadline).getTime() - new Date().getTime();
                        daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    }
                    if (daysLeft < 0) daysLeft = 0;

                    const imageUrl = data.imageUrl
                        ? (data.imageUrl.startsWith('http') ? data.imageUrl : `http://localhost:3001${data.imageUrl}`)
                        : "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?q=80&w=2070&auto=format&fit=crop";

                    setCampaign({
                        id: data.id,
                        title: data.title,
                        image: imageUrl,
                        organizer: "Umat (Default)",
                        collected: new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(current),
                        target: new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(target),
                        percentage: percentage,
                        donorCount: data._count?.donations || 0,
                        daysLeft: daysLeft,
                        description: data.description,
                        donors: [],
                        prayers: [],
                        updates: (data.updates || []).map((u: any) => ({
                            id: u.id,
                            title: u.title,
                            content: u.content,
                            date: new Date(u.activityDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
                            videoUrl: u.videoUrl
                        })),
                        categoryDetail: data.categoryDetail,
                        isLive: data.isLive,
                        liveEndDate: data.liveEndDate,
                        liveMediaUrl: data.liveMediaUrl ? (data.liveMediaUrl.startsWith('http') ? data.liveMediaUrl : `http://localhost:3001${data.liveMediaUrl}`) : null
                    });
                }
            } catch (error) {
                console.error("Failed to fetch campaign", error);
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            fetchCampaign();
        }
    }, [id]);

    if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Loading...</div>;
    if (!campaign) return <div style={{ padding: 40, textAlign: 'center' }}>Kampanye tidak ditemukan.</div>;

    // Check if Live
    const isLiveActive = campaign.isLive && campaign.liveEndDate && new Date() < new Date(campaign.liveEndDate);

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
                            {campaign.categoryDetail && <span className={styles.tag}>{campaign.categoryDetail}</span>}
                            {isLiveActive && <span className={styles.tag} style={{ background: '#ef4444', color: 'white', fontWeight: 'bold' }}>LIVE REPORT 🔴</span>}
                        </div>

                        {/* Hero Section */}
                        <div className={styles.heroContent} style={{ position: 'relative', width: '100%', height: '480px', background: '#000', borderRadius: '20px', overflow: 'hidden' }}>
                            {/* Slider Logic */}
                            {(() => {
                                const slides = [
                                    ...(isLiveActive && campaign.liveMediaUrl ? [{ type: 'video', url: campaign.liveMediaUrl }] : []),
                                    { type: 'image', url: campaign.image }
                                ];
                                const slide = slides[currentSlide] || slides[0];

                                const getYoutubeId = (url: string) => {
                                    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
                                    const match = url.match(regExp);
                                    return (match && match[2].length === 11) ? match[2] : null;
                                };

                                return (
                                    <>
                                        {slide.type === 'video' ? (
                                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'black' }}>
                                                {(() => {
                                                    const yId = getYoutubeId(slide.url);
                                                    if (yId) {
                                                        return (
                                                            <iframe
                                                                width="100%"
                                                                height="100%"
                                                                src={`https://www.youtube.com/embed/${yId}?autoplay=0&controls=1`}
                                                                title="Live Stream"
                                                                frameBorder="0"
                                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                                allowFullScreen
                                                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                            ></iframe>
                                                        );
                                                    } else {
                                                        return <video src={slide.url} controls className={styles.heroImage} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />;
                                                    }
                                                })()}
                                            </div>
                                        ) : (
                                            <img src={slide.url} alt={campaign.title} className={styles.heroImage} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        )}

                                        {/* Navigation */}
                                        {slides.length > 1 && (
                                            <>
                                                <button
                                                    onClick={() => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length)}
                                                    style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.8)', border: 'none', borderRadius: '50%', width: 40, height: 40, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}
                                                >
                                                    <ChevronLeft size={24} color="#333" />
                                                </button>
                                                <button
                                                    onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)}
                                                    style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.8)', border: 'none', borderRadius: '50%', width: 40, height: 40, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}
                                                >
                                                    <ChevronRight size={24} color="#333" />
                                                </button>
                                                {/* Dots */}
                                                <div style={{ position: 'absolute', bottom: 10, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 6, zIndex: 10 }}>
                                                    {slides.map((_, idx) => (
                                                        <div
                                                            key={idx}
                                                            style={{ width: 8, height: 8, borderRadius: '50%', background: idx === currentSlide ? '#fff' : 'rgba(255,255,255,0.5)', transition: 'all 0.3s' }}
                                                        />
                                                    ))}
                                                </div>
                                            </>
                                        )}

                                        {/* Overlay only on Image */}
                                        {slide.type === 'image' && (
                                            <div className={styles.heroOverlay}>
                                                <h1 className={styles.mainTitle}>{campaign.title}</h1>
                                            </div>
                                        )}
                                    </>
                                );
                            })()}
                        </div>

                        {/* Recent Update Section */}
                        <div style={{ background: 'white', padding: '24px', borderRadius: '12px', marginTop: '20px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', border: '1px solid #f0f0f0' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444' }}></div>
                                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#333' }}>Laporan Harian & Kabar Terbaru</h3>
                            </div>

                            {campaign.updates.length > 0 ? (
                                <div>
                                    <div style={{ paddingLeft: '18px', borderLeft: '2px solid #e5e7eb' }}>
                                        <div style={{ fontSize: '12px', color: '#999', marginBottom: '4px', fontWeight: 500 }}>{campaign.updates[0].date}</div>
                                        <h4 style={{ margin: '0 0 8px 0', fontSize: '15px', fontWeight: 600, color: '#111' }}>{campaign.updates[0].title}</h4>
                                        <p style={{ margin: 0, fontSize: '14px', color: '#555', lineHeight: '1.6' }}>{campaign.updates[0].content}</p>

                                        {campaign.updates[0].videoUrl && (
                                            <div style={{ marginTop: '12px', borderRadius: '8px', overflow: 'hidden' }}>
                                                {(() => {
                                                    const url = campaign.updates[0].videoUrl || '';
                                                    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
                                                    const match = url.match(regExp);
                                                    const yId = (match && match[2].length === 11) ? match[2] : null;

                                                    if (yId) {
                                                        return (
                                                            <iframe
                                                                width="100%"
                                                                height="240"
                                                                src={`https://www.youtube.com/embed/${yId}`}
                                                                frameBorder="0"
                                                                allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                                                                allowFullScreen
                                                            />
                                                        );
                                                    }
                                                    return <a href={url} target="_blank" rel="noreferrer" style={{ color: '#00BA88', textDecoration: 'underline', fontSize: '14px' }}>Tonton Video Laporan</a>;
                                                })()}
                                            </div>
                                        )}
                                    </div>
                                    <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px dashed #eee', textAlign: 'center' }}>
                                        <button
                                            onClick={() => { setActiveTab('kabar'); document.getElementById('tabs-section')?.scrollIntoView({ behavior: 'smooth' }); }}
                                            style={{ background: 'none', border: 'none', color: '#00BA88', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                                        >
                                            Lihat {campaign.updates.length} Kabar Lainnya →
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div style={{ padding: '20px', background: '#fafafa', borderRadius: '8px', textAlign: 'center', color: '#888', fontSize: '13px' }}>
                                    Belum ada kabar terbaru hari ini.
                                </div>
                            )}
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
                            <div id="tabs-section" className={styles.tabs}>
                                <div className={`${styles.tab} ${activeTab === 'cerita' ? styles.activeTab : ''}`} onClick={() => setActiveTab('cerita')}>Cerita</div>
                                <div className={`${styles.tab} ${activeTab === 'kabar' ? styles.activeTab : ''}`} onClick={() => setActiveTab('kabar')}>Kabar Terbaru</div>
                                <div className={`${styles.tab} ${activeTab === 'pencairan' ? styles.activeTab : ''}`} onClick={() => setActiveTab('pencairan')}>Pencairan Dana</div>
                                <div className={`${styles.tab} ${activeTab === 'donasi' ? styles.activeTab : ''}`} onClick={() => setActiveTab('donasi')}>Donasi ({campaign.donorCount})</div>
                            </div>

                            {/* Story Section */}
                            {activeTab === 'cerita' && (
                                <div className={styles.storySection}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                                        <h3 className={styles.storyTitle}>Cerita Penggalangan Dana</h3>
                                        <span style={{ fontSize: 12, color: '#999' }}>{new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                    </div>
                                    <p className={styles.storyContent}>{campaign.description}</p>
                                    <button style={{ background: 'none', border: 'none', color: '#f59e0b', fontWeight: 700, fontSize: 14, cursor: 'pointer', marginTop: 10 }}>Baca selengkapnya</button>
                                </div>
                            )}

                            {/* Live Report / Updates Section */}
                            {activeTab === 'kabar' && (
                                <div className={styles.updatesSection}>
                                    <h3 className={styles.storyTitle}>Kabar Terbaru</h3>
                                    {campaign.updates.length > 0 ? (
                                        <div className={styles.timeline}>
                                            {campaign.updates.map((update, idx) => (
                                                <div key={update.id} className={styles.timelineItem}>
                                                    <div className={styles.timelineDot}></div>
                                                    <div className={styles.timelineContent}>
                                                        <div className={styles.timelineHeader}>
                                                            <span className={styles.timelineDate}>{update.date}</span>
                                                            <h4 className={styles.timelineTitle}>{update.title}</h4>
                                                        </div>
                                                        <p className={styles.timelineText}>{update.content}</p>
                                                        {update.videoUrl && (
                                                            <div style={{ marginTop: '10px' }}>
                                                                {(() => {
                                                                    const url = update.videoUrl || '';
                                                                    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
                                                                    const match = url.match(regExp);
                                                                    const yId = (match && match[2].length === 11) ? match[2] : null;
                                                                    return yId ? (
                                                                        <div style={{ position: 'relative', width: '100%', paddingBottom: '56.25%', height: 0, borderRadius: '8px', overflow: 'hidden' }}>
                                                                            <iframe style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} src={`https://www.youtube.com/embed/${yId}`} frameBorder="0" allowFullScreen />
                                                                        </div>
                                                                    ) : (
                                                                        <a href={url} target="_blank" rel="noreferrer" style={{ color: '#00BA88', textDecoration: 'underline' }}>Tonton Video</a>
                                                                    );
                                                                })()}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className={styles.emptyState}>Belum ada kabar terbaru dari penggalang dana ini.</div>
                                    )}
                                </div>
                            )}

                            {/* Donors List */}
                            {activeTab === 'donasi' && (
                                <div className={styles.donorSection}>
                                    <h3 className={styles.storyTitle}>Donasi Terbaru</h3>
                                    <div className={styles.donorList}>
                                        {campaign.donors.length > 0 ? campaign.donors.map((d, i) => (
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
                                        )) : <p style={{ color: '#666', fontSize: 14 }}>Belum ada donasi terkumpul.</p>}
                                    </div>
                                </div>
                            )}

                            {/* Prayer Wall (Always visible or specific tab?) - Let's keep it under Story for now or default */}
                            {(activeTab === 'cerita' || activeTab === 'donasi') && (
                                <div className={styles.donorSection} style={{ marginTop: 60 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                                        <h3 className={styles.storyTitle}>Doa-doa Orang Baik</h3>
                                        <span style={{ padding: '4px 12px', background: '#f5f5f5', borderRadius: 4, fontSize: 11, fontWeight: 700 }}>{campaign.donorCount} Doa</span>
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
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Column / Sticky Sidebar */}
                    <aside className={styles.stickySidebar}>
                        <div className={styles.donationSidebar}>
                            <h3 className={styles.sidebarTitle}>Mau ikut bantu?</h3>
                            <p style={{ fontSize: 12, color: '#666', marginBottom: 20 }}>Kontribusi donasimu sangat berarti.</p>

                            <div className={styles.amountGrid}>
                                {[20000, 50000, 100000, 200000].map((amt) => (
                                    <div
                                        key={amt}
                                        className={`${styles.amountChip} ${donationAmount === amt ? styles.selectedChip : ''}`}
                                        onClick={() => setDonationAmount(amt)}
                                        style={{
                                            cursor: 'pointer',
                                            background: donationAmount === amt ? '#ecfdf5' : 'white',
                                            borderColor: donationAmount === amt ? '#10B981' : '#eee',
                                            color: donationAmount === amt ? '#10B981' : '#666'
                                        }}
                                    >
                                        Rp. {amt.toLocaleString('id-ID')}
                                    </div>
                                ))}
                            </div>

                            <div style={{ position: 'relative', marginBottom: 12 }}>
                                {user ? (
                                    <div style={{ padding: '10px', background: '#ecfdf5', borderRadius: 6, fontSize: 13, color: '#065f46', border: '1px solid #a7f3d0' }}>
                                        Berdonasi sebagai: <strong>{user.name}</strong>
                                    </div>
                                ) : (
                                    <input
                                        type="text"
                                        placeholder="Nama / Alias (Default: Hamba Allah)"
                                        className={styles.customInput}
                                        value={donorName}
                                        onChange={(e) => setDonorName(e.target.value)}
                                    />
                                )}
                            </div>

                            <div style={{ position: 'relative' }}>
                                <input
                                    type="text"
                                    placeholder="Nominal Lain (Rp)"
                                    className={styles.customInput}
                                    value={donationAmount ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(donationAmount) : ''}
                                    onChange={(e) => {
                                        const val = e.target.value.replace(/[^0-9]/g, '');
                                        setDonationAmount(val ? parseInt(val) : 0);
                                    }}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: 10, background: '#FFF9C4', padding: '12px', borderRadius: 8, marginBottom: 20, marginTop: 12 }}>
                                <div style={{ minWidth: 20, height: 20, background: '#f59e0b', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Share2 size={12} color="white" />
                                </div>
                                <p style={{ fontSize: 10, color: '#f59e0b', fontWeight: 600 }}>Donasimu akan diberikan secara transparan, laporan penggunaan dana akan dikirim secara berkala melalui email.</p>
                            </div>

                            <button
                                className={styles.donateSubmitBtn}
                                onClick={() => {
                                    if (donationAmount < 10000) {
                                        Swal.fire('Perhatian', "Minimal donasi Rp 10.000", 'warning');
                                        return;
                                    }
                                    setIsPaymentModalOpen(true);
                                }}
                            >
                                Donasi Sekarang
                            </button>
                            <button className={styles.shareSubmitBtn}>
                                <Share2 size={18} /> Bagikan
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
                themeColor="amber"
            />

            {/* Persistent Mobile Donation Card */}
            <DonationActionModal
                isOpen={true}
                onClose={() => { }}
                themeColor="emerald"
                title="Donasi"
            />

            <PaymentModal
                isOpen={isPaymentModalOpen}
                onClose={() => setIsPaymentModalOpen(false)}
                campaignId={campaign.id}
                prefilledAmount={donationAmount}
                campaignTitle={campaign.title}
            />
        </div>
    );
}
