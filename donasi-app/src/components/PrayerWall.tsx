"use client";

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import styles from './PrayerWall.module.css';
import { Toast } from '@/utils/swal';
import { socket } from '@/utils/socket';

interface Prayer {
    id: string;
    prayer: string;
    amenCount: number;
    createdAt: string;
    user: {
        name: string;
    } | null;
}

export default function PrayerWall() {
    const [prayers, setPrayers] = useState<Prayer[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [amenedIds, setAmenedIds] = useState<Set<string>>(new Set());
    const itemsPerPage = 3;

    const fetchPrayers = async () => {
        try {
            const res = await fetch('http://localhost:3001/donations/prayers');
            if (res.ok) {
                const data = await res.json();
                const responseData = data.data || data;
                const validPrayers = responseData.filter((p: Prayer) =>
                    p.prayer &&
                    p.prayer.trim().length > 3 &&
                    !/^[-\s.'"_]+$/.test(p.prayer) // Filter out simple punctuation/placeholder strings
                );
                setPrayers(validPrayers);
            }
        } catch (error) {
            console.error("Failed to fetch prayers", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPrayers();

        const token = localStorage.getItem('token');
        if (token) {
            fetch('http://localhost:3001/donations/my-amens', {
                headers: { 'Authorization': `Bearer ${token}` }
            })
                .then(res => res.ok ? res.json() : [])
                .then(data => {
                    const ids = Array.isArray(data) ? data : data.data || [];
                    setAmenedIds(new Set(ids));
                })
                .catch(err => console.error("Failed to fetch user amens:", err));
        }
    }, []);

    useEffect(() => {
        const handleAmenUpdate = ({ donationId, amenCount }: { donationId: string, amenCount: number }) => {
            setPrayers(prev => prev.map(p =>
                p.id === donationId ? { ...p, amenCount } : p
            ));
        };

        socket.on('amenUpdate', handleAmenUpdate);

        return () => {
            socket.off('amenUpdate', handleAmenUpdate);
        };
    }, []);

    const handleAmen = async (id: string) => {
        const token = localStorage.getItem('token');
        if (!token) {
            Toast.fire({
                icon: 'info',
                title: 'Silakan login untuk mengaminkan doa'
            });
            return;
        }

        try {
            const res = await fetch(`http://localhost:3001/donations/${id}/amen`, {
                method: 'PATCH',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (res.ok) {
                const response = await res.json();
                const actualData = response.data; // Handles the TransformInterceptor wrapper
                if (actualData.action === 'added') {
                    setAmenedIds(prev => new Set([...prev, id]));
                } else {
                    setAmenedIds(prev => {
                        const next = new Set(prev);
                        next.delete(id);
                        return next;
                    });
                }
                setPrayers(prev => prev.map(p =>
                    p.id === id ? { ...p, amenCount: actualData.amenCount } : p
                ));
            } else if (res.status === 401) {
                Toast.fire({ icon: 'error', title: 'Sesi berakhir, silakan login kembali' });
            }
        } catch (error) {
            console.error("Failed to toggle amen", error);
        }
    };

    const formatTimeAgo = (dateString: string) => {
        const diff = new Date().getTime() - new Date(dateString).getTime();
        const minutes = Math.floor(diff / 60000);
        if (minutes < 60) return `${minutes}m lalu`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}j lalu`;
        return `${Math.floor(hours / 24)}h lalu`;
    };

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
                            {loading ? (
                                Array.from({ length: 3 }).map((_, i) => (
                                    <div key={i} className={styles.card}>
                                        <div className={styles.header}>
                                            <div className="skeleton" style={{ width: 48, height: 48, borderRadius: '50%' }}></div>
                                            <div className={styles.meta} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                                                <div className="skeleton" style={{ width: 100, height: 16 }}></div>
                                                <div className="skeleton" style={{ width: 60, height: 12 }}></div>
                                            </div>
                                        </div>
                                        <div className="skeleton" style={{ width: '100%', height: 60, marginBottom: 20 }}></div>
                                        <div className={styles.separator}></div>
                                        <div className="skeleton" style={{ width: '100%', height: 40, borderRadius: 12 }}></div>
                                    </div>
                                ))
                            ) : prayers.length === 0 ? (
                                <div style={{ textAlign: 'center', width: '100%', padding: '40px', color: '#888' }}>
                                    Belum ada doa yang ditampilkan.
                                </div>
                            ) : prayers.slice(currentIndex, currentIndex + itemsPerPage).map((p) => (
                                <div key={p.id} className={styles.card}>
                                    <div className={styles.header}>
                                        <div className={styles.avatar}></div>
                                        <div className={styles.meta}>
                                            <span className={styles.name}>{p.user?.name || "Hamba Allah"}</span>
                                            <span style={{ fontSize: 12, color: '#999', fontWeight: 400 }}>{formatTimeAgo(p.createdAt)}</span>
                                        </div>
                                    </div>
                                    <p className={styles.quote}>"{p.prayer}"</p>
                                    <div className={styles.separator}></div>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                                        <button
                                            className={`${styles.aminBtn} ${amenedIds.has(p.id) ? styles.aminBtnActive : ''}`}
                                            onClick={() => handleAmen(p.id)}
                                        >
                                            {amenedIds.has(p.id) ? 'Amin Terkirim' : 'Aminkan'}
                                        </button>
                                        {p.amenCount > 0 && (
                                            <div className={styles.amenBadge}>
                                                <Heart size={12} fill="#ef4444" color="#ef4444" />
                                                <span>{p.amenCount}</span>
                                            </div>
                                        )}
                                    </div>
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
