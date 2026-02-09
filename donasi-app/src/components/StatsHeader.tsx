import styles from './StatsHeader.module.css';

export default function StatsHeader() {
    return (
        <section className={styles.container}>
            <h1 className={styles.logo}>Donasi<span className={styles.highlight}>App</span></h1>
            <div className={styles.statsGrid}>
                <div className={styles.statItem}>
                    <span className={styles.number}>Rp 2.4M+</span>
                    <span className={styles.label}>Terkumpul</span>
                </div>
                <div className={styles.divider}></div>
                <div className={styles.statItem}>
                    <span className={styles.number}>18.5k</span>
                    <span className={styles.label}>Donatur</span>
                </div>
                <div className={styles.divider}></div>
                <div className={styles.statItem}>
                    <span className={styles.number}>412</span>
                    <span className={styles.label}>Campaign</span>
                </div>
            </div>
        </section>
    );
}
