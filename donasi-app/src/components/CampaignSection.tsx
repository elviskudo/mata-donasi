"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Heart, MapPin } from 'lucide-react';
import styles from './CampaignSection.module.css';

interface Campaign {
    id: string;
    title: string;
    description: string;
    currentAmount: string | number;
    targetAmount: string | number;
    imageUrl?: string;
    categoryDetail?: string;
    createdAt: string;
    deadline?: string;
    isLive?: boolean;
    liveEndsAt?: string;
    liveMediaUrl?: string;
    _count?: {
        donations: number;
        updates: number;
    };
    totalAmens: number;
    category: string;
    tags?: string[];
    location?: string;
    author?: {
        name: string;
        avatarUrl?: string;
    };
    donorCount?: number;
}

// Helper to format currency
const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(Number(amount));
};


export default function CampaignSection() {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentIndex, setCurrentIndex] = useState(0);
    const itemsPerPage = 3;

    useEffect(() => {
        const fetchCampaigns = async () => {
            try {
                const res = await fetch('http://localhost:3001/campaigns');
                if (res.ok) {
                    const response = await res.json();
                    if (response.success && Array.isArray(response.data)) {
                        setCampaigns(response.data);
                    }
                }
            } catch (error) {
                console.error("Failed to fetch campaigns", error);
            } finally {
                setLoading(false);
            }
        };
        fetchCampaigns();
    }, []);

    const nextSlide = () => {
        setCurrentIndex(prev => (prev + 1) % 3);
    };

    const prevSlide = () => {
        setCurrentIndex(prev => (prev - 1 + 3) % 3);
    };

    const getSortedCampaigns = () => {
        return campaigns.filter(c => {
            const current = Number(c.currentAmount);
            const target = Number(c.targetAmount);
            const isReached = target > 0 && current >= target;

            let daysLeft = 999;
            if (c.deadline) {
                const diffTime = new Date(c.deadline).getTime() - new Date().getTime();
                daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            }
            const isExpired = c.deadline && daysLeft < 0;
            const isZakat = c.category === 'ZAKAT';

            return !isReached && !isExpired && !isZakat;
        }).sort((a, b) => {
            let daysA = 999, daysB = 999;
            if (a.deadline) daysA = Math.ceil((new Date(a.deadline).getTime() - new Date().getTime()) / (1000 * 3600 * 24));
            if (b.deadline) daysB = Math.ceil((new Date(b.deadline).getTime() - new Date().getTime()) / (1000 * 3600 * 24));

            // Priority 1: Closeness of deadline (Absolute Priority)
            if (daysA !== daysB) return daysA - daysB;

            // Priority 2: Progress (highest percentage first)
            const percA = Number(a.targetAmount) > 0 ? (Number(a.currentAmount) / Number(a.targetAmount)) * 100 : 0;
            const percB = Number(b.targetAmount) > 0 ? (Number(b.currentAmount) / Number(b.targetAmount)) * 100 : 0;

            return percB - percA;
        });
    };

    const activeCampaigns = getSortedCampaigns();

    // Limit to chunks of 3 for exactly 3 dots UX
    const getPageItems = (pageIdx: number) => {
        const start = pageIdx * itemsPerPage;
        return activeCampaigns.slice(start, start + itemsPerPage);
    };

    if (loading) {
        return (
            <section className={styles.section}>
                <div className="container">
                    <div className={styles.heading}>
                        <div className="skeleton" style={{ width: '200px', height: '32px', margin: '0 auto 8px' }}></div>
                        <div className="skeleton" style={{ width: '350px', height: '20px', margin: '0 auto' }}></div>
                    </div>
                    <div className={styles.grid} style={{ marginTop: '40px' }}>
                        {[1, 2, 3].map(i => (
                            <div key={i} className={styles.card} style={{ pointerEvents: 'none' }}>
                                <div className="skeleton" style={{ width: '100%', height: '200px' }}></div>
                                <div className={styles.content}>
                                    <div className="skeleton" style={{ width: '80%', height: '20px', marginBottom: '15px' }}></div>
                                    <div className="skeleton" style={{ width: '100%', height: '40px', marginBottom: '15px' }}></div>
                                    <div className="skeleton" style={{ width: '100%', height: '8px', borderRadius: '4px', marginBottom: '15px' }}></div>
                                    <div className="skeleton" style={{ width: '50%', height: '16px' }}></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        );
    }

    // Hide if no campaigns if desired, or show empty state
    if (activeCampaigns.length === 0) {
        return <div className="container" style={{ padding: '40px 0', textAlign: 'center' }}>Belum ada kampanye aktif yang mendesak.</div>;
    }

    return (
        <section className={styles.section}>
            <div className="container">
                <div className={styles.heading}>
                    <h2 className={styles.title}>Bantuan Segera</h2>
                    <p className={styles.subtitle}>Membutuhkan Pertolongan Anda Secepatnya</p>
                </div>

                <div className={styles.sliderWrapper}>
                    <button onClick={prevSlide} className={`${styles.navButton} ${styles.prevButton}`}><ChevronLeft size={24} /></button>

                    <div className={styles.grid}>
                        {(() => {
                            const pageItems = getPageItems(currentIndex);

                            if (pageItems.length === 0) {
                                return (
                                    <div style={{
                                        gridColumn: '1 / -1',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        padding: '60px 20px',
                                        background: '#f8fafc',
                                        borderRadius: 24,
                                        border: '2px dashed #cbd5e1',
                                        textAlign: 'center'
                                    }}>
                                        <div style={{ padding: 16, background: '#e2e8f0', borderRadius: '50%', marginBottom: 16 }}>
                                            <Heart size={32} color="#94a3b8" />
                                        </div>
                                        <h3 style={{ fontSize: 18, fontWeight: 700, color: '#1e293b', marginBottom: 8 }}>
                                            Lihat Lebih Banyak Program
                                        </h3>
                                        <p style={{ color: '#64748b', maxWidth: 400, marginBottom: 24, lineHeight: 1.5 }}>
                                            Masih banyak saudara kita yang membutuhkan uluran tangan Anda. Mari jelajahi program kebaikan lainnya.
                                        </p>
                                        <Link href="/donasi" style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 8,
                                            padding: '12px 28px',
                                            background: '#00BA88',
                                            color: 'white',
                                            fontWeight: 600,
                                            borderRadius: 99,
                                            textDecoration: 'none',
                                            transition: 'all 0.2s'
                                        }}>
                                            Lihat Semua Donasi <ChevronRight size={18} />
                                        </Link>
                                    </div>
                                );
                            }

                            return pageItems.map((camp) => {
                                const current = Number(camp.currentAmount);
                                const target = Number(camp.targetAmount);
                                const percentage = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;

                                let daysLeft = 0;
                                if (camp.deadline) {
                                    const diffTime = new Date(camp.deadline).getTime() - new Date().getTime();
                                    daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                                }
                                if (daysLeft < 0) daysLeft = 0;

                                const imageUrl = camp.imageUrl
                                    ? (camp.imageUrl.startsWith('http') ? camp.imageUrl : `http://localhost:3001${camp.imageUrl}`)
                                    : '/campaign.png';

                                // Dynamic Badge Logic
                                const getBadge = () => {
                                    if (!camp.isLive || !camp.liveEndsAt) return null;

                                    const now = new Date();
                                    const endsAt = new Date(camp.liveEndsAt);
                                    if (now > endsAt) return null;

                                    // Hitung sudah berapa lama sejak live dimulai (asumsi 7 hari dari endsAt)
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
                                const hasUpdates = (camp._count?.updates ?? 0) > 0;

                                return (
                                    <Link href={`/donasi/${camp.id}`} key={camp.id} className={styles.cardLink}>
                                        <div className={styles.card}>
                                            <div className={styles.imageContainer}>
                                                <img
                                                    src={imageUrl}
                                                    alt={camp.title}
                                                    className={styles.cardImage}
                                                    onError={(e) => e.currentTarget.src = '/campaign.png'}
                                                />

                                                <div className={styles.topBadges}>
                                                    {(daysLeft <= 3 || camp.tags?.includes('Mendesak')) && (
                                                        <span className={styles.urgentBadge}>
                                                            <div className={styles.urgentPulse}></div>
                                                            MENDESAK
                                                        </span>
                                                    )}
                                                    {badge && (
                                                        <span className={styles.liveBadge}>
                                                            <span className={styles.liveDot}></span>
                                                            {badge.text}
                                                        </span>
                                                    )}
                                                </div>

                                                <div className={styles.bottomBadges}>
                                                    {camp.categoryDetail && (
                                                        <span className={styles.categoryBadge}>
                                                            {camp.categoryDetail}
                                                        </span>
                                                    )}
                                                    {!camp.categoryDetail && camp.tags?.[0] && (
                                                        <span className={styles.categoryBadge}>
                                                            {camp.tags[0]}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className={styles.content}>
                                                <h3 className={styles.cardTitle}>{camp.title}</h3>

                                                <div className={styles.metaRow}>
                                                    {camp.location && (
                                                        <div className={styles.metaItem}>
                                                            <MapPin size={12} />
                                                            <span>{camp.location.split(',')[0]}</span>
                                                        </div>
                                                    )}
                                                    <div className={styles.metaItem}>
                                                        <span style={{ fontSize: 12 }}>Sisa {daysLeft} hari</span>
                                                    </div>
                                                </div>

                                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                                    <div style={{ width: 28, height: 28, borderRadius: '50%', overflow: 'hidden', backgroundColor: '#eee', flexShrink: 0 }}>
                                                        <img
                                                            src={camp.author?.avatarUrl || 'https://ui-avatars.com/api/?name=' + (camp.author?.name || 'User') + '&background=random'}
                                                            alt={camp.author?.name}
                                                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                            onError={(e) => e.currentTarget.src = 'https://ui-avatars.com/api/?name=' + (camp.author?.name || 'User') + '&background=random'}
                                                        />
                                                    </div>
                                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                        <span style={{ fontSize: 10, color: '#94a3b8' }}>Penggalang Dana</span>
                                                        <span style={{ fontSize: 12, fontWeight: 600, color: '#333', lineHeight: 1 }}>{camp.author?.name || 'Yayasan Kita Bisa'}</span>
                                                    </div>
                                                </div>

                                                <p style={{
                                                    fontSize: 13,
                                                    color: '#64748b',
                                                    lineHeight: 1.6,
                                                    display: '-webkit-box',
                                                    WebkitLineClamp: 3,
                                                    WebkitBoxOrient: 'vertical',
                                                    overflow: 'hidden',
                                                    margin: 0,
                                                    flex: 1
                                                }}>
                                                    {camp.description}
                                                </p>

                                                <div className={styles.progressSection}>
                                                    <div className={styles.progressBar}>
                                                        <div
                                                            className={styles.progressFill}
                                                            style={{ width: `${percentage}%` }}
                                                        ></div>
                                                    </div>

                                                    <div className={styles.statsRow}>
                                                        <div className={styles.statItem}>
                                                            <span className={styles.statLabel}>Terkumpul</span>
                                                            <span className={styles.statValue}>{formatCurrency(current)}</span>
                                                        </div>
                                                        <div className={styles.statItemRight}>
                                                            <span className={styles.statValue} style={{ color: '#10B981' }}>{percentage}%</span>
                                                        </div>
                                                    </div>

                                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, paddingTop: 12, borderTop: '1px solid #f8fafc' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                            <Heart size={14} style={{ fill: '#ef4444', color: '#ef4444' }} />
                                                            <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>
                                                                {camp.donorCount || 0} Orang berdonasi
                                                            </span>
                                                        </div>
                                                        <span style={{ fontSize: 13, fontWeight: 700, color: '#00BA88', display: 'flex', alignItems: 'center', gap: 4 }}>
                                                            Donasi <ChevronRight size={14} />
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </Link>
                                );
                            });
                        })()}
                    </div>

                    <button onClick={nextSlide} className={`${styles.navButton} ${styles.nextButton}`}><ChevronRight size={24} /></button>
                </div>

                <div className={styles.dots}>
                    {[0, 1, 2].map((idx) => (
                        <div
                            key={idx}
                            className={idx === currentIndex ? styles.dotActive : styles.dot}
                            onClick={() => setCurrentIndex(idx)}
                            style={{ cursor: 'pointer' }}
                        ></div>
                    ))}
                </div>
            </div>
        </section >
    );
}
