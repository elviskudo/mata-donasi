"use client";

import { useState, useEffect } from 'react';
import styles from './DoaTicker.module.css';
import { Heart } from 'lucide-react';

interface Donor {
    id: string;
    donorName: string;
    amount: number;
    prayer: string;
}

export default function DoaTicker() {
    const [donors, setDonors] = useState<Donor[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDonors = async () => {
            try {
                // Fetch real data from backend
                const res = await fetch('http://localhost:3001/donations/prayers');
                if (!res.ok) throw new Error('Failed to fetch data');

                const data = await res.json();

                // Map backend data to frontend model
                const realDonors = data.map((d: any) => ({
                    id: d.id,
                    donorName: d.isAnonymous ? 'Hamba Allah' : (d.guestName || d.user?.name || 'Hamba Allah'),
                    amount: d.amount,
                    prayer: d.prayer || ''
                })).filter((d: Donor) =>
                    d.prayer &&
                    d.prayer.trim().length > 3 &&
                    !/^[-\s.'"_]+$/.test(d.prayer)
                );

                if (realDonors.length > 0) {
                    setDonors(realDonors);
                }
            } catch (error) {
                console.error("Failed to fetch running text donors", error);
            } finally {
                setLoading(false);
            }
        };

        fetchDonors();

        // Refresh every 30 seconds to keep it "realtime"
        const interval = setInterval(fetchDonors, 30000);
        return () => clearInterval(interval);
    }, []);

    if (loading || donors.length === 0) return null;

    return (
        <div className={styles.tickerContainer}>
            <div className={styles.tickerWrapper}>
                {/* We double the content to ensure smooth infinite scroll */}
                <div className={styles.tickerContent}>
                    {donors.map((donor, idx) => (
                        <div key={`d1-${idx}`} className={styles.tickerItem}>
                            <Heart size={14} fill="#e11d48" color="#e11d48" />
                            <span className={styles.donorName}>{donor.donorName}</span>
                            <span className={styles.amount}>
                                {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(donor.amount)}
                            </span>
                            <span className={styles.prayer}>"{donor.prayer}"</span>
                            <span className={styles.separator}>•</span>
                        </div>
                    ))}
                    {/* Duplicate for infinite loop effect */}
                    {donors.map((donor, idx) => (
                        <div key={`d2-${idx}`} className={styles.tickerItem}>
                            <Heart size={14} fill="#e11d48" color="#e11d48" />
                            <span className={styles.donorName}>{donor.donorName}</span>
                            <span className={styles.amount}>
                                {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(donor.amount)}
                            </span>
                            <span className={styles.prayer}>"{donor.prayer}"</span>
                            <span className={styles.separator}>•</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
