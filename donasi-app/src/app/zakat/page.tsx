'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, ChevronDown, Calculator } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import styles from './zakat.module.css';
import PaymentModal from '@/components/PaymentModal';

export default function ZakatPage() {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedType, setSelectedType] = useState('Semua');
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const filterTypes = ['Semua', 'Mendesak', 'Membutuhkan', 'Sosial', 'Kesehatan', 'Lainnya'];

    interface Campaign {
        id: string;
        title: string;
        org: string;
        collected: string;
        days: number;
        percent: number;
        image: string;
        description: string;
        urgent: boolean;
        categoryDetail?: string;
        updatesCount: number;
    }

    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

    const handleZakatClick = (e: React.MouseEvent, campaign: Campaign) => {
        e.preventDefault();
        e.stopPropagation();
        setSelectedCampaign(campaign);
        setIsPaymentModalOpen(true);
    };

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
                            org: "Umat (Default)",
                            collected: new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(current),
                            days: daysLeft,
                            percent: percentage,
                            image: imageUrl,
                            description: item.description,
                            urgent: item.categoryDetail === 'Mendesak' || (daysLeft < 5 && percentage < 80),
                            categoryDetail: item.categoryDetail,
                            updatesCount: item._count?.updates || 0
                        };
                    });

                    setCampaigns(mappedData);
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

        return matchesSearch && matchesType && matchesDeadline;
    });

    return (
        <div style={{ background: '#FAFAFA', minHeight: '100vh' }}>
            <Navbar />
            <main className={styles.main}>
                <div className="container">
                    <div className={styles.layout}>
                        {/* Sidebar */}
                        <aside className={`${styles.sidebar} ${isFilterOpen ? styles.sidebarOpen : ''}`}>
                            <div className={styles.mobileHeader}>
                                <h2 className={styles.mobileHeaderTitle}>Filter</h2>
                                <button className={styles.closeFilterBtn} onClick={() => setIsFilterOpen(false)}>
                                    <ChevronDown size={24} />
                                </button>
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

                            {/* Tenggat Waktu */}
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
                                        <input type="text" placeholder="RP 120.000.000" className={styles.inputField} />
                                    </div>
                                    <div className={styles.inputLabel}>
                                        <span className={styles.labelName}>Sampai</span>
                                        <input type="text" placeholder="RP 120.000.000" className={styles.inputField} />
                                    </div>
                                </div>
                            </div>

                            <button className={styles.applyBtn} onClick={() => setIsFilterOpen(false)}>Terapkan</button>
                        </aside>

                        {/* Main Content */}
                        <div className={styles.content}>
                            <div className={styles.searchBar}>
                                <div className={styles.searchType}>
                                    All <ChevronDown size={14} />
                                </div>
                                <input
                                    type="text"
                                    placeholder="Search"
                                    className={styles.searchInput}
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                                <Search className={styles.searchIcon} size={20} />
                            </div>

                            <div className={styles.gridContainer}>
                                <div className={styles.grid}>
                                    {filteredCampaigns.map((c) => (
                                        <Link href={`/donasi/${c.id}`} key={c.id} className={styles.card}>
                                            <div className={styles.imageContainer}>
                                                <img
                                                    src={c.image}
                                                    alt={c.title}
                                                    className={styles.cardImage}
                                                    onError={(e) => e.currentTarget.src = '/campaign.png'}
                                                />

                                                <div className={styles.tagWrapper}>
                                                    {c.urgent && (
                                                        <span className={styles.categoryTag}>
                                                            Mendesak
                                                        </span>
                                                    )}

                                                    {c.updatesCount > 0 && (
                                                        <span className={styles.liveBadge}>
                                                            <span className={styles.liveDot}></span>
                                                            LIVE REPORT
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className={styles.cardContent}>
                                                <h3 className={styles.cardTitle}>{c.title}</h3>
                                                <div className={styles.org}>
                                                    <div className={styles.orgAvatar}></div>
                                                    <span>{c.org}</span>
                                                </div>
                                                <p className={styles.cardDesc}>{c.description}</p>

                                                <div className={styles.progressBar}>
                                                    <div className={styles.progressFill} style={{ width: `${c.percent}%` }}></div>
                                                </div>

                                                <div className={styles.stats}>
                                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                        <span style={{ fontSize: 10, color: '#999' }}>Terkumpul</span>
                                                        <span className={styles.amount}>{c.collected}</span>
                                                    </div>
                                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                                                        <span style={{ fontSize: 10, color: '#999' }}>Sisa hari</span>
                                                        <span className={styles.days}>{c.days}</span>
                                                    </div>
                                                </div>

                                                <button
                                                    className={styles.zakatBtn}
                                                    onClick={(e) => handleZakatClick(e, c)}
                                                >
                                                    Zakat Sekarang
                                                </button>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </div>

                            {selectedCampaign && (
                                <PaymentModal
                                    isOpen={isPaymentModalOpen}
                                    onClose={() => setIsPaymentModalOpen(false)}
                                    campaignId={selectedCampaign.id}
                                    campaignTitle={selectedCampaign.title}
                                    prefilledAmount={0}
                                />
                            )}

                            <button className={styles.calcBtn}>
                                <Calculator size={24} /> Calculator Zakat
                            </button>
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
