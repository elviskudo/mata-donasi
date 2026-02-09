import Image from 'next/image';
import Link from 'next/link';
import styles from './Hero.module.css';

export default function Hero() {
    return (
        <section className={styles.heroSection}>
            <div className="container">
                <div className={styles.contentWrapper}>
                    <div className={styles.illustration}>
                        {/* Desktop Illustration */}
                        <div className={styles.desktopOnly}>
                            <Image
                                src="/Ilust_hero.png"
                                alt="Donasi Illustration Desktop"
                                width={830}
                                height={473}
                                className={styles.heroImage}
                                priority
                            />
                        </div>

                        {/* Mobile Illustration */}
                        <div className={styles.mobileOnly}>
                            <Image
                                src="/illus_mobile.png"
                                alt="Donasi Illustration Mobile"
                                width={500}
                                height={500}
                                className={styles.heroImage}
                                priority
                            />
                        </div>
                    </div>

                    <div className={styles.textContent}>
                        <h1 className={styles.title}>
                            Bantu Mereka
                        </h1>
                        <p className={styles.description}>
                            Bukan Sekadar Uang, Ini Nyawa. Kontribusi Anda Menyelamatkan Mereka.
                            Donasikan Sedikitnya harta anda ke <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>MataDonasi</span> Insyaallah Amanah
                        </p>
                        <Link href="/donasi" className={`btn btn-primary ${styles.heroButton}`}>Donasi Sekarang</Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
