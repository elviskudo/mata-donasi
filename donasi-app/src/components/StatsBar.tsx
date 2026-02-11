'use client';

import { useState, useEffect, useRef } from 'react';
import { Users, Heart, Wallet, Calendar, PieChart, Activity } from 'lucide-react';
import styles from './StatsBar.module.css';

// Custom Hook for counting animation
function useCountUp(end: number, duration: number = 2000, start: number = 0) {
    const [count, setCount] = useState(start);
    const countRef = useRef(start);

    useEffect(() => {
        let startTime: number | null = null;
        const startValue = countRef.current;

        const step = (timestamp: number) => {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / duration, 1);
            const value = Math.floor(progress * (end - startValue) + startValue);
            setCount(value);
            countRef.current = value;

            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };

        window.requestAnimationFrame(step);
    }, [end, duration]);

    return count;
}

export default function StatsBar() {
    const [stats, setStats] = useState({
        activeCampaigns: 0,
        totalDonationAmount: 0,
        totalContributions: 0,
        activeTargetAmount: 0,
        activeCurrentAmount: 0,
        donationsToday: 0
    });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await fetch('http://localhost:3001/campaigns/stats');
                if (res.ok) {
                    const data = await res.json();
                    const statsData = data.data || data;
                    if (statsData) {
                        setStats(statsData);
                    }
                }
            } catch (error) {
                console.error("Failed to fetch stats", error);
            }
        };

        fetchStats();
        const interval = setInterval(fetchStats, 10000); // Poll every 10 seconds
        return () => clearInterval(interval);
    }, []);

    // Animated values
    const animatedContributions = useCountUp(stats.totalContributions);
    const animatedActiveCampaigns = useCountUp(stats.activeCampaigns);
    const animatedTotalAmount = useCountUp(stats.totalDonationAmount);
    const remainingTarget = Math.max(0, (stats.activeTargetAmount || 0) - (stats.activeCurrentAmount || 0));
    const animatedRemainingTarget = useCountUp(remainingTarget);

    // Format currency
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount);
    };

    return (
        <div className="container">
            <div className={styles.wrapper}>
                <div className={styles.bar}>

                    <div className={styles.item}>
                        <div className={styles.iconBox}><Users size={24} /></div>
                        <div className={styles.content}>
                            <span className={styles.number}>
                                {animatedContributions > 0 ? `${animatedContributions}+` : '0'}
                            </span>
                            <span className={styles.label}>Total Kontribusi</span>
                            {stats.donationsToday > 0 && (
                                <span className={styles.todayBadge}>
                                    <Activity size={10} /> {stats.donationsToday} hari ini
                                </span>
                            )}
                        </div>
                    </div>

                    <div className={styles.divider}></div>

                    <div className={styles.item}>
                        <div className={styles.iconBox}><Calendar size={24} /></div>
                        <div className={styles.content}>
                            <span className={styles.number}>{animatedActiveCampaigns > 0 ? `${animatedActiveCampaigns}+` : '0'}</span>
                            <span className={styles.label}>Kampanye Aktif</span>
                        </div>
                    </div>

                    <div className={styles.divider}></div>

                    <div className={styles.item}>
                        <div className={styles.iconBox}><Wallet size={24} /></div>
                        <div className={styles.content}>
                            <span className={styles.number}>{formatCurrency(animatedTotalAmount)}</span>
                            <span className={styles.label}>Total Terkumpul</span>
                        </div>
                    </div>

                    <div className={styles.divider}></div>

                    <div className={styles.item}>
                        <div className={styles.iconBox}><PieChart size={24} /></div>
                        <div className={styles.content}>
                            <span className={styles.number}>
                                {formatCurrency(animatedRemainingTarget)}
                            </span>
                            <span className={styles.label}>Sisa Target</span>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
