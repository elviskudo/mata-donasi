import { Heart, Megaphone, HandCoins } from 'lucide-react';
import styles from './MainMenu.module.css';
import Link from 'next/link';

export default function MainMenu() {
    return (
        <nav className={styles.grid}>
            <Link href="/donasi" className={`${styles.menuBtn} ${styles.donasi}`}>
                <div className={styles.iconWrapper}><Heart className={styles.icon} /></div>
                <span className={styles.label}>Donasi</span>
            </Link>
            <Link href="/galang-dana" className={`${styles.menuBtn} ${styles.galang}`}>
                <div className={styles.iconWrapper}><Megaphone className={styles.icon} /></div>
                <span className={styles.label}>Galang Dana</span>
            </Link>
            <Link href="/zakat" className={`${styles.menuBtn} ${styles.zakat}`}>
                <div className={styles.iconWrapper}><HandCoins className={styles.icon} /></div>
                <span className={styles.label}>Zakat</span>
            </Link>
        </nav>
    );
}
