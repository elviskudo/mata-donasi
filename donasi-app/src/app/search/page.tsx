"use client";

import { useSearchParams } from 'next/navigation';
import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { Search, ChevronDown, User, Clock, TrendingUp } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import styles from './search.module.css';

interface Campaign {
    id: string;
    title: string;
    description: string;
    currentAmount: string | number;
    targetAmount: string | number;
    imageUrl?: string;
    category: 'DONASI_UMUM' | 'ZAKAT' | 'GALANG_DANA';
    categoryDetail?: string;
    createdAt: string;
    deadline?: string;
    isLive?: boolean;
    _count?: {
        donations: number;
        updates: number;
    };
}

const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(amount));
};

function SearchResults() {
    const searchParams = useSearchParams();
    const initialQuery = searchParams.get('q') || '';
    const [searchTerm, setSearchTerm] = useState(initialQuery);
    const [selectedType, setSelectedType] = useState('Semua');
    const [isFilterOpen, setIsFilterOpen] = useState(false);

    // Filter states
    const filterTypes = ['Semua', 'Zakat', 'Donasi', 'Galang Dana', 'Mendesak', 'Medis', 'Pendidikan', 'Bencana'];
    const [minDays, setMinDays] = useState('');
    const [maxDays, setMaxDays] = useState('');

    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setSearchTerm(initialQuery);
    }, [initialQuery]);

    useEffect(() => {
        const fetchCampaigns = async () => {
            setLoading(true);
            try {
                const res = await fetch('http://localhost:3001/campaigns');
                if (res.ok) {
                    const response = await res.json();
                    if (response.success && Array.isArray(response.data)) {
                        setCampaigns(response.data);
                    }
                }
            } catch (error) {
                console.error("Failed to fetch campaigns", error);
            } finally {
                setLoading(false);
            }
        };

        fetchCampaigns();
    }, []);

    const sortedCampaigns = campaigns.filter(c => {
        // Filter by Search Term
        const matchesSearch = c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (c.categoryDetail && c.categoryDetail.toLowerCase().includes(searchTerm.toLowerCase()));

        // Filter by Type/Category
        let matchesType = true;
        if (selectedType !== 'Semua') {
            if (selectedType === 'Zakat') {
                matchesType = c.category === 'ZAKAT';
            } else if (selectedType === 'Donasi') {
                matchesType = c.category === 'DONASI_UMUM';
            } else if (selectedType === 'Galang Dana') {
                matchesType = c.category === 'GALANG_DANA';
            } else if (selectedType === 'Mendesak') {
                matchesType = c.categoryDetail === 'Mendesak';
            } else {
                matchesType = c.categoryDetail?.toLowerCase() === selectedType.toLowerCase();
            }
        }

        // Filter by Deadline (Days Left)
        let matchesDeadline = true;
        let daysLeft = 0;
        if (c.deadline) {
            const diffTime = new Date(c.deadline).getTime() - new Date().getTime();
            daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        }

        if (minDays && daysLeft < parseInt(minDays)) matchesDeadline = false;
        if (maxDays && daysLeft > parseInt(maxDays)) matchesDeadline = false;

        return matchesSearch && matchesType && matchesDeadline;
    }).sort((a, b) => {
        const currentA = Number(a.currentAmount || 0);
        const targetA = Number(a.targetAmount || 0);
        const isReachedA = targetA > 0 && currentA >= targetA;

        const currentB = Number(b.currentAmount || 0);
        const targetB = Number(b.targetAmount || 0);
        const isReachedB = targetB > 0 && currentB >= targetB;

        // 1. Put reached campaigns at the bottom
        if (isReachedA && !isReachedB) return 1;
        if (!isReachedA && isReachedB) return -1;

        // 2. Sort by Highest currentAmount (Total Terkumpul Terbanyak)
        if (currentB !== currentA) return currentB - currentA;

        // 3. Sort by Shortest Deadline
        if (a.deadline && b.deadline) {
            return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
        }
        if (a.deadline) return -1;
        if (b.deadline) return 1;

        return 0;
    });

    const filteredCampaigns = sortedCampaigns;

    return (
        <div className="container">
            <div className={styles.layout}>
                {/* Sidebar Filter */}
                <aside className={`${styles.sidebar} ${isFilterOpen ? styles.sidebarOpen : ''}`}>
                    <div className={styles.mobileHeader}>
                        <h2 className={styles.mobileHeaderTitle}>Filter</h2>
                        <button className={styles.closeFilterBtn} onClick={() => setIsFilterOpen(false)}>
                            <ChevronDown size={24} />
                        </button>
                    </div>

                    <div className={styles.filterSection}>
                        <h3 className={styles.filterTitle}>Kategori</h3>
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

                    <button className={styles.applyBtn} onClick={() => setIsFilterOpen(false)}>Terapkan</button>
                </aside>

                {/* Main Content */}
                <div className={styles.content}>
                    {/* Search Bar matching Donasi Page Style */}
                    <div className={styles.searchBar}>
                        <div className={styles.searchType}>
                            All <ChevronDown size={14} />
                        </div>
                        <input
                            type="text"
                            placeholder="Cari program donasi atau zakat..."
                            className={styles.searchInput}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        <Search className={styles.searchIcon} size={20} />
                    </div>

                    {loading ? (
                        <div className={styles.loading}>Memuat hasil...</div>
                    ) : filteredCampaigns.length > 0 ? (
                        <div className={styles.grid}>
                            {filteredCampaigns.map((camp) => {
                                const current = Number(camp.currentAmount);
                                const target = Number(camp.targetAmount);
                                const percentage = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
                                const isZakat = camp.category === 'ZAKAT';

                                let daysLeft = 0;
                                if (camp.deadline) {
                                    const diffTime = new Date(camp.deadline).getTime() - new Date().getTime();
                                    daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                                }
                                if (daysLeft < 0) daysLeft = 0;

                                return (
                                    <Link href={`/donasi/${camp.id}`} key={camp.id} className={styles.card}>
                                        <div className={styles.imageContainer}>
                                            <img
                                                src={camp.imageUrl ? (camp.imageUrl.startsWith('http') ? camp.imageUrl : `http://localhost:3001${camp.imageUrl}`) : '/campaign.png'}
                                                alt={camp.title}
                                                className={styles.cardImage}
                                                onError={(e) => e.currentTarget.src = '/campaign.png'}
                                            />
                                            <div className={styles.tagWrapper}>
                                                <span className={`${styles.categoryTag} ${isZakat ? styles.tagZakat : styles.tagDonasi}`}>
                                                    {isZakat ? 'ZAKAT' : (camp.categoryDetail || 'DONASI')}
                                                </span>

                                                {camp.isLive && (
                                                    <span className={styles.liveBadge}>
                                                        <span className={styles.liveDot}></span>
                                                        LIVE
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className={styles.cardContent}>
                                            <h3 className={styles.cardTitle}>{camp.title}</h3>

                                            <div className={styles.progressBar}>
                                                <div
                                                    className={styles.progressFill}
                                                    style={{ width: `${percentage}%`, backgroundColor: isZakat ? '#10b981' : '#00BA88' }}
                                                ></div>
                                            </div>

                                            <div className={styles.stats}>
                                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                    <span style={{ fontSize: 10, color: '#999' }}>Terkumpul</span>
                                                    <span className={styles.amount}>{formatCurrency(current)}</span>
                                                </div>
                                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                                                    <span style={{ fontSize: 10, color: '#999' }}>Sisa hari</span>
                                                    <span className={styles.days}>{daysLeft}</span>
                                                </div>
                                            </div>

                                            <button className={`${styles.donateBtn} ${isZakat ? styles.btnZakat : ''}`}>
                                                Donasi
                                            </button>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    ) : (
                        <div className={styles.emptyState}>
                            <h3>Tidak ditemukan hasil untuk "{searchTerm}"</h3>
                            <p>Coba gunakan kata kunci lain atau ubah filter.</p>
                        </div>
                    )}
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
        </div>
    );
}

export default function SearchPage() {
    return (
        <main className={styles.main}>
            <Navbar />
            <div style={{ padding: '50px 0', minHeight: '80vh' }}>
                <Suspense fallback={<div>Loading...</div>}>
                    <SearchResults />
                </Suspense>
            </div>
            <Footer />
        </main>
    );
}
