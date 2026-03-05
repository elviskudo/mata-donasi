import { BadgeCheck, Clock } from 'lucide-react';
import styles from './FeaturedSlider.module.css';
import Link from 'next/link';
import { useState, useEffect } from 'react';

interface Campaign {
    id: string;
    title: string;
    author?: {
        name: string;
    };
    currentAmount: string | number;
    targetAmount: string | number;
    imageUrl?: string;
    deadline?: string;
}

export default function FeaturedSlider() {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchCampaigns = async () => {
            try {
                const res = await fetch('http://localhost:3001/campaigns');
                if (res.ok) {
                    const response = await res.json();
                    if (response.success && Array.isArray(response.data)) {
                        // Filter for urgent ones (deadline within 7 days)
                        const urgent = response.data.filter((c: any) => {
                            if (!c.deadline) return false;
                            const diff = new Date(c.deadline).getTime() - new Date().getTime();
                            const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
                            return days >= 0 && days <= 7;
                        }).sort((a: any, b: any) => {
                            const diffA = new Date(a.deadline!).getTime() - new Date().getTime();
                            const diffB = new Date(b.deadline!).getTime() - new Date().getTime();
                            return diffA - diffB;
                        }).slice(0, 3);

                        setCampaigns(urgent);
                    }
                }
            } catch (error) {
                console.error("Failed to fetch featured campaigns", error);
            } finally {
                setLoading(false);
            }
        };
        fetchCampaigns();
    }, []);

    if (loading) return null;
    if (campaigns.length === 0) return null;

    return (
        <section className={styles.container}>
            <div className={styles.heading}>
                <h2>Pilihan Mendesak</h2>
                <Link href="/donasi" className={styles.seeAll}>Lihat Semua</Link>
            </div>

            <div className={styles.slider}>
                {campaigns.map((camp) => {
                    const current = Number(camp.currentAmount);
                    const target = Number(camp.targetAmount);
                    const percentage = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;

                    const diffTime = new Date(camp.deadline!).getTime() - new Date().getTime();
                    const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                    const imageUrl = camp.imageUrl
                        ? (camp.imageUrl.startsWith('http') ? camp.imageUrl : `http://localhost:3001${camp.imageUrl}`)
                        : "/campaign.png";

                    return (
                        <Link href={`/donasi/${camp.id}`} key={camp.id} className={styles.card}>
                            <div
                                className={styles.imagePlaceholder}
                                style={{ backgroundImage: `url(${imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
                            >
                                <span className={styles.urgentBadge}>
                                    <Clock size={12} style={{ marginRight: 4 }} />
                                    {daysLeft} Hari Lagi
                                </span>
                            </div>

                            <div className={styles.content}>
                                <h3 className={styles.title}>{camp.title}</h3>
                                <div className={styles.organizer}>
                                    {camp.author?.name || "Umat (Default)"}
                                    <BadgeCheck className={styles.verifiedIcon} />
                                </div>

                                <div className={styles.progressContainer}>
                                    <div className={styles.progressBar}>
                                        <div
                                            className={styles.progressFill}
                                            style={{ width: `${percentage}%` }}
                                        ></div>
                                    </div>
                                    <div className={styles.stats}>
                                        <span className={styles.amount}>
                                            {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumSignificantDigits: 3 }).format(current)}
                                        </span>
                                        <span className={styles.target}>terkumpul</span>
                                    </div>
                                </div>
                            </div>
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}
