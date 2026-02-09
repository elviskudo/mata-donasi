import styles from './WallOfPrayer.module.css';
import { MessageCircleHeart } from 'lucide-react';

export default function WallOfPrayer() {
    const prayers = [
        { id: 1, name: "Hamba Allah", time: "2m lalu", text: "Semoga lekas sembuh dan diangkat penyakitnya. Aamiin." },
        { id: 2, name: "Rizky Billar", time: "15m lalu", text: "Bismillah, sedikit rezeki semoga berkah untuk semua." },
        { id: 3, name: "Hamba Allah", time: "1j lalu", text: "Semoga Allah mudahkan segala urusan tim relawan." }
    ];

    return (
        <section className={styles.container}>
            <h2 className={styles.heading}>
                <MessageCircleHeart className="w-5 h-5 text-pink-500" />
                Doa Orang Baik
            </h2>
            <div className={styles.feed}>
                {prayers.map((prayer) => (
                    <div key={prayer.id} className={styles.item}>
                        <div className={styles.header}>
                            <span className={styles.name}>{prayer.name}</span>
                            <span className={styles.time}>{prayer.time}</span>
                        </div>
                        <p className={styles.text}>"{prayer.text}"</p>
                    </div>
                ))}
            </div>
        </section>
    );
}
