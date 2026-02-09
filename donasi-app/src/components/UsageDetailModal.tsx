import React from 'react';
import { X, Wallet, ChevronDown, Clock } from 'lucide-react';
import styles from './UsageDetailModal.module.css';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    themeColor?: 'amber' | 'emerald';
}

export default function UsageDetailModal({ isOpen, onClose, themeColor = 'amber' }: Props) {
    if (!isOpen) return null;

    const brandColor = themeColor === 'emerald' ? '#10B981' : '#f59e0b';
    const brandBg = themeColor === 'emerald' ? '#ECFDF5' : '#FFF9C4';

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
                <div className={styles.header}>
                    <h2 className={styles.title}>Rincian Penggunaan Dana</h2>
                    <button className={styles.closeBtn} onClick={onClose}><X size={20} /></button>
                </div>

                <div className={styles.content}>
                    {/* Status Dana Section */}
                    <div className={styles.statusBox}>
                        <div className={styles.iconCircle} style={{ background: themeColor === 'emerald' ? '#E1F5FE' : '#FFF3E0' }}>
                            <Wallet size={20} color={brandColor} />
                        </div>
                        <div className={styles.statusText}>
                            <h3>Status Dana Terkumpul</h3>
                            <p>Penggalang dana sudah mengumpulkan dana selama 23 hari.</p>
                        </div>
                    </div>

                    {/* Total Summary */}
                    <div className={styles.summaryRow}>
                        <div className={styles.badge} style={{ background: brandColor }}>100%</div>
                        <span className={styles.summaryLabel}>Dana terkumpul</span>
                        <span className={styles.summaryValue}>Rp. 25.772.303</span>
                    </div>

                    {/* Breakdown Detail */}
                    <div className={styles.breakdownBox} style={{ background: themeColor === 'emerald' ? '#E0F2F1' : '#E8F5E9' }}>
                        <div className={styles.breakdownItem}>
                            <div className={styles.miniBadge} style={{ background: brandColor }}>100%</div>
                            <span>Dana untuk penggalangan dana</span>
                            <span className={styles.itemValue}>Rp 31.109.303</span>
                        </div>
                        <div className={styles.breakdownItem} style={{ paddingLeft: 42 }}>
                            <span>Biaya transaksi dan teknologi*</span>
                            <span className={styles.itemValue}>Rp 893.516</span>
                        </div>
                        <div className={styles.breakdownItem} style={{ paddingLeft: 42 }}>
                            <span>Sudah dicairkan</span>
                            <span className={styles.itemValue}>Rp 500</span>
                        </div>
                        <div className={styles.divider}></div>
                        <div className={styles.breakdownItem} style={{ paddingLeft: 42 }}>
                            <span className={styles.boldLabel}>Belum dicairkan**</span>
                            <span className={styles.boldValue}>Rp 23.873.100</span>
                        </div>
                    </div>

                    {/* Secondary Section */}
                    <div className={styles.accordionHeader}>
                        <div className={styles.grayBadge}>0%</div>
                        <span className={styles.accordionLabel}>Donasi operasional yayasan MataDonasi</span>
                        <ChevronDown size={18} color="#999" />
                    </div>

                    {/* Info Notes */}
                    <div className={styles.infoNotes}>
                        <div className={styles.noteItem}>
                            <span>*</span>
                            <p>
                                Biaya ini 100% dibayarkan kepada pihak ketiga penyedia layanan transaksi digital dan Virtual Account, dompet digital dan QRIS serta layanan notifikasi (SMS, WA & email) dan server. MataDonasi tidak mengambil keuntungan dari layanan ini. <span className={styles.link} style={{ color: brandColor }}>Baca lebih lengkap.</span>
                            </p>
                        </div>
                        <div className={styles.noteItem}>
                            <span>**</span>
                            <p>
                                Dana dapat dicairkan dan dikelola oleh penggalang dana. Jika terdapat donasi yang belum disalurkan/dicairkan <span className={styles.link} style={{ color: brandColor }}>baca selengkapnya di sini.</span>
                            </p>
                        </div>
                    </div>

                    {/* Footer Info */}
                    <div className={styles.lastUpdate}>
                        <Clock size={14} color="#999" />
                        <span>Terakhir diperbarui pada 18 Jan 2026 - 07:53 WIB</span>
                    </div>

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
