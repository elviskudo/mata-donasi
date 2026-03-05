"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Clock, TrendingUp, Heart } from 'lucide-react';
import styles from './RealtimeCampaigns.module.css';

interface Campaign {
    id: string;
    title: string;
    description: string;
    currentAmount: string | number;
    targetAmount: string | number;
    imageUrl?: string;
    category: 'DONASI_UMUM' | 'ZAKAT' | 'GALANG_DANA';
    categoryDetail?: string;
    createdAt: string;
    deadline?: string;
    isLive?: boolean;
    liveEndsAt?: string;
    _count?: {
        donations: number;
    };
    totalAmens: number;
}

const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(amount));
};

const formatTimeAgo = (dateString: string) => {
    const diff = new Date().getTime() - new Date(dateString).getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 60) return `${minutes} menit lalu`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} jam lalu`;
    return `${Math.floor(hours / 24)} hari lalu`;
};

export default function RealtimeCampaigns() {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchCampaigns = async () => {
            try {
                const res = await fetch('http://localhost:3001/campaigns');
                if (res.ok) {
                    const response = await res.json();
                    if (response.success && Array.isArray(response.data)) {
                        // Sort by most recent updates or creation for "Realtime" feel
                        // Assuming the API returns mixed (Zakat + Donation)
                        const liveCampaigns = response.data.filter((c: Campaign) => {
                            if (!c.isLive || !c.liveEndsAt) return false;

                            const now = new Date();
                            const endsAt = new Date(c.liveEndsAt);
                            if (now > endsAt) return false;

                            const startedAt = new Date(endsAt.getTime() - 7 * 24 * 60 * 60 * 1000);
                            const diffMs = now.getTime() - startedAt.getTime();
                            const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                            if (diffDays > 7) return false;

                            const current = Number(c.currentAmount);
                            const target = Number(c.targetAmount);
                            const isReached = target > 0 && current >= target;

                            let isExpired = false;
                            if (c.deadline) {
                                const diffTime = new Date(c.deadline).getTime() - new Date().getTime();
                                if (diffTime <= 0) isExpired = true;
                            }

                            return !isReached && !isExpired;
                        });
                        const sorted = liveCampaigns.sort((a: Campaign, b: Campaign) =>
                            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                        );
                        setCampaigns(sorted);
                    }
                }
            } catch (error) {
                console.error("Failed to fetch campaigns", error);
            } finally {
                setLoading(false);
            }
        };

        // Poll every 30 seconds for "realtime" updates
        fetchCampaigns();
        const interval = setInterval(fetchCampaigns, 30000);
        return () => clearInterval(interval);
    }, []);

    if (loading) {
        return (
            <section className={styles.section}>
                <div className="container">
                    <div className={styles.header}>
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                                <div className={styles.pulseDot}></div>
                                <div className="skeleton" style={{ width: '250px', height: '28px' }}></div>
                            </div>
                            <div className="skeleton" style={{ width: '300px', height: '18px' }}></div>
                        </div>
                    </div>
                    <div className={styles.feedGrid} style={{ marginTop: '30px' }}>
                        {[1, 2, 3, 4].map(i => (
                            <div key={i} className={styles.card} style={{ pointerEvents: 'none' }}>
                                <div className="skeleton" style={{ width: '100%', height: '160px' }}></div>
                                <div className={styles.content}>
                                    <div className="skeleton" style={{ width: '40%', height: '14px', marginBottom: '10px' }}></div>
                                    <div className="skeleton" style={{ width: '90%', height: '20px', marginBottom: '15px' }}></div>
                                    <div className="skeleton" style={{ width: '100%', height: '6px', borderRadius: '3px', marginBottom: '10px' }}></div>
                                    <div className="skeleton" style={{ width: '60%', height: '16px' }}></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section className={styles.section}>
            <div className="container">
                <div className={styles.header}>
                    <div>
                        <h2 className={styles.title}>
                            <span className={styles.pulseDot}></span>
                            Live Campaign & Zakat
                        </h2>
                        <p className={styles.subtitle}>Update terkini dari seluruh aksi kebaikan</p>
                    </div>
                </div>

                <div className={styles.feedGrid}>
                    {campaigns.map((camp) => {
                        const current = Number(camp.currentAmount);
                        const target = Number(camp.targetAmount);
                        const percentage = target > 0 ? Math.min(100, (current / target) * 100) : 0;
                        const isZakat = camp.category === 'ZAKAT';

                        return (
                            <Link href={`/donasi/${camp.id}`} key={camp.id} className={styles.cardLink}>
                                <div className={`${styles.card} ${isZakat ? styles.zakatCard : ''}`}>
                                    <div className={styles.imageWrapper}>
                                        <img
                                            src={camp.imageUrl ? (camp.imageUrl.startsWith('http') ? camp.imageUrl : `http://localhost:3001${camp.imageUrl}`) : '/campaign.png'}
                                            alt={camp.title}
                                            className={styles.image}
                                            onError={(e) => e.currentTarget.src = '/campaign.png'}
                                        />
                                        <div className={styles.badges}>
                                            <span className={`${styles.badge} ${isZakat ? styles.badgeZakat : styles.badgeDonasi}`}>
                                                {isZakat ? 'ZAKAT' : 'DONASI'}
                                            </span>
                                            {camp.isLive && (
                                                <span className={styles.badgeLive}>LIVE</span>
                                            )}
                                        </div>
                                    </div>

                                    <div className={styles.content}>
                                        <div className={styles.meta}>
                                            <Clock size={14} className="mr-1" />
                                            <span>{formatTimeAgo(camp.createdAt)}</span>
                                            {camp.categoryDetail && (
                                                <>
                                                    <span className={styles.dot}>•</span>
                                                    <span>{camp.categoryDetail}</span>
                                                </>
                                            )}
                                        </div>

                                        <h3 className={styles.cardTitle}>{camp.title}</h3>

                                        <div className={styles.progressArea}>
                                            <div className={styles.progressBar}>
                                                <div
                                                    className={styles.progressFill}
                                                    style={{ width: `${percentage}%`, backgroundColor: isZakat ? '#10b981' : '#3b82f6' }}
                                                ></div>
                                            </div>
                                            <div className={styles.amounts}>
                                                <span className={styles.current}>{formatCurrency(current)}</span>
                                                {target > 0 && <span className={styles.target}>dari {formatCurrency(target)}</span>}
                                            </div>
                                        </div>

                                        <div className={styles.footer}>
                                            <div className={styles.donorCount}>
                                                <TrendingUp size={16} />
                                                <span>{camp._count?.donations || 0} orang berdonasi</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
