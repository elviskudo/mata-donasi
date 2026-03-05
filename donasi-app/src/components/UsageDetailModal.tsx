import React, { useState, useEffect } from 'react';
import { X, Wallet, ChevronDown, Clock } from 'lucide-react';
import styles from './UsageDetailModal.module.css';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    campaignId: string;
    themeColor?: 'amber' | 'emerald';
    isZakat?: boolean;
}

import { socket } from '@/utils/socket';

export default function UsageDetailModal({ isOpen, onClose, campaignId, themeColor = 'amber', isZakat = false }: Props) {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [showAllUsage, setShowAllUsage] = useState(false);

    const fetchTransparency = async () => {
        setLoading(true);
        try {
            const res = await fetch(`http://localhost:3001/campaigns/${campaignId}/transparency`);
            if (res.ok) {
                const json = await res.json();
                if (json.data?.usage) {
                    json.data.usage.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
                }
                setData(json.data || json);
            }
        } catch (error) {
            console.error("Failed to fetch transparency data", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen && campaignId) {
            fetchTransparency();
        }
    }, [isOpen, campaignId]);

    useEffect(() => {
        if (!campaignId) return;

        const handleUpdate = ({ campaignId: updatedId }: { campaignId: string }) => {
            if (updatedId === campaignId && isOpen) {
                fetchTransparency();
            }
        };

        socket.on('disbursementUpdate', handleUpdate);
        return () => {
            socket.off('disbursementUpdate', handleUpdate);
        };
    }, [campaignId, isOpen]);

    if (!isOpen) return null;

    const formatIDR = (val: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(val);
    };

    const brandColor = themeColor === 'emerald' ? '#10B981' : '#f59e0b';
    const lastUpdated = data?.updatedAt ? new Date(data.updatedAt).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }) : '---';

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
                <div className={styles.header}>
                    <h2 className={styles.title}>Rincian Penggunaan {isZakat ? 'Zakat' : 'Dana'}</h2>
                    <button className={styles.closeBtn} onClick={onClose}><X size={20} /></button>
                </div>

                <div className={styles.content}>
                    {loading ? (
                        <div style={{ padding: '40px 0', textAlign: 'center', color: '#666' }}>Mengambil rincian data...</div>
                    ) : (
                        <>
                            {/* Status Dana Section */}
                            <div className={styles.statusBox}>
                                <div className={styles.iconCircle} style={{ background: themeColor === 'emerald' ? '#E1F5FE' : '#FFF3E0' }}>
                                    <Wallet size={20} color={brandColor} />
                                </div>
                                <div className={styles.statusText}>
                                    <h3>Status {isZakat ? 'Zakat' : 'Dana'} Terkumpul</h3>
                                    <p>Live Real-time: Data rincian penggunaan sesuai dengan aktivitas pencairan tim lapangan.</p>
                                </div>
                            </div>

                            {/* Total Summary */}
                            <div className={styles.summaryRow}>
                                <div className={styles.badge} style={{ background: brandColor }}>100%</div>
                                <span className={styles.summaryLabel}>{isZakat ? 'Zakat' : 'Dana'} terkumpul</span>
                                <span className={styles.summaryValue}>{formatIDR(data?.totalGross || 0)}</span>
                            </div>

                            {/* Breakdown Detail */}
                            <div className={styles.breakdownBox} style={{ background: themeColor === 'emerald' ? '#E0F2F1' : '#E8F5E9' }}>
                                <div className={styles.breakdownItem}>
                                    <div className={styles.miniBadge} style={{ background: brandColor }}>100%</div>
                                    <span>Dana untuk {isZakat ? 'penerima zakat' : 'pemerima manfaat'}</span>
                                    <span className={styles.itemValue}>{formatIDR(data?.totalGross || 0)}</span>
                                </div>
                                <div className={styles.breakdownItem} style={{ paddingLeft: 42 }}>
                                    <span>Biaya transaksi dan teknologi ({data?.feePercentage}%)*</span>
                                    <span className={styles.itemValue}>{formatIDR(data?.totalFees || 0)}</span>
                                </div>
                                <div className={styles.breakdownItem} style={{ paddingLeft: 42 }}>
                                    <span>Sudah dicairkan</span>
                                    <span className={styles.itemValue}>{formatIDR(data?.totalDisbursed || 0)}</span>
                                </div>
                                <div className={styles.divider}></div>
                                <div className={styles.breakdownItem} style={{ paddingLeft: 42 }}>
                                    <span className={styles.boldLabel}>Dana Tersimpan (Belum Dicairkan)**</span>
                                    <span className={styles.boldValue}>{formatIDR(data?.remaining || 0)}</span>
                                </div>
                            </div>

                            {/* Secondary Section */}
                            <div className={styles.accordionHeader}>
                                <div className={styles.grayBadge}>0%</div>
                                <span className={styles.accordionLabel}>{isZakat ? 'Zakat' : 'Donasi'} operasional yayasan MataDonasi</span>
                                <ChevronDown size={18} color="#999" />
                            </div>

                            {/* Info Notes */}
                            <div className={styles.infoNotes}>
                                <div className={styles.noteItem}>
                                    <span>*</span>
                                    <p>
                                        Biaya ini 100% dibayarkan kepada pihak ketiga penyedia layanan transaksi digital dan Virtual Account, dompet digital dan QRIS serta layanan notifikasi dan server. MataDonasi tidak mengambil keuntungan dari layanan ini. <span className={styles.link} style={{ color: brandColor }}>Baca lebih lengkap.</span>
                                    </p>
                                </div>
                                <div className={styles.noteItem}>
                                    <span>**</span>
                                    <p>
                                        Dana dicairkan bertahap sesuai kebutuhan operasional di lapangan oleh penggalang dana terverifikasi. <span className={styles.link} style={{ color: brandColor }}>Selengkapnya.</span>
                                    </p>
                                </div>
                            </div>

                            {/* Fund Usage History */}
                            {data?.usage && data.usage.length > 0 && (
                                <div className={styles.usageHistory}>
                                    <div className={styles.historyTitleRow}>
                                        <h4>Riwayat Penggunaan Dana</h4>
                                        {data.usage.length > 1 && (
                                            <button
                                                className={styles.seeAllBtn}
                                                onClick={() => setShowAllUsage(!showAllUsage)}
                                                style={{ color: brandColor }}
                                            >
                                                {showAllUsage ? 'Tutup' : `Lihat Semua (${data.usage.length})`}
                                            </button>
                                        )}
                                    </div>

                                    <div className={`${styles.usageItemsList} ${showAllUsage ? styles.expanded : ''}`}>
                                        {(showAllUsage ? data.usage : [data.usage[0]]).map((item: any) => (
                                            <div key={item.id} className={styles.usageItem}>
                                                <div className={styles.usageHeader}>
                                                    <span className={styles.usageDate}>
                                                        {new Date(item.date).toLocaleDateString('id-ID', {
                                                            day: 'numeric',
                                                            month: 'short',
                                                            year: 'numeric',
                                                            hour: '2-digit',
                                                            minute: '2-digit'
                                                        })} WIB
                                                    </span>
                                                    <span className={styles.usageAmount}>{formatIDR(item.amount)}</span>
                                                </div>
                                                <div className={styles.usagePurpose}>
                                                    {item.purpose}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Footer Info */}
                            <div className={styles.lastUpdate}>
                                <Clock size={14} color="#999" />
                                <span>Terakhir diperbarui pada {lastUpdated} WIB</span>
                            </div>
                        </>
                    )}
                </div>

                <div className={styles.footer}>
                    {/* Close Action */}
                    <button
                        className={styles.totalCloseBtn}
                        style={{ background: brandColor }}
                        onClick={onClose}
                    >
                        Tutup
                    </button>
                </div>
            </div>
        </div>
    );
}
