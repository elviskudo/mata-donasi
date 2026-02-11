"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react';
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
    liveEndDate?: string;
    liveMediaUrl?: string; // Optional, maybe used for preview?
    _count?: {
        donations: number;
        updates: number;
    };
    totalAmens: number;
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
        if (currentIndex + itemsPerPage < campaigns.length) {
            setCurrentIndex(prev => prev + 1);
        } else {
            setCurrentIndex(0); // Loop back to start
        }
    };

    const prevSlide = () => {
        if (currentIndex > 0) {
            setCurrentIndex(prev => prev - 1);
        } else {
            setCurrentIndex(Math.max(0, campaigns.length - itemsPerPage)); // Loop to end
        }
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
    if (campaigns.length === 0) {
        return <div className="container" style={{ padding: '40px 0', textAlign: 'center' }}>Belum ada kampanye aktif.</div>;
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
                        {campaigns.slice(currentIndex, currentIndex + itemsPerPage).map((camp) => {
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

                            // Check if Live Report is Active
                            const isLiveActive = camp.isLive && camp.liveEndDate && new Date() < new Date(camp.liveEndDate);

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

                                            <div className={styles.tagWrapper}>
                                                {camp.categoryDetail && (
                                                    <span className={styles.categoryTag}>
                                                        {camp.categoryDetail}
                                                    </span>
                                                )}

                                                {(isLiveActive || (camp._count?.updates ?? 0) > 0) && (
                                                    <span className={styles.liveBadge} style={isLiveActive ? { background: '#ef4444', animation: 'pulse 2s infinite' } : {}}>
                                                        <span className={styles.liveDot}></span>
                                                        {isLiveActive ? 'LIVE REPORT' : 'UPDATES'}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className={styles.content}>
                                            <h3 className={styles.cardTitle}>{camp.title}</h3>

                                            <div className={styles.progressLabel}>
                                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                                                    <span className={styles.amount}>{formatCurrency(current)}</span>
                                                    <span style={{ fontSize: 12, color: '#666' }}>Terkumpul</span>
                                                </div>
                                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                                                    <span style={{ fontSize: 12, color: '#666' }}>Sisa</span>
                                                    <span className={styles.days}>{daysLeft} hari lagi</span>
                                                </div>
                                            </div>

                                            <div className={styles.progressBar}>
                                                <div className={styles.progressFill} style={{ width: `${percentage}%` }}></div>
                                            </div>

                                            <div className={styles.separator}></div>

                                            <p className={styles.descriptionText}>
                                                {camp.description}
                                            </p>

                                            <div className={styles.footer}>
                                                <div className={styles.donors}>
                                                    <span style={{ fontWeight: 700, color: '#1a1a1a', fontSize: 14 }}>{camp._count?.donations || 0}</span>
                                                    <span style={{ fontSize: 12 }}> orang Mendonasikan</span>
                                                </div>
                                                <div className={styles.avatars}>
                                                    <div className={styles.avatar} style={{ zIndex: 3 }}></div>
                                                    <div className={styles.avatar} style={{ zIndex: 2, marginLeft: -8 }}></div>
                                                    <div className={styles.avatar} style={{ zIndex: 1, marginLeft: -8 }}></div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>

                    <button onClick={nextSlide} className={`${styles.navButton} ${styles.nextButton}`}><ChevronRight size={24} /></button>
                </div>

                <div className={styles.dots}>
                    {Array.from({ length: Math.ceil((campaigns.length - itemsPerPage) + 1) }).map((_, idx) => (
                        <div
                            key={idx}
                            className={idx === currentIndex ? styles.dotActive : styles.dot}
                            onClick={() => setCurrentIndex(idx)}
                            style={{ cursor: 'pointer' }}
                        ></div>
                    ))}
                </div>
            </div>
        </section>
    );
}
