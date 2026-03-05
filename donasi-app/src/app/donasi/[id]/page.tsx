'use client';

import {
    Share2,
    Heart,
    User,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    Video,
    VideoOff,
    AlertCircle,
    Calendar,
    ArrowRight,
    MapPin,
    AlertTriangle,
    Volume2,
    Check,
    Lock,
    Phone
} from 'lucide-react';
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
import styles from './detail.module.css';
import Avatar from '@/components/Avatar';
import { socket } from '@/utils/socket';

import { useState, useEffect } from 'react';
import React from 'react';

export default function DonationDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = React.use(params);
    const router = useRouter();
    const [activeTab, setActiveTab] = useState('cerita');
    const [isUsageModalOpen, setIsUsageModalOpen] = useState(false);
    const [isActionModalOpen, setIsActionModalOpen] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [isShareModalOpen, setIsShareModalOpen] = useState(false);
    const [donationAmount, setDonationAmount] = useState<number>(0);
    const [user, setUser] = useState<any>(null);
    const [donorName, setDonorName] = useState('');
    const [isStoryExpanded, setIsStoryExpanded] = useState(false);
    const [prayerMessage, setPrayerMessage] = useState('');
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
                    // data is expected to be an array of strings (donation IDs)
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

    interface Disbursement {
        id: string;
        amount: number;
        purpose: string;
        status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
        createdAt: string;
        adminNotes?: string;
    }

    interface CampaignDetail {
        id: string;
        title: string;
        image: string; // Internal helper for UI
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
        disbursements: Disbursement[];
        totalAmens: number;
        categoryDetail?: string;
        category: string;
        tags?: string[];
        location?: string;
        isLive?: boolean;
        liveEndsAt?: string;
        liveMediaUrl?: string; // URL from DB (file or stream)
        rawCurrent: number;
        rawTarget: number;
        hasDeadline: boolean;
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

                    const disbRes = await fetch(`http://localhost:3001/disbursements/campaign/${id}`);
                    const disbursements = disbRes.ok ? (await disbRes.json()).data || [] : [];

                    setCampaign({
                        id: data.id,
                        title: data.title,
                        image: imageUrl,
                        organizer: data.author?.name || "Umat (Default)",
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
                            name: d.isAnonymous ? "Hamba Allah" : (d.user?.name || d.guestName || "Orang Baik"),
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
                        disbursements: disbursements,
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

        const handleDisbursementUpdate = ({ campaignId }: { campaignId: string }) => {
            if (campaignId === id) {
                fetchCampaign();
            }
        };
        socket.on('disbursementUpdate', handleDisbursementUpdate);

        if (id) {
            fetchCampaign();
        }

        return () => {
            socket.off('disbursementUpdate', handleDisbursementUpdate);
        };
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

            if (isTargetReached) {
                router.replace('/donasi');
                setTimeout(() => {
                    Swal.fire({
                        title: 'Target Tercapai',
                        text: 'Kampanye ini telah mencapai target dan sudah ditutup untuk donasi baru. Terima kasih!',
                        icon: 'success'
                    });
                }, 100);
            } else if (isExpired) {
                router.replace('/donasi');
                setTimeout(() => {
                    Swal.fire({
                        title: 'Donasi Berakhir',
                        text: 'Masa donasi untuk kampanye ini telah berakhir sebelum target terpenuhi. Terima kasih atas perhatiannya!',
                        icon: 'info'
                    });
                }, 100);
            }
        }
    }, [campaign, loading, router]);

    // Detect Payment Success from QRIS scan or Midtrans Redirect
    useEffect(() => {
        const statusParam = searchParams.get('status');
        const donIdParam = searchParams.get('donationId');
        const amountParam = searchParams.get('amount');

        // Midtrans callback params:
        const orderId = searchParams.get('order_id');
        const transactionStatus = searchParams.get('transaction_status');

        const syncMidtransAndShowModal = async (oId: string) => {
            if (oId) {
                try {
                    await fetch(`http://localhost:3001/donations/sync-midtrans/${oId}`);
                } catch (e) {
                    console.error("Gagal sinkronisasi midtrans", e);
                }
            }

            setInitialPaymentStatus('SUCCESS');
            setInitialDonationId(donIdParam || oId);

            if (amountParam) {
                setDonationAmount(Number(amountParam));
            }

            setIsPaymentModalOpen(true);
            triggerSuccessConfetti();

            // Clear params from URL without refreshing
            const newUrl = window.location.pathname;
            window.history.replaceState({ ...window.history.state, as: newUrl, url: newUrl }, '', newUrl);
        };

        if (
            (statusParam === 'success' && donIdParam) ||
            (orderId && (transactionStatus === 'settlement' || transactionStatus === 'capture' || transactionStatus === 'pending'))
        ) {
            syncMidtransAndShowModal(orderId || donIdParam || '');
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
                const actualData = response.data; // Handles the TransformInterceptor wrapper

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
            } else {
                const data = await res.json();
                Swal.fire('Info', data.message || 'Gagal mengaminkan doa.', 'info');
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
    if (!campaign) return <div style={{ padding: 40, textAlign: 'center' }}>Kampanye tidak ditemukan.</div>;

    // Dynamic Badge Logic
    const getBadge = () => {
        if (!campaign.isLive || !campaign.liveEndsAt) return null;

        const now = new Date();
        const endsAt = new Date(campaign.liveEndsAt);
        if (now > endsAt) return null;

        const startedAt = new Date(endsAt.getTime() - 7 * 24 * 60 * 60 * 1000);
        const diffMs = now.getTime() - startedAt.getTime();
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffDays <= 3) {
            return { text: 'LIVE REPORT', color: '#ef4444' };
        } else if (diffDays <= 7) {
            return { text: 'URGENT UPDATE', color: '#f59e0b' };
        }
        return null;
    };

    const badge = getBadge();
    const accentColor = '#f59e0b'; // Orange for Donasi
    const lightAccent = '#FFF8E1'; // Light Amber for Donasi
    const secondaryColor = '#f59e0b';
    const isZakat = false; // This page is now exclusively for Donasi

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
                            {campaign.location && <span className={`${styles.tag} ${styles.locationTag}`}><MapPin size={12} style={{ flexShrink: 0 }} /> <span>{campaign.location}</span></span>}
                            {campaign.tags && campaign.tags.map(tag => (
                                <span key={tag} className={styles.tag} style={{ background: tag === 'Mendesak' ? '#ef4444' : '#6366f1', color: 'white' }}>
                                    {tag.toUpperCase()}
                                </span>
                            ))}
                            {badge && <span className={styles.tag} style={{ background: badge.color, color: 'white', fontWeight: 'bold' }}>{badge.text}</span>}
                        </div>

                        {/* Hero Section */}
                        <div className={styles.heroContent} style={{ position: 'relative', width: '100%', height: '480px', background: '#000', borderRadius: '20px', overflow: 'hidden' }}>
                            {/* Slider Logic */}
                            {(() => {
                                const slides = [
                                    ...(badge && campaign.liveMediaUrl ? [{ type: 'video', url: campaign.liveMediaUrl }] : []),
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
                                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#111' }}>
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
                                                        return (
                                                            <div style={{
                                                                width: '100%',
                                                                height: '100%',
                                                                display: 'flex',
                                                                flexDirection: 'column',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                background: 'linear-gradient(135deg, #1f2937 0%, #111827 100%)',
                                                                color: 'white',
                                                                padding: '24px',
                                                                textAlign: 'center',
                                                                position: 'relative'
                                                            }}>
                                                                <div style={{
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    gap: '8px',
                                                                    background: '#ef4444',
                                                                    padding: '6px 16px',
                                                                    borderRadius: '20px',
                                                                    fontSize: '11px',
                                                                    fontWeight: 800,
                                                                    marginBottom: '24px',
                                                                    boxShadow: '0 0 20px rgba(239, 68, 68, 0.4)',
                                                                    letterSpacing: '0.5px'
                                                                }}>
                                                                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'white' }}></div>
                                                                    LIVE UPDATE
                                                                </div>
                                                                <div style={{ marginBottom: '24px', opacity: 0.3 }}>
                                                                    <VideoOff size={64} />
                                                                </div>
                                                                <h2 style={{ fontSize: '22px', fontWeight: 800, marginBottom: '12px', letterSpacing: '-0.5px', color: 'black' }}>Laporan Belum Tersedia</h2>
                                                                <p style={{ maxWidth: '340px', fontSize: '13px', color: '#9ca3af', lineHeight: 1.6 }}>
                                                                    Admin menandai laporan langsung untuk hari ini. Namun, tautan YouTube belum diperbarui.
                                                                </p>
                                                                <div style={{ display: 'flex', gap: '8px', marginTop: '32px' }}>
                                                                    <div
                                                                        onClick={() => setActiveTab('kabar')}
                                                                        style={{ padding: '8px 16px', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', fontSize: '11px', border: '1px solid rgba(255,255,255,0.1)', fontWeight: 600, cursor: 'pointer' }}>
                                                                        Cek Kabar Terbaru
                                                                    </div>
                                                                    <div style={{ padding: '8px 16px', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', fontSize: '11px', border: '1px solid rgba(255,255,255,0.1)', fontWeight: 600, cursor: 'pointer' }}>
                                                                        Tunggu Update
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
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
                                        {campaign.updates.slice(0, 3).map((item, index, arr) => (
                                            <div key={item.id} style={{ marginBottom: index === arr.length - 1 ? 0 : '24px', position: 'relative' }}>
                                                {/* Connecting dot for previous items (visual connector) */}
                                                <div style={{ position: 'absolute', left: '-25px', top: '0', width: '12px', height: '12px', borderRadius: '50%', background: index === 0 ? '#ef4444' : '#e5e7eb', border: '2px solid white' }}></div>

                                                <div style={{ fontSize: '12px', color: '#999', marginBottom: '4px', fontWeight: 500 }}>{item.date}</div>
                                                <h4 style={{ margin: '0 0 8px 0', fontSize: '15px', fontWeight: 600, color: '#111' }}>{item.title}</h4>
                                                <p className={styles.clamped} style={{ margin: 0, fontSize: '14px', color: '#555', lineHeight: '1.6', WebkitLineClamp: 3 }}>{item.content}</p>

                                                {item.videoUrl && (
                                                    <div style={{ marginTop: '12px', borderRadius: '8px', overflow: 'hidden' }}>
                                                        {(() => {
                                                            const url = item.videoUrl || '';
                                                            const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
                                                            const match = url.match(regExp);
                                                            const yId = (match && match[2].length === 11) ? match[2] : null;

                                                            if (yId) {
                                                                return (
                                                                    <iframe
                                                                        width="100%"
                                                                        height="200"
                                                                        src={`https://www.youtube.com/embed/${yId}`}
                                                                        frameBorder="0"
                                                                        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                                                                        allowFullScreen
                                                                        style={{ borderRadius: '8px' }}
                                                                    />
                                                                );
                                                            }
                                                            return <a href={url} target="_blank" rel="noreferrer" style={{ color: '#f59e0b', textDecoration: 'underline', fontSize: '14px' }}>Tonton Video Laporan</a>;
                                                        })()}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                    <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px dashed #eee', textAlign: 'center' }}>
                                        <button
                                            onClick={() => { setActiveTab('kabar'); document.getElementById('tabs-section')?.scrollIntoView({ behavior: 'smooth' }); }}
                                            style={{ background: 'none', border: 'none', color: accentColor, fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                                        >
                                            Lihat Semua Kabar →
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
                                    <span>{campaign.donorCount} Donasi</span>
                                </button>
                                <button
                                    className={`${styles.iconBtn} ${styles.iconBtnShare}`}
                                    onClick={() => setIsShareModalOpen(true)}
                                >
                                    <Share2 size={22} />
                                    <span>Bagikan</span>
                                </button>
                            </div>

                            {/* Organizer */}
                            <div className={styles.organizerSection}>
                                <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Informasi Penggalangan Dana</h3>
                                <div className={styles.organizerBox}>
                                    <div className={styles.orgInfo}>
                                        <Avatar
                                            name={campaign.organizer}
                                            src={campaign.organizerAvatar}
                                            size={44}
                                        />
                                        <div>
                                            <div className={styles.orgName}>{campaign.organizer}</div>
                                            <div className={styles.orgStatus}>
                                                {campaign.organizerRole === 'ADMIN' ? 'Admin MataDonasi' : 'Identitas terverifikasi'}
                                            </div>
                                        </div>
                                    </div>
                                    <div className={styles.organizerActions}>
                                        <button className={styles.detailBtn} onClick={() => setIsUsageModalOpen(true)}>Rincian penggunaan dana</button>
                                        {campaign.organizerPhone && (
                                            <a
                                                href={`https://wa.me/${campaign.organizerPhone.startsWith('0') ? '62' + campaign.organizerPhone.slice(1) : campaign.organizerPhone}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className={styles.contactBtn}
                                            >
                                                <Phone size={14} /> Hubungi Penggalang
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Tabs */}
                            <div id="tabs-section" className={styles.tabs}>
                                <div className={`${styles.tab} ${activeTab === 'cerita' ? styles.activeTab : ''}`} onClick={() => setActiveTab('cerita')}>Cerita</div>
                                <div className={`${styles.tab} ${activeTab === 'kabar' ? styles.activeTab : ''}`} onClick={() => setActiveTab('kabar')}>Kabar Terbaru</div>
                                <div className={`${styles.tab} ${activeTab === 'pencairan' ? styles.activeTab : ''}`} onClick={() => setActiveTab('pencairan')}>Pencairan Dana</div>
                                <div className={`${styles.tab} ${activeTab === 'doa' ? styles.activeTab : ''}`} onClick={() => setActiveTab('doa')}>Doa-doa ({campaign.prayers.length})</div>
                                <div className={`${styles.tab} ${activeTab === 'donasi' ? styles.activeTab : ''}`} onClick={() => setActiveTab('donasi')}>Donasi ({campaign.donorCount})</div>
                            </div>

                            {/* Story Section */}
                            {activeTab === 'cerita' && (
                                <div className={styles.storySection}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                                        <h3 className={styles.storyTitle}>Cerita Penggalangan Dana</h3>
                                        <span style={{ fontSize: 12, color: '#999' }}>{new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                    </div>
                                    <p className={`${styles.storyContent} ${!isStoryExpanded ? styles.clamped : ''}`}>{campaign.description}</p>
                                    <button
                                        style={{ background: 'none', border: 'none', color: accentColor, fontWeight: 700, fontSize: 14, cursor: 'pointer', marginTop: 10 }}
                                        onClick={() => setIsStoryExpanded(!isStoryExpanded)}
                                    >
                                        {isStoryExpanded ? 'Sembunyikan' : 'Baca selengkapnya'}
                                    </button>
                                </div>
                            )}

                            {/* Live Report / Updates Section */}
                            {activeTab === 'kabar' && (
                                <div className={styles.updatesSection}>
                                    <h3 className={styles.storyTitle}>Kabar Terbaru</h3>
                                    {campaign.updates.length > 0 ? (
                                        <div className={styles.accordion}>
                                            {campaign.updates.map((update, idx) => {
                                                const isOpen = openUpdateId === update.id || (idx === 0 && openUpdateId === null);
                                                return (
                                                    <div key={update.id} className={styles.accordionItem}>
                                                        <button
                                                            className={styles.accordionTrigger}
                                                            onClick={() => setOpenUpdateId(openUpdateId === update.id ? 'none' : update.id)}
                                                        >
                                                            <div style={{ display: 'flex', alignItems: 'center' }}>
                                                                <span className={styles.accordionDate}>{update.date}</span>
                                                                <span className={styles.accordionTitle}>{update.title}</span>
                                                            </div>
                                                            <ChevronDown
                                                                size={18}
                                                                className={`${styles.accordionChevron} ${isOpen ? styles.accordionChevronActive : ''}`}
                                                            />
                                                        </button>
                                                        <div className={`${styles.accordionContentWrapper} ${isOpen ? styles.accordionContentWrapperOpen : ''}`}>
                                                            <div className={styles.accordionContent}>
                                                                <p style={{ margin: '0 0 16px 0' }}>{update.content}</p>
                                                                {update.videoUrl && (
                                                                    <div style={{ marginTop: '10px' }}>
                                                                        {(() => {
                                                                            const url = update.videoUrl || '';
                                                                            const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
                                                                            const match = url.match(regExp);
                                                                            const yId = (match && match[2].length === 11) ? match[2] : null;
                                                                            return yId ? (
                                                                                <div style={{ position: 'relative', width: '100%', paddingBottom: '56.25%', height: 0, borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                                                                                    <iframe style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} src={`https://www.youtube.com/embed/${yId}`} frameBorder="0" allowFullScreen />
                                                                                </div>
                                                                            ) : (
                                                                                <a href={url} target="_blank" rel="noreferrer" style={{ color: accentColor, textDecoration: 'underline', fontWeight: 600 }}>Tonton Video Laporan</a>
                                                                            );
                                                                        })()}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className={styles.emptyState}>Belum ada kabar terbaru dari penggalang dana ini.</div>
                                    )}
                                </div>
                            )}

                            {/* Fund Usage / Disbursement Tab */}
                            {activeTab === 'pencairan' && (
                                <div className={styles.updatesSection}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                                        <h3 className={styles.storyTitle}>Riwayat Pencairan Dana</h3>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#10B981', fontWeight: 700 }}>
                                            <div className={styles.livePulse}></div> LIVE REAL-TIME
                                        </div>
                                    </div>

                                    {campaign.disbursements.length > 0 ? (
                                        <div className={styles.disbursementList}>
                                            {campaign.disbursements.map((item) => (
                                                <div key={item.id} style={{
                                                    background: '#FAFAFA',
                                                    borderRadius: '12px',
                                                    padding: '16px',
                                                    marginBottom: '16px',
                                                    borderLeft: `4px solid ${item.status === 'COMPLETED' ? '#10B981' : item.status === 'REJECTED' ? '#EF4444' : '#F59E0B'}`
                                                }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                                                        <span style={{ fontSize: 12, fontWeight: 700, color: '#333' }}>
                                                            Pencairan senilai {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(item.amount)}
                                                        </span>
                                                        <span style={{
                                                            fontSize: 10,
                                                            padding: '2px 8px',
                                                            borderRadius: '12px',
                                                            background: item.status === 'COMPLETED' ? '#D1FAE5' : item.status === 'REJECTED' ? '#FEE2E2' : '#FEF3C7',
                                                            color: item.status === 'COMPLETED' ? '#065F46' : item.status === 'REJECTED' ? '#991B1B' : '#92400E',
                                                            fontWeight: 700
                                                        }}>
                                                            {item.status}
                                                        </span>
                                                    </div>
                                                    <p style={{ fontSize: 13, color: '#666', margin: '0 0 8px 0', lineHeight: 1.5 }}>{item.purpose}</p>
                                                    {item.adminNotes && (
                                                        <div style={{ background: 'white', padding: '8px 12px', borderRadius: 6, borderLeft: '2px solid #EEE', margin: '8px 0', fontSize: 12, fontStyle: 'italic', color: '#888' }}>
                                                            Catatan: {item.adminNotes}
                                                        </div>
                                                    )}
                                                    <div style={{ fontSize: 11, color: '#999', display: 'flex', alignItems: 'center', gap: 6, marginTop: 10 }}>
                                                        <Calendar size={12} />
                                                        {new Date(item.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })} WIB
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className={styles.emptyState}>Belum ada aktivitas pencairan dana untuk kampanye ini.</div>
                                    )}
                                </div>
                            )}

                            {/* Donors List */}
                            {activeTab === 'donasi' && (
                                <div className={styles.donorSection}>
                                    <h3 className={styles.storyTitle}>Donasi Terbaru</h3>
                                    <div className={styles.donorList}>
                                        {campaign.donors.length > 0 ? campaign.donors.slice(0, showAllDonors ? campaign.donors.length : 5).map((d, i) => (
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
                                    {campaign.donors.length > 5 && (
                                        <button
                                            onClick={() => setShowAllDonors(!showAllDonors)}
                                            style={{ width: '100%', padding: '12px', background: 'none', border: `1px solid ${accentColor}`, color: accentColor, borderRadius: 8, fontWeight: 700, marginTop: 20 }}>
                                            {showAllDonors ? 'Lebih Sedikit Donatur' : 'Lihat Semua Donatur'}
                                        </button>
                                    )}
                                </div>
                            )}

                            {/* Prayer Wall - Dedicated Tab */}
                            {activeTab === 'doa' && (
                                <div className={styles.donorSection}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                                        <h3 className={styles.storyTitle}>Doa-doa Orang Baik</h3>
                                        <span style={{ padding: '4px 12px', background: '#f5f5f5', borderRadius: 4, fontSize: 11, fontWeight: 700 }}>{campaign.prayers.length} Doa</span>
                                    </div>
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
                                            <p style={{ fontSize: 13, color: '#444', lineHeight: 1.6, marginBottom: 15 }}>"{p.content}"</p>
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                                                <button
                                                    className={`${styles.aminBtn} ${amenedIds.has(p.id) ? styles.aminBtnActive : ''}`}
                                                    onClick={() => handleAmen(p.id)}
                                                >
                                                    {amenedIds.has(p.id) ? 'Amin Terkirim' : 'Aminkan'}
                                                </button>
                                                {p.amenCount > 0 && (
                                                    <div className={styles.amenBadge}>
                                                        <Heart size={12} fill="#ef4444" color="#ef4444" />
                                                        <span>{p.amenCount}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )) : (
                                        <div className={styles.emptyState}>Belum ada doa yang dikirim.</div>
                                    )}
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
                                {[20000, 50000, 100000, 200000].map((amt) => {
                                    const remaining = campaign.rawTarget - campaign.rawCurrent;
                                    const isTooHigh = amt > remaining;
                                    return (
                                        <div
                                            key={amt}
                                            className={`${styles.amountChip} ${donationAmount === amt ? styles.selectedChip : ''}`}
                                            onClick={() => {
                                                if (isTooHigh) {
                                                    Swal.fire({
                                                        title: 'Nominal Terlalu Besar',
                                                        text: `Sisa target kampanye ini adalah Rp ${remaining.toLocaleString('id-ID')}. Pilih nominal lain atau isi manual.`,
                                                        icon: 'info'
                                                    });
                                                    return;
                                                }
                                                setDonationAmount(amt);
                                            }}
                                            style={{
                                                cursor: isTooHigh ? 'not-allowed' : 'pointer',
                                                background: donationAmount === amt ? lightAccent : isTooHigh ? '#f5f5f5' : 'white',
                                                borderColor: donationAmount === amt ? accentColor : '#eee',
                                                color: donationAmount === amt ? accentColor : isTooHigh ? '#ccc' : '#666',
                                                opacity: isTooHigh ? 0.6 : 1
                                            }}
                                        >
                                            Rp. {amt.toLocaleString('id-ID')}
                                        </div>
                                    );
                                })}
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
                                        let num = val ? parseInt(val) : 0;
                                        const remaining = campaign.rawTarget - campaign.rawCurrent;
                                        if (num > remaining) {
                                            num = remaining;
                                            Swal.fire({
                                                title: 'Mencapai Target',
                                                text: `Nominal disesuaikan ke Rp ${remaining.toLocaleString('id-ID')} agar tepat mencapai sisa target.`,
                                                icon: 'info',
                                                toast: true,
                                                position: 'top-end',
                                                timer: 3000,
                                                showConfirmButton: false
                                            });
                                        }
                                        setDonationAmount(num);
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
                                style={{ background: accentColor }}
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
                            <button
                                className={styles.shareSubmitBtn}
                                style={{ color: accentColor, borderColor: '#eee' }}
                                onClick={() => setIsShareModalOpen(true)}
                            >
                                <Share2 size={18} color={accentColor} /> Bagikan
                            </button>
                        </div>

                        <div className={styles.contactBox}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%' }}>
                                <Avatar
                                    name={campaign.organizer}
                                    src={campaign.organizerAvatar}
                                    size={48}
                                />
                                <div>
                                    <div className={styles.orgName}>{campaign.organizer}</div>
                                    <div style={{ fontSize: 12, color: '#999' }}>
                                        {campaign.organizerRole === 'ADMIN' ? 'Official Admin' : 'Penggalang Dana Terpercaya'}
                                    </div>
                                </div>
                            </div>
                            <button className={styles.contactBtn}>Hubungi Penggalang Dana</button>
                        </div>
                    </aside>

                </div>
            </div>

            <Footer />

            <DonationActionModal
                isOpen={isActionModalOpen}
                onClose={() => setIsActionModalOpen(false)}
                themeColor="amber"
                title="Donasi"
                onDonate={(amt, msg) => {
                    setDonationAmount(amt);
                    setPrayerMessage(msg);
                    setIsPaymentModalOpen(true);
                }}
                remainingAmount={campaign.rawTarget - campaign.rawCurrent}
            />

            <PaymentModal
                isOpen={isPaymentModalOpen}
                onClose={() => setIsPaymentModalOpen(false)}
                campaignId={campaign.id}
                prefilledAmount={donationAmount}
                campaignTitle={campaign.title}
                prayerMessage={prayerMessage}
                remainingAmount={campaign.rawTarget - campaign.rawCurrent}
                initialStatus={initialPaymentStatus}
                initialDonationId={initialDonationId}
                campaignImage={campaign.image}
            />

            <UsageDetailModal
                isOpen={isUsageModalOpen}
                onClose={() => setIsUsageModalOpen(false)}
                campaignId={campaign.id}
                themeColor="amber"
            />

            <ShareModal
                isOpen={isShareModalOpen}
                onClose={() => setIsShareModalOpen(false)}
                campaignTitle={campaign.title}
                campaignId={campaign.id}
                collected={campaign.collected}
                target={campaign.target}
                campaignImage={campaign.image}
            />
        </div>
    );
}
