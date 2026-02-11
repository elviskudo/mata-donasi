import Image from 'next/image';
import Link from 'next/link';
import { Heart, ShieldCheck, Users } from 'lucide-react';
import styles from './Hero.module.css';

export default function Hero() {
    return (
        <section className={styles.heroSection}>
            <div className="container">
                <div className={styles.contentWrapper}>
                    <div className={styles.illustration}>
                        {/* Floating Badges */}
                        <div className={styles.badge} style={{ top: '10%', right: '5%', animationDelay: '0s' }}>
                            <div style={{ background: '#FFEBEE', padding: 8, borderRadius: 12 }}>
                                <Heart size={20} color="#EF5350" fill="#EF5350" />
                            </div>
                            <div>
                                <div style={{ fontSize: 14, fontWeight: 800 }}>10k+</div>
                                <div style={{ fontSize: 10, color: '#666' }}>Orang Baik</div>
                            </div>
                        </div>

                        <div className={styles.badge} style={{ bottom: '15%', left: '5%', animationDelay: '1s' }}>
                            <div style={{ background: '#E8F5E9', padding: 8, borderRadius: 12 }}>
                                <ShieldCheck size={20} color="#4CAF50" />
                            </div>
                            <div>
                                <div style={{ fontSize: 12, fontWeight: 700 }}>Terverifikasi</div>
                                <div style={{ fontSize: 10, color: '#666' }}>100% Amanah</div>
                            </div>
                        </div>

                        {/* Desktop Illustration */}
                        <Image
                            src="/Ilust_hero.png"
                            alt="Donasi Illustration Desktop"
                            width={830}
                            height={473}
                            className={`${styles.heroImage} ${styles.desktopOnly}`}
                            priority
                        />

                        {/* Mobile Illustration */}
                        <Image
                            src="/illus_mobile.png"
                            alt="Donasi Illustration Mobile"
                            width={500}
                            height={500}
                            className={`${styles.heroImage} ${styles.mobileOnly}`}
                            priority
                        />
                    </div>

                    <div className={styles.textContent}>
                        <h1 className={styles.title}>
                            <span>Bantu</span> Mereka Hidup Lebih Baik
                        </h1>
                        <p className={styles.description}>
                            Bukan Sekadar Uang, Ini Tentang Kemanusiaan. Kontribusi Anda Adalah Harapan Bagi Mereka yang Membutuhkan.
                        </p>
                        <Link href="/donasi" className={`btn btn-primary ${styles.heroButton}`}>Donasi Sekarang</Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
