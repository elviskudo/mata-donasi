'use client';

import { Share2, Heart, User, ChevronLeft, ChevronRight, ChevronDown, Video, VideoOff, AlertCircle, MapPin, Phone } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Swal from 'sweetalert2';
import UsageDetailModal from '@/components/UsageDetailModal';
import DonationActionModal from '@/components/DonationActionModal';
import PaymentModal from '@/components/PaymentModal';
import ShareModal from '@/components/ShareModal';
import SkeletonDetail from '@/components/SkeletonDetail';
import { Toast } from '@/utils/swal';
import { triggerSuccessConfetti } from '@/utils/confetti';
import styles from './zakatDetail.module.css';
import Avatar from '@/components/Avatar';
import { socket } from '@/utils/socket';

import { useState, useEffect } from 'react';
import React from 'react';

export default function ZakatDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = React.use(params);
    const router = useRouter();
    const [activeTab, setActiveTab] = useState('cerita');
    const [isUsageModalOpen, setIsUsageModalOpen] = useState(false);
    const [isActionModalOpen, setIsActionModalOpen] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [isShareModalOpen, setIsShareModalOpen] = useState(false);
    const [donationAmount, setDonationAmount] = useState<number>(0);
    const [user, setUser] = useState<any>(null);
    const [isStoryExpanded, setIsStoryExpanded] = useState(false);
    const [openUpdateId, setOpenUpdateId] = useState<string | null>(null);
    const [initialPaymentStatus, setInitialPaymentStatus] = useState<'INPUT' | 'SUCCESS'>('INPUT');
    const [initialDonationId, setInitialDonationId] = useState<string | null>(null);
    const [amenedIds, setAmenedIds] = useState<Set<string>>(new Set());
    const [showAllDonors, setShowAllDonors] = useState(false);
    const searchParams = useSearchParams();

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser && storedUser !== 'undefined') {
            try {
                setUser(JSON.parse(storedUser));
            } catch (e) {
                console.error(e);
            }
        }
    }, []);

    useEffect(() => {
        const fetchAmens = async () => {
            const token = localStorage.getItem('token');
            if (!token) return;

            try {
                const res = await fetch('http://localhost:3001/donations/my-amens', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    setAmenedIds(new Set(Array.isArray(data) ? data : data.data || []));
                }
            } catch (error) {
                console.error("Failed to fetch amens", error);
            }
        };

        fetchAmens();
    }, [user]);

    interface Donor {
        name: string;
        amount: string;
        time: string;
    }

    interface Prayer {
        id: string;
        name: string;
        time: string;
        content: string;
        amenCount: number;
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
        image: string;
        organizer: string;
        organizerAvatar?: string;
        organizerRole?: string;
        organizerPhone?: string;
        collected: string;
        target: string;
        percentage: number;
        donorCount: number;
        daysLeft: number;
        description: string;
        donors: Donor[];
        prayers: Prayer[];
        updates: Update[];
        totalAmens: number;
        categoryDetail?: string;
        isLive?: boolean;
        liveEndsAt?: string;
        liveMediaUrl?: string;
        rawCurrent: number;
        rawTarget: number;
        hasDeadline: boolean;
        category: string;
        tags?: string[];
        location?: string;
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
                        : "/campaign.png";

                    setCampaign({
                        id: data.id,
                        title: data.title,
                        image: imageUrl,
                        organizer: data.author?.name || "Lembaga Zakat",
                        organizerAvatar: data.author?.avatarUrl,
                        organizerRole: data.author?.role,
                        organizerPhone: data.author?.phoneNumber,
                        collected: new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(current),
                        target: new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(target),
                        percentage: percentage,
                        donorCount: (() => {
                            const donorNames = new Set();
                            (data.donations || []).forEach((d: any) => {
                                const name = d.isAnonymous ? "Hamba Allah" : (d.user?.name || d.guestName || "Orang Baik");
                                donorNames.add(name);
                            });
                            return donorNames.size;
                        })(),
                        daysLeft: daysLeft,
                        description: data.description,
                        donors: (() => {
                            const donorMap = new Map<string, { amount: number, time: string }>();
                            (data.donations || []).forEach((d: any) => {
                                const name = d.isAnonymous ? "Hamba Allah" : (d.user?.name || d.guestName || "Orang Baik");
                                const amt = Number(d.amount);
                                if (donorMap.has(name)) {
                                    donorMap.get(name)!.amount += amt;
                                } else {
                                    donorMap.set(name, { amount: amt, time: d.createdAt });
                                }
                            });
                            return Array.from(donorMap.entries())
                                .sort((a, b) => new Date(b[1].time).getTime() - new Date(a[1].time).getTime())
                                .map(([name, info]) => ({
                                    name,
                                    amount: new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumSignificantDigits: 3 }).format(info.amount),
                                    time: new Date(info.time).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
                                }));
                        })(),
                        prayers: (data.donations || []).filter((d: any) => d.prayer && d.prayerStatus === 'APPROVED').map((d: any) => ({
                            id: d.id,
                            name: d.user?.name || d.guestName || "Orang Baik",
                            time: new Date(d.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
                            content: d.prayer,
                            amenCount: d.amenCount || 0
                        })),
                        updates: (data.updates || []).map((u: any) => ({
                            id: u.id,
                            title: u.title,
                            content: u.content,
                            date: new Date(u.activityDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
                            videoUrl: u.videoUrl
                        })),
                        totalAmens: data.totalAmens || 0,
                        categoryDetail: data.categoryDetail,
                        isLive: data.isLive,
                        liveEndsAt: data.liveEndsAt,
                        liveMediaUrl: data.liveMediaUrl ? (data.liveMediaUrl.startsWith('http') ? data.liveMediaUrl : `http://localhost:3001${data.liveMediaUrl}`) : null,
                        rawCurrent: current,
                        rawTarget: target,
                        hasDeadline: !!data.deadline,
                        category: data.category,
                        tags: data.tags,
                        location: data.location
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

    useEffect(() => {
        const handleAmenUpdate = ({ donationId, amenCount }: { donationId: string, amenCount: number }) => {
            setCampaign(prev => {
                if (!prev) return prev;
                return {
                    ...prev,
                    prayers: prev.prayers.map(p =>
                        p.id === donationId ? { ...p, amenCount } : p
                    )
                };
            });
        };

        socket.on('amenUpdate', handleAmenUpdate);

        return () => {
            socket.off('amenUpdate', handleAmenUpdate);
        };
    }, []);

    useEffect(() => {
        if (!loading && campaign) {
            const isTargetReached = campaign.rawCurrent >= campaign.rawTarget;
            const isExpired = campaign.hasDeadline && campaign.daysLeft <= 0 && !isTargetReached;

            if (isTargetReached || isExpired) {
                router.replace('/zakat');
                setTimeout(() => {
                    Swal.fire({
                        title: isTargetReached ? 'Target Tercapai' : 'Zakat Berakhir',
                        text: isTargetReached ? 'Program zakat ini telah mencapai target.' : 'Masa zakat untuk program ini telah berakhir.',
                        icon: isTargetReached ? 'success' : 'info'
                    });
                }, 100);
            }
        }
    }, [campaign, loading, router]);

    useEffect(() => {
        const statusParam = searchParams.get('status');
        const donIdParam = searchParams.get('donationId');
        if (statusParam === 'success' && donIdParam) {
            setInitialPaymentStatus('SUCCESS');
            setInitialDonationId(donIdParam);
            setIsPaymentModalOpen(true);
            triggerSuccessConfetti();
            const newUrl = window.location.pathname;
            window.history.replaceState({ ...window.history.state, as: newUrl, url: newUrl }, '', newUrl);
        }
    }, [searchParams]);

    const handleAmen = async (prayerId: string) => {
        const token = localStorage.getItem('token');
        if (!token) {
            Swal.fire({
                title: 'Login Diperlukan',
                text: 'Silakan login untuk mengaminkan doa.',
                icon: 'info',
                confirmButtonText: 'Login Sekarang',
                showCancelButton: true
            }).then((res) => {
                if (res.isConfirmed) router.push('/login');
            });
            return;
        }

        try {
            const res = await fetch(`http://localhost:3001/donations/${prayerId}/amen`, {
                method: 'PATCH',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (res.ok) {
                const response = await res.json();
                const actualData = response.data;

                if (actualData.action === 'added') {
                    setAmenedIds(prev => new Set([...prev, prayerId]));
                } else {
                    setAmenedIds(prev => {
                        const next = new Set(prev);
                        next.delete(prayerId);
                        return next;
                    });
                }

                if (campaign) {
                    setCampaign({
                        ...campaign,
                        prayers: campaign.prayers.map(p =>
                            p.id === prayerId ? { ...p, amenCount: actualData.amenCount } : p
                        )
                    });
                }
            } else if (res.status === 401) {
                Toast.fire({ icon: 'error', title: 'Sesi berakhir, silakan login kembali' });
            }
        } catch (error) {
            console.error("Failed to increment amen", error);
        }
    };

    if (loading) {
        return (
            <div className={styles.main}>
                <Navbar />
                <SkeletonDetail />
                <Footer />
            </div>
        );
    }
    if (!campaign) return <div style={{ padding: 40, textAlign: 'center' }}>Program tidak ditemukan.</div>;

    const accentColor = '#10B981';
    const lightAccent = '#ECFDF5';

    return (
        <div className={styles.main}>
            <Navbar />

            <div className="container">
                <div className={styles.layout}>
                    <div className={styles.leftCol}>
                        <div className={styles.breadcrumbSection}>
                            <button className={styles.backBtn} onClick={() => router.back()}>
                                <ChevronLeft size={24} />
                            </button>
                            <span className={styles.tag}>ZAKAT</span>
                            {campaign.categoryDetail && <span className={styles.tag}>{campaign.categoryDetail}</span>}
                            {campaign.location && <span className={`${styles.tag} ${styles.locationTag}`}><MapPin size={12} style={{ flexShrink: 0 }} /> <span>{campaign.location}</span></span>}
                            {campaign.tags && campaign.tags.map(tag => (
                                <span key={tag} className={styles.tag} style={{ background: tag === 'Mendesak' ? '#ef4444' : '#10B981', color: 'white' }}>
                                    {tag.toUpperCase()}
                                </span>
                            ))}
                        </div>

                        <div className={styles.heroContent} style={{ position: 'relative', width: '100%', height: '480px', background: '#000', borderRadius: '20px', overflow: 'hidden' }}>
                            {(() => {
                                const slides = [
                                    ...(campaign.isLive && campaign.liveMediaUrl ? [{ type: 'video', url: campaign.liveMediaUrl }] : []),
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
                                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                {(() => {
                                                    const yId = getYoutubeId(slide.url);
                                                    if (yId) {
                                                        return (
                                                            <iframe width="100%" height="100%" src={`https://www.youtube.com/embed/${yId}`} frameBorder="0" allowFullScreen></iframe>
                                                        );
                                                    }
                                                    return <div style={{ color: 'white' }}>Video tidak tersedia</div>;
                                                })()}
                                            </div>
                                        ) : (
                                            <img src={slide.url} alt={campaign.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        )}
                                        {slides.length > 1 && (
                                            <>
                                                <button onClick={() => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length)} style={{ position: 'absolute', left: 10, top: '50%', background: 'rgba(255,255,255,0.8)', border: 'none', borderRadius: '50%', width: 40, height: 40, cursor: 'pointer', zIndex: 10 }}> <ChevronLeft size={24} /> </button>
                                                <button onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)} style={{ position: 'absolute', right: 10, top: '50%', background: 'rgba(255,255,255,0.8)', border: 'none', borderRadius: '50%', width: 40, height: 40, cursor: 'pointer', zIndex: 10 }}> <ChevronRight size={24} /> </button>
                                            </>
                                        )}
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
                        {/* Recent Update Section */}
                        <div style={{ background: 'white', padding: '24px', borderRadius: '12px', marginTop: '20px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', border: '1px solid #f0f0f0' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }}></div>
                                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#333' }}>Kabar Terbaru Program</h3>
                            </div>
                            {campaign.updates.length > 0 ? (
                                <div>
                                    <div style={{ paddingLeft: '18px', borderLeft: '2px solid #ECFDF5' }}>
                                        {campaign.updates.slice(0, 2).map((item, index) => (
                                            <div key={item.id} style={{ marginBottom: index === 0 ? '24px' : 0 }}>
                                                <div style={{ fontSize: '12px', color: '#999', marginBottom: '4px' }}>{item.date}</div>
                                                <h4 style={{ margin: '0 0 8px 0', fontSize: '15px', fontWeight: 600 }}>{item.title}</h4>
                                                <p className={styles.clamped} style={{ margin: 0, fontSize: '14px', color: '#555' }}>{item.content}</p>
                                            </div>
                                        ))}
                                    </div>
                                    <button
                                        onClick={() => { setActiveTab('kabar'); document.getElementById('tabs-section')?.scrollIntoView({ behavior: 'smooth' }); }}
                                        style={{ width: '100%', marginTop: '16px', padding: '10px', background: 'none', border: `1px solid ${accentColor}`, color: accentColor, borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}
                                    >
                                        Lihat Semua Kabar
                                    </button>
                                </div>
                            ) : (
                                <div style={{ textAlign: 'center', color: '#999', fontSize: '14px', padding: '20px' }}>Belum ada kabar terbaru.</div>
                            )}
                        </div>

                        <div className={styles.contentCard} style={{ marginTop: 20 }}>
                            <h2 className={styles.campaignName}>{campaign.title}</h2>
                            <div className={styles.price} style={{ color: accentColor }}>
                                {campaign.collected} <span className={styles.targetText}>terkumpul dari {campaign.target}</span>
                            </div>

                            <div className={styles.progressBar}>
                                <div className={styles.progressFill} style={{ width: `${campaign.percentage}%`, background: accentColor }}></div>
                            </div>

                            <div className={styles.statsRow}>
                                <span>{campaign.percentage}% tercapai</span>
                                <span>{campaign.daysLeft} hari lagi</span>
                            </div>

                            <div className={styles.actionButtons}>
                                <button className={styles.iconBtn} style={{ cursor: 'default' }}>
                                    <User size={22} color="#64748b" />
                                    <span>{campaign.donorCount} Muzakki</span>
                                </button>
                                <button className={`${styles.iconBtn} ${styles.iconBtnShare}`} onClick={() => setIsShareModalOpen(true)}>
                                    <Share2 size={22} color="#10B981" />
                                    <span style={{ color: '#10B981' }}>Bagikan</span>
                                </button>
                            </div>

                            <div className={styles.organizerBox}>
                                <div className={styles.orgInfo}>
                                    <Avatar name={campaign.organizer} src={campaign.organizerAvatar} size={44} />
                                    <div>
                                        <div className={styles.orgName}>{campaign.organizer}</div>
                                        <div className={styles.orgStatus}>Lembaga Terverifikasi</div>
                                    </div>
                                </div>
                                <div className={styles.organizerActions}>
                                    <button className={styles.detailBtn} onClick={() => setIsUsageModalOpen(true)}>Rincian Penyaluran</button>
                                    {campaign.organizerPhone && (
                                        <a
                                            href={`https://wa.me/${campaign.organizerPhone.startsWith('0') ? '62' + campaign.organizerPhone.slice(1) : campaign.organizerPhone}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className={styles.contactBtn}
                                        >
                                            <Phone size={14} /> Hubungi Lembaga
                                        </a>
                                    )}
                                </div>
                            </div>

                            <div id="tabs-section" className={styles.tabs}>
                                <div className={`${styles.tab} ${activeTab === 'cerita' ? styles.activeTab : ''}`} onClick={() => setActiveTab('cerita')}>Cerita</div>
                                <div className={`${styles.tab} ${activeTab === 'kabar' ? styles.activeTab : ''}`} onClick={() => setActiveTab('kabar')}>Kabar Terbaru</div>
                                <div className={`${styles.tab} ${activeTab === 'doa' ? styles.activeTab : ''}`} onClick={() => setActiveTab('doa')}>Doa ({campaign.prayers.length})</div>
                                <div className={`${styles.tab} ${activeTab === 'donasi' ? styles.activeTab : ''}`} onClick={() => setActiveTab('donasi')}>Muzakki ({campaign.donorCount})</div>
                            </div>

                            {activeTab === 'cerita' && (
                                <div className={styles.storySection}>
                                    <p className={`${styles.storyContent} ${!isStoryExpanded ? styles.clamped : ''}`}>{campaign.description}</p>
                                    <button style={{ background: 'none', border: 'none', color: accentColor, fontWeight: 700, cursor: 'pointer' }} onClick={() => setIsStoryExpanded(!isStoryExpanded)}>
                                        {isStoryExpanded ? 'Sembunyikan' : 'Baca selengkapnya'}
                                    </button>
                                </div>
                            )}

                            {activeTab === 'kabar' && (
                                <div className={styles.updatesSection}>
                                    {campaign.updates.length > 0 ? (
                                        <div className={styles.accordion}>
                                            {campaign.updates.map((update, idx) => {
                                                const isOpen = openUpdateId === update.id || (idx === 0 && openUpdateId === null);
                                                return (
                                                    <div key={update.id} className={styles.accordionItem}>
                                                        <button className={styles.accordionTrigger} onClick={() => setOpenUpdateId(openUpdateId === update.id ? 'none' : update.id)}>
                                                            <div style={{ display: 'flex', alignItems: 'center' }}>
                                                                <span className={styles.accordionDate}>{update.date}</span>
                                                                <span className={styles.accordionTitle}>{update.title}</span>
                                                            </div>
                                                            <ChevronDown size={18} className={`${styles.accordionChevron} ${isOpen ? styles.accordionChevronActive : ''}`} />
                                                        </button>
                                                        <div className={`${styles.accordionContentWrapper} ${isOpen ? styles.accordionContentWrapperOpen : ''}`}>
                                                            <div className={styles.accordionContent}>
                                                                <p>{update.content}</p>
                                                                {update.videoUrl && (
                                                                    <div style={{ marginTop: 10 }}>
                                                                        <a href={update.videoUrl} target="_blank" rel="noreferrer" style={{ color: accentColor, fontWeight: 600 }}>Tonton Video Laporan</a>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className={styles.emptyState}>Belum ada kabar terbaru.</div>
                                    )}
                                </div>
                            )}

                            {activeTab === 'doa' && (
                                <div className={styles.donorSection}>
                                    {campaign.prayers.length > 0 ? campaign.prayers.map((p, i) => (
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
                                            <p style={{ fontSize: 13, color: '#444', marginBottom: 15 }}>"{p.content}"</p>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                <button
                                                    className={`${styles.aminBtn} ${amenedIds.has(p.id) ? styles.aminBtnActive : ''}`}
                                                    onClick={() => handleAmen(p.id)}
                                                >
                                                    <span className={styles.handsIcon}>{amenedIds.has(p.id)}</span> {amenedIds.has(p.id) ? 'Amin Terkirim' : 'Aminkan'}
                                                </button>
                                                {p.amenCount > 0 && (
                                                    <div className={styles.amenBadge}>
                                                        <Heart size={12} fill="#10B981" color="#10B981" />
                                                        <span>{p.amenCount}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )) : (
                                        <div className={styles.emptyState}>Belum ada doa.</div>
                                    )}
                                </div>
                            )}

                            {activeTab === 'donasi' && (
                                <div className={styles.donorSection}>
                                    <div className={styles.donorList}>
                                        {campaign.donors.length > 0 ? campaign.donors.slice(0, showAllDonors ? campaign.donors.length : 5).map((d, i) => (
                                            <div key={i} className={styles.donorItem} style={{ display: 'flex', gap: 15, padding: '15px 0', borderBottom: '1px solid #f9f9f9' }}>
                                                <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                    <User size={20} color="#ccc" />
                                                </div>
                                                <div style={{ flex: 1 }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                        <span className={styles.donorName}>{d.name}</span>
                                                        <span style={{ fontSize: 11, color: '#999' }}>{d.time}</span>
                                                    </div>
                                                    <div className={styles.donorAmount}>Menunaikan Zakat: <span style={{ color: '#333' }}>{d.amount}</span></div>
                                                </div>
                                            </div>
                                        )) : <div className={styles.emptyState}>Belum ada muzakki.</div>}
                                    </div>
                                    {campaign.donors.length > 5 && (
                                        <button
                                            onClick={() => setShowAllDonors(!showAllDonors)}
                                            style={{ width: '100%', padding: '12px', background: 'none', border: `1px solid ${accentColor}`, color: accentColor, borderRadius: 8, fontWeight: 700, marginTop: 20 }}>
                                            {showAllDonors ? 'Lebih Sedikit Muzakki' : 'Lihat Semua Muzakki'}
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    <aside className={styles.stickySidebar}>
                        <div className={styles.donationSidebar}>
                            <h3 className={styles.sidebarTitle}>Zakat Sekarang</h3>
                            <p style={{ fontSize: 12, color: '#666', marginBottom: 20 }}>Tunaikan kewajiban zakat Anda dengan mudah.</p>
                            <div className={styles.amountGrid}>
                                {[100000, 250000, 500000, 1000000].map(amt => (
                                    <div key={amt} className={`${styles.amountChip} ${donationAmount === amt ? styles.selectedChip : ''}`} onClick={() => setDonationAmount(amt)}>
                                        Rp {amt.toLocaleString('id-ID')}
                                    </div>
                                ))}
                            </div>
                            <input
                                type="text"
                                placeholder="Nominal Zakat Lain"
                                className={styles.customInput}
                                value={donationAmount ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(donationAmount) : ''}
                                onChange={(e) => {
                                    const val = e.target.value.replace(/[^0-9]/g, '');
                                    setDonationAmount(val ? parseInt(val) : 0);
                                }}
                            />
                            <button className={styles.donateSubmitBtn} onClick={() => setIsPaymentModalOpen(true)}>Bayar Zakat Sekarang</button>
                            <button className={styles.shareSubmitBtn} onClick={() => setIsShareModalOpen(true)}>
                                <Share2 size={18} /> Ajak Orang Berzakat
                            </button>
                        </div>
                    </aside>
                </div>
            </div>

            <PaymentModal
                isOpen={isPaymentModalOpen}
                onClose={() => setIsPaymentModalOpen(false)}
                campaignId={campaign.id}
                campaignTitle={campaign.title}
                prefilledAmount={donationAmount}
                campaignImage={campaign.image}
                initialStatus={initialPaymentStatus}
                initialDonationId={initialDonationId || undefined}
                isZakat={true}
            />
            <ShareModal
                isOpen={isShareModalOpen}
                onClose={() => setIsShareModalOpen(false)}
                campaignTitle={campaign.title}
                campaignId={campaign.id}
                collected={campaign.collected}
                target={campaign.target}
                campaignImage={campaign.image}
                isZakat={true}
            />
            <UsageDetailModal
                isOpen={isUsageModalOpen}
                onClose={() => setIsUsageModalOpen(false)}
                themeColor="emerald"
                isZakat={true}
                campaignId={campaign.id}
            />

            <Footer />
        </div>
    );
}
