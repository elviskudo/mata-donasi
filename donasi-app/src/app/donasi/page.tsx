'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, ChevronDown, User, MapPin, Users } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import styles from './donasi.module.css';

export default function DonasiPage() {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedType, setSelectedType] = useState('Semua');
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const filterTypes = ['Semua', 'Mendesak', 'Medis', 'Sosial', 'Pendidikan', 'Bencana', 'Lainnya'];
    const [sortBy, setSortBy] = useState('Terbaru'); // Terbaru, Deadline, Target, Donatur

    interface Campaign {
        id: string;
        title: string;
        org: string;
        author?: {
            name: string;
            avatarUrl?: string;
        };
        collected: string;
        days: number;
        hasDeadline: boolean;
        percent: number;
        image: string;
        description: string;
        urgent: boolean;
        categoryDetail?: string;
        updatesCount: number;
        category: string;
        location?: string;
        donorCount: number;
        recentDonorAvatars: string[];
        isLive?: boolean;
        liveEndsAt?: string;
        rawTarget: number;
        createdAt?: string;
    }

    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchCampaigns = async () => {
            try {
                const res = await fetch('http://localhost:3001/campaigns');
                if (res.ok) {
                    const response = await res.json();
                    const data = response.data || [];
                    const mappedData = data.map((item: any) => {
                        const current = Number(item.currentAmount);
                        const target = Number(item.targetAmount);
                        const percentage = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;

                        let daysLeft = 0;
                        if (item.deadline) {
                            const diffTime = new Date(item.deadline).getTime() - new Date().getTime();
                            daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        }
                        if (daysLeft < 0) daysLeft = 0;

                        const imageUrl = item.imageUrl
                            ? (item.imageUrl.startsWith('http') ? item.imageUrl : `http://localhost:3001${item.imageUrl}`)
                            : "/campaign.png";

                        return {
                            id: item.id,
                            title: item.title,
                            org: item.author?.name || "Orang Baik", // Fallback if author missing
                            author: item.author,
                            collected: new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(current),
                            rawCurrent: current,
                            rawTarget: target,
                            days: daysLeft,
                            hasDeadline: !!item.deadline,
                            percent: percentage,
                            image: imageUrl,
                            description: item.description,
                            urgent: item.categoryDetail === 'Mendesak' || (item.deadline && daysLeft < 5 && percentage < 80),
                            categoryDetail: item.categoryDetail,
                            updatesCount: item._count?.updates || 0,
                            category: item.category,
                            location: item.location,
                            donorCount: item.donorCount || 0,
                            recentDonorAvatars: item.recentDonorAvatars || [],
                            isLive: item.isLive,
                            liveEndsAt: item.liveEndsAt,
                            createdAt: item.createdAt
                        };
                    });

                    // Filter out ZAKAT campaigns from the donation page
                    const nonZakatData = mappedData.filter((item: any) => item.category !== 'ZAKAT');

                    setCampaigns(nonZakatData);
                }
            } catch (error) {
                console.error("Failed to fetch campaigns", error);
            } finally {
                setLoading(false);
            }
        };

        fetchCampaigns();
    }, []);

    // State for numeric filters
    const [minDays, setMinDays] = useState('');
    const [maxDays, setMaxDays] = useState('');
    const [minTarget, setMinTarget] = useState('');
    const [maxTarget, setMaxTarget] = useState('');
    const [selectedLocation, setSelectedLocation] = useState('Semua');

    // Pagination State
    const [itemsPerPage, setItemsPerPage] = useState(6);
    const [currentPage, setCurrentPage] = useState(1);

    // Reset pagination when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedType, minDays, maxDays, minTarget, maxTarget, selectedLocation, sortBy, itemsPerPage]);

    const filteredCampaigns = campaigns.filter(c => {
        // Filter by Search Term
        const matchesSearch = c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.description.toLowerCase().includes(searchTerm.toLowerCase());

        // Filter by Type
        let matchesType = true;
        if (selectedType !== 'Semua') {
            if (selectedType === 'Mendesak') {
                matchesType = c.urgent;
            } else {
                matchesType = c.categoryDetail?.toLowerCase() === selectedType.toLowerCase();
            }
        }

        // Filter by Deadline (Days Left)
        let matchesDeadline = true;
        if (minDays && c.days < parseInt(minDays)) matchesDeadline = false;
        if (maxDays && c.days > parseInt(maxDays)) matchesDeadline = false;

        // Filter by Target Amount
        let matchesTarget = true;
        if (minTarget && c.rawTarget < parseInt(minTarget)) matchesTarget = false;
        if (maxTarget && c.rawTarget > parseInt(maxTarget)) matchesTarget = false;

        // Filter by Location
        let matchesLocation = true;
        if (selectedLocation !== 'Semua') {
            matchesLocation = c.location?.toLowerCase().includes(selectedLocation.toLowerCase()) || false;
        }

        return matchesSearch && matchesType && matchesDeadline && matchesTarget && matchesLocation;
    }).sort((a: any, b: any) => {
        const isReachedA = a.percent >= 100;
        const isExpiredA = a.hasDeadline && a.days <= 0 && !isReachedA;
        const isLockedA = isReachedA || isExpiredA;

        const isReachedB = b.percent >= 100;
        const isExpiredB = b.hasDeadline && b.days <= 0 && !isReachedB;
        const isLockedB = isReachedB || isExpiredB;

        // 1. Put reached/expired campaigns at the bottom always
        if (isLockedA && !isLockedB) return 1;
        if (!isLockedA && isLockedB) return -1;

        // 2. Custom Sort Logic
        if (sortBy === 'Deadline') {
            if (a.hasDeadline && b.hasDeadline) return a.days - b.days;
            if (a.hasDeadline) return -1;
            if (b.hasDeadline) return 1;
        } else if (sortBy === 'Target') {
            return b.percent - a.percent;
        } else if (sortBy === 'Donatur') {
            return b.donorCount - a.donorCount;
        }

        // Default: Sort by Latest
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime() || b.rawCurrent - a.rawCurrent;
    });

    // Pagination Logic
    const totalPages = Math.ceil(filteredCampaigns.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const currentCampaigns = filteredCampaigns.slice(startIndex, startIndex + itemsPerPage);

    const handleClearFilters = () => {
        setSelectedType('Semua');
        setSortBy('Terbaru');
        setMinDays('');
        setMaxDays('');
        setMinTarget('');
        setMaxTarget('');
        setSelectedLocation('Semua');
        setSearchTerm('');
    };

    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setCurrentPage(newPage);
            // Optional: Scroll to top of grid
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    return (
        <div style={{ background: '#FAFAFA', minHeight: '100vh' }}>
            <Navbar />
            <main className={styles.main}>
                <div className="container">
                    <div className={styles.layout}>
                        {/* Sidebar Overlay for Mobile, Sidebar for Desktop */}
                        <aside className={`${styles.sidebar} ${isFilterOpen ? styles.sidebarOpen : ''}`}>
                            <div className={styles.mobileHeader}>
                                <h2 className={styles.mobileHeaderTitle}>Filter</h2>
                                <button className={styles.closeFilterBtn} onClick={() => setIsFilterOpen(false)}>
                                    <ChevronDown size={24} />
                                </button>
                            </div>

                            <div className={styles.filterHeader}>
                                <h2 className={styles.filterTitle} style={{ color: '#1a1a1a', fontSize: 16 }}>Filter</h2>
                                <button className={styles.clearFilter} onClick={handleClearFilters}>Hapus Semua</button>
                            </div>

                            {/* Tipe Donasi */}
                            <div className={styles.filterSection}>
                                <h3 className={styles.filterTitle}>Tipe Donasi</h3>
                                <div className={styles.chipGroup}>
                                    {filterTypes.map(type => (
                                        <button
                                            key={type}
                                            className={`${styles.chip} ${selectedType === type ? styles.chipActive : styles.chipInactive}`}
                                            onClick={() => setSelectedType(type)}
                                        >
                                            {type}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className={styles.filterSection}>
                                <h3 className={styles.filterTitle}>Urutkan Berdasarkan</h3>
                                <div className={styles.chipGroup}>
                                    {['Terbaru', 'Deadline', 'Target', 'Donatur'].map(sort => (
                                        <button
                                            key={sort}
                                            className={`${styles.chip} ${sortBy === sort ? styles.chipActiveSecondary : styles.chipInactive}`}
                                            onClick={() => setSortBy(sort)}
                                        >
                                            {sort}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className={styles.filterSection}>
                                <h3 className={styles.filterTitle}>Lokasi</h3>
                                <select
                                    className={styles.inputField}
                                    style={{ height: 45 }}
                                    value={selectedLocation}
                                    onChange={(e) => setSelectedLocation(e.target.value)}
                                >
                                    <option value="Semua">Semua Lokasi</option>
                                    {Array.from(new Set(campaigns.map(c => c.location?.split(',').pop()?.trim()).filter(Boolean))).map(loc => (
                                        <option key={loc} value={loc}>{loc}</option>
                                    ))}
                                </select>
                            </div>

                            <div className={styles.filterSection}>
                                <h3 className={styles.filterTitle}>Tenggat Waktu (Hari)</h3>
                                <div className={styles.inputGroup}>
                                    <div className={styles.inputLabel}>
                                        <span className={styles.labelName}>Min</span>
                                        <input
                                            type="number"
                                            placeholder="0"
                                            className={styles.inputField}
                                            value={minDays}
                                            onChange={(e) => setMinDays(e.target.value)}
                                        />
                                    </div>
                                    <div className={styles.inputLabel}>
                                        <span className={styles.labelName}>Max</span>
                                        <input
                                            type="number"
                                            placeholder="30"
                                            className={styles.inputField}
                                            value={maxDays}
                                            onChange={(e) => setMaxDays(e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Target Terkumpul */}
                            <div className={styles.filterSection}>
                                <h3 className={styles.filterTitle}>Target Terkumpul</h3>
                                <div className={styles.inputGroup}>
                                    <div className={styles.inputLabel}>
                                        <span className={styles.labelName}>Dari</span>
                                        <input
                                            type="number"
                                            placeholder="Min target"
                                            className={styles.inputField}
                                            value={minTarget}
                                            onChange={(e) => setMinTarget(e.target.value)}
                                        />
                                    </div>
                                    <div className={styles.inputLabel}>
                                        <span className={styles.labelName}>Sampai</span>
                                        <input
                                            type="number"
                                            placeholder="Max target"
                                            className={styles.inputField}
                                            value={maxTarget}
                                            onChange={(e) => setMaxTarget(e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>

                            <button className={styles.applyBtn} onClick={() => setIsFilterOpen(false)}>Terapkan</button>
                        </aside>

                        {/* Main Content */}
                        <div className={styles.content}>
                            <div className={styles.searchWrapper}>
                                <div className={styles.searchBar}>
                                    <div className={styles.searchType} style={{ padding: 0, border: 'none' }}>
                                        <select
                                            value={itemsPerPage}
                                            onChange={(e) => setItemsPerPage(Number(e.target.value))}
                                            style={{
                                                border: 'none',
                                                outline: 'none',
                                                background: 'transparent',
                                                fontWeight: 600,
                                                fontSize: 14,
                                                color: '#333',
                                                cursor: 'pointer',
                                                padding: '8px'
                                            }}
                                        >
                                            <option value={6}>6 per Halaman</option>
                                            <option value={12}>12 per Halaman</option>
                                            <option value={24}>24 per Halaman</option>
                                        </select>
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Search"
                                        className={styles.searchInput}
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        style={{ paddingLeft: 10 }}
                                    />
                                    <Search className={styles.searchIcon} size={20} />
                                </div>
                            </div>

                            <div className={styles.grid}>
                                {currentCampaigns.map((c) => {
                                    const isTargetReached = c.percent >= 100;
                                    const isExpired = c.hasDeadline && Number(c.days) <= 0 && !isTargetReached;
                                    const isLocked = isTargetReached || isExpired;

                                    // Determine Status Badge
                                    let statusBadge = null;
                                    if (isTargetReached) {
                                        statusBadge = (
                                            <span className={styles.statusBadgeSuccess}>
                                                Target Tercapai
                                            </span>
                                        );
                                    } else if (isExpired) {
                                        statusBadge = (
                                            <span className={styles.statusBadgeEnded}>
                                                Donasi Berakhir
                                            </span>
                                        );
                                    }

                                    const CardInner = () => (
                                        <>
                                            <div className={styles.imageContainer}>
                                                <img
                                                    src={c.image}
                                                    alt={c.title}
                                                    className={styles.cardImage}
                                                    onError={(e) => e.currentTarget.src = '/campaign.png'}
                                                />

                                                <div className={styles.topBadges}>
                                                    {c.urgent && !statusBadge && (
                                                        <span className={styles.urgentBadge}>
                                                            <div className={styles.urgentPulse}></div>
                                                            MENDESAK
                                                        </span>
                                                    )}
                                                    {(() => {
                                                        if (statusBadge || !c.isLive || !c.liveEndsAt) return null;
                                                        const now = new Date();
                                                        const endsAt = new Date(c.liveEndsAt);
                                                        if (now > endsAt) return null;

                                                        const startedAt = new Date(endsAt.getTime() - 7 * 24 * 60 * 60 * 1000);
                                                        const diffMs = now.getTime() - startedAt.getTime();
                                                        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

                                                        if (diffDays > 7) return null;

                                                        const badgeText = diffDays <= 3 ? 'LIVE REPORT' : 'URGENT UPDATE';

                                                        return (
                                                            <span className={styles.liveBadge}>
                                                                <span className={styles.liveDot}></span>
                                                                {badgeText}
                                                            </span>
                                                        );
                                                    })()}
                                                    {statusBadge}
                                                </div>

                                                <div className={styles.bottomBadges}>
                                                    {c.categoryDetail && (
                                                        <span className={styles.categoryBadge}>
                                                            {c.categoryDetail}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className={styles.cardContent}>
                                                <h3 className={styles.cardTitle}>{c.title}</h3>

                                                {c.location && (
                                                    <div className={styles.metaRow}>
                                                        <div className={styles.metaItem}>
                                                            <MapPin size={12} />
                                                            <span>{c.location.split(',')[0]}</span>
                                                        </div>
                                                    </div>
                                                )}

                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 8 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                                        <div style={{ width: 24, height: 24, borderRadius: '50%', overflow: 'hidden', backgroundColor: '#eee', flexShrink: 0 }}>
                                                            <img
                                                                src={c.author?.avatarUrl || 'https://ui-avatars.com/api/?name=' + (c.org || 'User') + '&background=random'}
                                                                alt={c.org}
                                                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                                onError={(e) => e.currentTarget.src = 'https://ui-avatars.com/api/?name=' + (c.org || 'User') + '&background=random'}
                                                            />
                                                        </div>
                                                        <span style={{ fontSize: 12, fontWeight: 500, color: '#64748b' }}>
                                                            {c.org}
                                                        </span>
                                                    </div>
                                                    <span style={{ fontSize: 12, color: '#64748b' }}>Sisa {c.days} hari</span>
                                                </div>

                                                <div className={styles.progressSection}>
                                                    <div className={styles.progressBar}>
                                                        <div
                                                            className={styles.progressFill}
                                                            style={{
                                                                width: `${c.percent}%`,
                                                                background: isTargetReached ? '#00BA88' : isExpired ? '#64748b' : '#00BA88'
                                                            }}
                                                        ></div>
                                                    </div>

                                                    <div className={styles.statsRow}>
                                                        <div className={styles.statItem}>
                                                            <span className={styles.statLabel}>Terkumpul</span>
                                                            <span className={styles.statValue}>{c.collected}</span>
                                                        </div>
                                                        <div className={styles.statItemRight}>
                                                            <span className={styles.statValue} style={{ color: isTargetReached ? '#00BA88' : '#0f172a' }}>{c.percent}%</span>
                                                        </div>
                                                    </div>

                                                    <div style={{ display: 'flex', alignItems: 'center', marginTop: 12 }}>
                                                        <div style={{ display: 'flex' }}>
                                                            {c.recentDonorAvatars && c.recentDonorAvatars.length > 0 ? (
                                                                c.recentDonorAvatars.slice(0, 3).map((avatar, idx) => (
                                                                    <div key={idx} style={{
                                                                        width: 24, height: 24, borderRadius: '50%', overflow: 'hidden',
                                                                        border: '2px solid white', marginLeft: idx > 0 ? -8 : 0, zIndex: 3 - idx
                                                                    }}>
                                                                        <img src={avatar} alt="Donor" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                                    </div>
                                                                ))
                                                            ) : (
                                                                <div style={{ width: 24, height: 24, borderRadius: '50%', background: '#eee', border: '2px solid white' }}></div>
                                                            )}
                                                        </div>
                                                        <span style={{ fontSize: 12, color: '#64748b', marginLeft: 8 }}>
                                                            {c.donorCount > 0 ? `${c.donorCount} Donatur` : 'Belum ada donatur'}
                                                        </span>
                                                    </div>
                                                </div>

                                                <button
                                                    className={styles.donateBtn}
                                                    style={isLocked ? { background: '#eee', color: '#999', cursor: 'not-allowed', boxShadow: 'none' } : {}}
                                                    disabled={isLocked}
                                                >
                                                    {isTargetReached ? 'Target Tercapai' : isExpired ? 'Donasi Berakhir' : 'Donasi Sekarang'}
                                                </button>
                                            </div>
                                        </>
                                    );

                                    return isLocked ? (
                                        <div key={c.id} className={styles.card} style={{ cursor: 'default' }}>
                                            <CardInner />
                                        </div>
                                    ) : (
                                        <Link href={`/donasi/${c.id}`} key={c.id} className={styles.card}>
                                            <CardInner />
                                        </Link>
                                    );
                                })}
                            </div>

                            {/* Pagination Controls */}
                            {totalPages > 1 && (
                                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 40, alignItems: 'center' }}>
                                    <button
                                        onClick={() => handlePageChange(currentPage - 1)}
                                        disabled={currentPage === 1}
                                        style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #ddd', background: 'white', cursor: currentPage === 1 ? 'not-allowed' : 'pointer', opacity: currentPage === 1 ? 0.5 : 1 }}
                                    >
                                        Prev
                                    </button>

                                    {Array.from({ length: totalPages }).map((_, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => handlePageChange(idx + 1)}
                                            style={{
                                                width: 32, height: 32, borderRadius: 8,
                                                border: currentPage === idx + 1 ? 'none' : '1px solid #ddd',
                                                background: currentPage === idx + 1 ? '#10B981' : 'white',
                                                color: currentPage === idx + 1 ? 'white' : '#333',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            {idx + 1}
                                        </button>
                                    ))}

                                    <button
                                        onClick={() => handlePageChange(currentPage + 1)}
                                        disabled={currentPage === totalPages}
                                        style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #ddd', background: 'white', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer', opacity: currentPage === totalPages ? 0.5 : 1 }}
                                    >
                                        Next
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Mobile Fixed Toggle Bar */}
                <div className={styles.mobileFixedActions}>
                    <div className={styles.mobileSearchWrapper}>
                        <div className={styles.mobileSearchType}>
                            All <ChevronDown size={14} />
                        </div>
                        <input
                            type="text"
                            placeholder="Search"
                            className={styles.mobileSearchInput}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        <Search size={20} color="#999" />
                    </div>
                    <button className={styles.mobileFilterBtn} onClick={() => setIsFilterOpen(true)}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>
                        <span>Filter</span>
                    </button>
                </div>
            </main>
            <Footer />
        </div>
    );
}
