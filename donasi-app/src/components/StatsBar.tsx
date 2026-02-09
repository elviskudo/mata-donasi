'use client';

import { useState, useEffect } from 'react';
import { Users, Heart, Wallet, Calendar, PieChart } from 'lucide-react';
import styles from './StatsBar.module.css';

export default function StatsBar() {
    const [stats, setStats] = useState({
        activeCampaigns: 0,
        totalDonationAmount: 0,
        totalContributions: 0,
        activeTargetAmount: 0,
        activeCurrentAmount: 0
    });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await fetch('http://localhost:3001/campaigns/stats');
                if (res.ok) {
                    const data = await res.json();

                    // Handle wrapped response or direct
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
        const interval = setInterval(fetchStats, 5000); // Poll every 5 seconds
        return () => clearInterval(interval);
    }, []);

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
                            <span className={styles.number}>{stats.totalContributions > 0 ? `${stats.totalContributions}+` : '0'}</span>
                            <span className={styles.label}>Total Kontribusi</span>
                        </div>
                    </div>

                    <div className={styles.divider}></div>

                    <div className={styles.item}>
                        <div className={styles.iconBox}><Calendar size={24} /></div>
                        <div className={styles.content}>
                            <span className={styles.number}>{stats.activeCampaigns > 0 ? `${stats.activeCampaigns}+` : '0'}</span>
                            <span className={styles.label}>Kampanye Aktif</span>
                        </div>
                    </div>

                    <div className={styles.divider}></div>

                    <div className={styles.item}>
                        <div className={styles.iconBox}><Wallet size={24} /></div>
                        <div className={styles.content}>
                            <span className={styles.number}>{formatCurrency(stats.totalDonationAmount)}</span>
                            <span className={styles.label}>Total Donasi</span>
                        </div>
                    </div>

                    <div className={styles.divider}></div>

                    <div className={styles.item}>
                        <div className={styles.iconBox}><PieChart size={24} /></div>
                        <div className={styles.content}>
                            <span className={styles.number}>
                                {formatCurrency(Math.max(0, (stats.activeTargetAmount || 0) - (stats.activeCurrentAmount || 0)))}
                            </span>
                            <span className={styles.label}>Sisa Target</span>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
