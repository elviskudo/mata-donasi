import Link from 'next/link';
import { Instagram, Linkedin } from 'lucide-react';
import styles from './Footer.module.css';

export default function Footer() {
    return (
        <footer className={styles.footer}>
            <div className="container">
                <div className={styles.mainWrapper}>
                    {/* Left Section: Logo & Nav */}
                    <div className={styles.leftCol}>
                        <Link href="/" className={styles.logo}>MataDonasi</Link>
                        <div className={styles.navVertical}>
                            <Link href="/" className={styles.navLink}>Beranda</Link>
                            <Link href="/galang-dana" className={styles.navLink}>Galang Dana</Link>
                            <Link href="/donasi" className={styles.navLink}>Donasi</Link>
                            <Link href="/zakat" className={styles.navLink}>Zakat</Link>
                        </div>
                    </div>

                    {/* Right Section: Info & Help */}
                    <div className={styles.rightCol}>
                        <div className={styles.infoGrid}>
                            <div className={styles.infoCol}>
                                <div className={styles.label}>Email</div>
                                <div className={styles.text}>donasiapp@gmail.com</div>
                            </div>

                            <div className={styles.infoCol}>
                                <div className={styles.label}>Email</div>
                                <div className={styles.text}>donasiapp@gmail.com</div>
                                <div className={styles.socials}>
                                    <div className={styles.socialIcon}><Linkedin size={20} /></div>
                                    <div className={styles.socialIcon}><Instagram size={20} /></div>
                                </div>
                            </div>

                            <div className={styles.infoCol}>
                                <div className={styles.locationGroup}>
                                    <div className={styles.label}>Jakarta</div>
                                    <div className={styles.text}>62+ 851 4351 5392</div>
                                </div>
                                <div className={styles.locationGroup} style={{ marginTop: 24 }}>
                                    <div className={styles.label}>Bandung</div>
                                    <div className={styles.text}>62+ 999 9999 9999</div>
                                </div>
                            </div>
                        </div>

                        <div className={styles.helpBox}>
                            Butuh Bantuan?
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
}
