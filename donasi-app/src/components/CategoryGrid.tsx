import Link from 'next/link';
import styles from './CategoryGrid.module.css';

export default function CategoryGrid() {
    return (
        <section className="container">
            <div className={styles.section}>
                <h2 className={styles.title}>Hari ini mau berbuat baik apa?</h2>

                <div className={styles.cardContainer}>
                    <Link href="/donasi" className={styles.item}>
                        <div className={styles.iconWrapper}>
                            <img src="/lg-donasi.png" alt="Donasi" className={styles.categoryIcon} />
                        </div>
                        <span className={styles.label}>Donasi</span>
                    </Link>

                    <Link href="/galang-dana" className={styles.item}>
                        <div className={styles.iconWrapper}>
                            <img src="/lg-galdan.png" alt="Galang Dana" className={styles.categoryIcon} />
                        </div>
                        <span className={styles.label}>Galang Dana</span>
                    </Link>

                    <Link href="/zakat" className={styles.item}>
                        <div className={styles.iconWrapper}>
                            <img src="/lg-zakat.png" alt="Zakat" className={styles.categoryIcon} />
                        </div>
                        <span className={styles.label}>Zakat</span>
                    </Link>
                </div>
            </div>
        </section>
    );
}
