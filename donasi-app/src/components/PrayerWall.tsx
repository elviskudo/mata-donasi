"use client";

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import styles from './PrayerWall.module.css';

export default function PrayerWall() {
    const prayers = [
        { id: 1, name: "Hamba Allah", time: "10 menit lalu", text: "\"Semoga diberi ketabahan untuk korban bencana, amin.\"" },
        { id: 2, name: "Rizky Billar", time: "1 jam lalu", text: "\"Semoga sedikit bantuan ini bisa meringankan beban.\"" },
        { id: 3, name: "Putri Delina", time: "3 jam lalu", text: "\"Bismillah, semoga berkah untuk kita semua.\"" },
        { id: 4, name: "Hamba Allah", time: "5 jam lalu", text: "\"Alhamdulillah masih diberi kesempatan berbagi.\"" },
        { id: 5, name: "Fulan", time: "6 jam lalu", text: "\"Semoga berkah dunia akhirat.\"" },
        { id: 6, name: "Hamba Allah", time: "7 jam lalu", text: "\"Aamiin ya rabbal alamin.\"" },
    ];

    const [currentIndex, setCurrentIndex] = useState(0);
    const itemsPerPage = 3;

    const nextSlide = () => {
        if (currentIndex + itemsPerPage < prayers.length) {
            setCurrentIndex(prev => prev + 1);
        } else {
            setCurrentIndex(0);
        }
    };

    const prevSlide = () => {
        if (currentIndex > 0) {
            setCurrentIndex(prev => prev - 1);
        } else {
            setCurrentIndex(prayers.length - itemsPerPage);
        }
    };

    return (
        <section className={styles.section}>
            <div className="container" style={{ position: 'relative' }}>
                <div className={styles.wrapper}>
                    {/* Left Banner */}
                    <div className={styles.banner}>
                        <img src="/doa_illus.png" alt="Doa Ilustrasi" className={styles.bannerImage} />
                    </div>

                    {/* Right Carousel */}
                    <div className={styles.carouselWrapper}>
                        <button onClick={prevSlide} className={styles.navButton} style={{ left: -40 }}><ChevronLeft size={20} /></button>

                        <div className={styles.carousel}>
                            {prayers.slice(currentIndex, currentIndex + itemsPerPage).map((p) => (
                                <div key={p.id} className={styles.card}>
                                    <div className={styles.header}>
                                        <div className={styles.avatar}></div>
                                        <div className={styles.meta}>
                                            <span className={styles.name}>{p.name}</span>
                                            <span style={{ fontSize: 12, color: '#999', fontWeight: 400 }}>{p.time}</span>
                                        </div>
                                    </div>
                                    <p className={styles.quote}>{p.text}</p>
                                    <div className={styles.separator}></div>
                                    <button className={styles.aminBtn}>
                                        <span className={styles.handsIcon}>🙏</span> Amin
                                    </button>
                                </div>
                            ))}
                        </div>

                        <button onClick={nextSlide} className={styles.navButton} style={{ right: -40 }}><ChevronRight size={20} /></button>
                    </div>
                </div>

                <div className={styles.dots}>
                    {Array.from({ length: Math.ceil((prayers.length - itemsPerPage) + 1) }).map((_, idx) => (
                        <div
                            key={idx}
                            className={idx === currentIndex ? styles.dotActive : styles.dot}
                            onClick={() => setCurrentIndex(idx)}
                            style={{ cursor: 'pointer' }}
                        ></div>
                    ))}
                </div>
            </div>
        </section>
    );
}
