'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Instagram, Linkedin, Mail, Phone, MapPin } from 'lucide-react';
import styles from './Footer.module.css';

interface SiteSettings {
    siteName: string;
    email: string;
    phone: string;
    address: string;
}

export default function Footer() {
    const [settings, setSettings] = useState<SiteSettings>({
        siteName: 'MataDonasi',
        email: 'donasiapp@gmail.com',
        phone: '62+ 851 4351 5392',
        address: 'Jakarta, Indonesia',
    });

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const res = await fetch('http://localhost:3001/settings');
                if (res.ok) {
                    const data = await res.json();
                    const s = data.data || data;
                    setSettings({
                        siteName: s.siteName || 'MataDonasi',
                        email: s.email || 'donasiapp@gmail.com',
                        phone: s.phone || '62+ 851 4351 5392',
                        address: s.address || 'Jakarta, Indonesia',
                    });
                }
            } catch (error) {
                // fallback ke default jika API tidak tersedia
                console.error('Failed to load footer settings:', error);
            }
        };

        fetchSettings();
    }, []);

    return (
        <footer className={styles.footer}>
            <div className="container">
                <div className={styles.mainWrapper}>
                    {/* Left Section: Logo & Nav */}
                    <div className={styles.leftCol}>
                        <Link href="/" className={styles.logo}>{settings.siteName}</Link>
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
                                <div className={styles.label}>Kontak</div>
                                {settings.email && (
                                    <div className={styles.text} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <Mail size={14} />
                                        <a href={`mailto:${settings.email}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                                            {settings.email}
                                        </a>
                                    </div>
                                )}
                                {settings.phone && (
                                    <div className={styles.text} style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
                                        <Phone size={14} />
                                        {settings.phone}
                                    </div>
                                )}
                            </div>

                            <div className={styles.infoCol}>
                                <div className={styles.label}>Ikuti Kami</div>
                                <div className={styles.text} style={{ marginBottom: 12 }}>{settings.siteName}</div>
                                <div className={styles.socials}>
                                    <div className={styles.socialIcon}><Linkedin size={20} /></div>
                                    <div className={styles.socialIcon}><Instagram size={20} /></div>
                                </div>
                            </div>

                            <div className={styles.infoCol}>
                                {settings.address && (
                                    <div className={styles.locationGroup}>
                                        <div className={styles.label}>Alamat</div>
                                        <div className={styles.text} style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                                            <MapPin size={14} style={{ marginTop: 3, flexShrink: 0 }} />
                                            {settings.address}
                                        </div>
                                    </div>
                                )}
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
