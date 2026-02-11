import React from 'react';
import styles from '../app/donasi/[id]/detail.module.css';

export default function SkeletonDetail() {
    return (
        <div className={styles.main}>
            <div className="container">
                <div className={styles.layout}>

                    {/* Left Column Skeleton */}
                    <div className={styles.leftCol}>
                        {/* Breadcrumbs Skeleton */}
                        <div className={styles.breadcrumbSection}>
                            <div className="skeleton" style={{ width: 44, height: 44, borderRadius: '50%' }}></div>
                            <div className="skeleton" style={{ width: 100, height: 32, borderRadius: 20 }}></div>
                            <div className="skeleton" style={{ width: 80, height: 32, borderRadius: 20 }}></div>
                        </div>

                        {/* Hero Section Skeleton */}
                        <div className="skeleton" style={{ width: '100%', height: 480, borderRadius: 20, marginBottom: 25 }}></div>

                        {/* Update Section Skeleton */}
                        <div style={{ background: 'white', padding: 24, borderRadius: 12, marginTop: 20, border: '1px solid #f0f0f0' }}>
                            <div className="skeleton" style={{ width: '40%', height: 20, marginBottom: 20 }}></div>
                            <div style={{ display: 'flex', gap: 12, marginBottom: 15 }}>
                                <div className="skeleton" style={{ width: 12, height: 12, borderRadius: '50%' }}></div>
                                <div style={{ flex: 1 }}>
                                    <div className="skeleton" style={{ width: '30%', height: 14, marginBottom: 8 }}></div>
                                    <div className="skeleton" style={{ width: '80%', height: 18, marginBottom: 12 }}></div>
                                    <div className="skeleton" style={{ width: '100%', height: 60, borderRadius: 8 }}></div>
                                </div>
                            </div>
                        </div>

                        {/* Content Card Skeleton */}
                        <div className={styles.contentCard} style={{ marginTop: 20 }}>
                            <div className="skeleton" style={{ width: '70%', height: 32, marginBottom: 15 }}></div>
                            <div className="skeleton" style={{ width: '40%', height: 28, marginBottom: 25 }}></div>

                            <div className="skeleton" style={{ width: '100%', height: 8, borderRadius: 10, marginBottom: 25 }}></div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 25 }}>
                                <div className="skeleton" style={{ width: '20%', height: 16 }}></div>
                                <div className="skeleton" style={{ width: '20%', height: 16 }}></div>
                            </div>

                            <div style={{ display: 'flex', gap: 20, marginBottom: 25 }}>
                                <div className="skeleton" style={{ width: 120, height: 50, borderRadius: 8 }}></div>
                                <div className="skeleton" style={{ width: 120, height: 50, borderRadius: 8 }}></div>
                            </div>

                            {/* Organizer Skeleton */}
                            <div className="skeleton" style={{ width: '100%', height: 100, borderRadius: 12 }}></div>
                        </div>
                    </div>

                    {/* Right Column Skeleton */}
                    <aside className={styles.stickySidebar}>
                        <div className={styles.donationSidebar}>
                            <div className="skeleton" style={{ width: '60%', height: 24, marginBottom: 10 }}></div>
                            <div className="skeleton" style={{ width: '80%', height: 16, marginBottom: 20 }}></div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
                                {[1, 2, 3, 4].map(i => (
                                    <div key={i} className="skeleton" style={{ height: 45, borderRadius: 8 }}></div>
                                ))}
                            </div>

                            <div className="skeleton" style={{ width: '100%', height: 50, borderRadius: 8, marginBottom: 12 }}></div>
                            <div className="skeleton" style={{ width: '100%', height: 60, borderRadius: 10 }}></div>
                        </div>

                        <div className="skeleton" style={{ width: '100%', height: 120, borderRadius: 16 }}></div>
                    </aside>

                </div>
            </div>
        </div>
    );
}
