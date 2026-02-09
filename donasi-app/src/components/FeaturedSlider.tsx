import { BadgeCheck } from 'lucide-react';
import styles from './FeaturedSlider.module.css';
import Link from 'next/link';

interface Campaign {
    id: number;
    title: string;
    organizer: string;
    collected: string;
    target: string;
    percentage: number;
    imageGradient: string;
    isUrgent: boolean;
}

const campaigns: Campaign[] = [
    {
        id: 1,
        title: "Bantu Palestina Bangkit Kembali",
        organizer: "ACT Foundation",
        collected: "Rp 850jt",
        target: "Rp 1M",
        percentage: 85,
        imageGradient: "linear-gradient(135deg, #10B981, #059669)",
        isUrgent: true,
    },
    {
        id: 2,
        title: "Operasi Jantung Dik Ahmad (5 Tahun)",
        organizer: "Kitabisa Verified",
        collected: "Rp 45jt",
        target: "Rp 150jt",
        percentage: 30,
        imageGradient: "linear-gradient(135deg, #F59E0B, #D97706)",
        isUrgent: true,
    },
    {
        id: 3,
        title: "Sedekah Air Bersih Pelosok Desa",
        organizer: "Masjid Nusantara",
        collected: "Rp 120jt",
        target: "Rp 200jt",
        percentage: 60,
        imageGradient: "linear-gradient(135deg, #3B82F6, #1D4ED8)",
        isUrgent: false,
    }
];

export default function FeaturedSlider() {
    return (
        <section className={styles.container}>
            <div className={styles.heading}>
                <h2>Pilihan Mendesak</h2>
                <Link href="/donasi" className={styles.seeAll}>Lihat Semua</Link>
            </div>

            <div className={styles.slider}>
                {campaigns.map((camp) => (
                    <div key={camp.id} className={styles.card}>
                        <div
                            className={styles.imagePlaceholder}
                            style={{ background: camp.imageGradient }}
                        >
                            {camp.isUrgent && <span className={styles.urgentBadge}>Mendesak</span>}
                        </div>

                        <div className={styles.content}>
                            <h3 className={styles.title}>{camp.title}</h3>
                            <div className={styles.organizer}>
                                {camp.organizer}
                                <BadgeCheck className={styles.verifiedIcon} />
                            </div>

                            <div className={styles.progressContainer}>
                                <div className={styles.progressBar}>
                                    <div
                                        className={styles.progressFill}
                                        style={{ width: `${camp.percentage}%` }}
                                    ></div>
                                </div>
                                <div className={styles.stats}>
                                    <span className={styles.amount}>{camp.collected}</span>
                                    <span className={styles.target}>terkumpul</span>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}
