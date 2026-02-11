import React, { useState } from 'react';
import { X, Share2, ChevronUp, ChevronDown } from 'lucide-react';
import styles from './DonationActionModal.module.css';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onDonate: (amount: number, prayer: string) => void;
    themeColor?: 'amber' | 'emerald';
    title?: string;
}

export default function DonationActionModal({ isOpen, onClose, onDonate, themeColor = 'amber', title = 'Donasi' }: Props) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [customAmount, setCustomAmount] = useState('');
    const [prayer, setPrayer] = useState('');

    if (!isOpen) return null;

    const brandColor = themeColor === 'emerald' ? '#10B981' : '#f59e0b';
    const lightBg = themeColor === 'emerald' ? '#ECFDF5' : '#FFF9C4';
    const iconBg = themeColor === 'emerald' ? '#10B981' : '#f59e0b';

    const toggleExpanded = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsExpanded(!isExpanded);
    };

    return (
        <div className={`${styles.overlay} ${isExpanded ? styles.isExpanded : ''}`} onClick={onClose}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
                {/* Mobile Toggle Handle */}
                <div className={styles.mobileHandle} onClick={toggleExpanded}>
                    {isExpanded ? <ChevronDown size={24} /> : <ChevronUp size={24} />}
                    {!isExpanded && <span className={styles.handleLabel}>Tampilkan {title}</span>}
                </div>

                <div className={styles.header}>
                    <button className={styles.closeBtn} onClick={onClose}><X size={24} /></button>
                </div>

                <div className={styles.content}>
                    <div className={styles.collapsibleBody}>
                        <h2 className={styles.title}>Mau ikut bantu?</h2>
                        <p className={styles.subtitle}>Nominal donasimu sangat berarti.</p>

                        <div className={styles.amountGrid}>
                            {[30000, 50000, 100000, 200000].map(amt => (
                                <div
                                    key={amt}
                                    className={`${styles.amountChip} ${Number(customAmount) === amt ? styles.selectedChip : ''}`}
                                    onClick={() => setCustomAmount(amt.toString())}
                                >
                                    Rp {amt.toLocaleString('id-ID')}
                                </div>
                            ))}
                        </div>

                        <div className={styles.separator}>
                            <span>Atau</span>
                        </div>

                        <div className={styles.customAmount}>
                            <span className={styles.currency}>RP.</span>
                            <input
                                type="number"
                                value={customAmount}
                                onChange={(e) => setCustomAmount(e.target.value)}
                                className={styles.amountInput}
                                placeholder="0"
                            />
                        </div>

                        <div className={styles.infoBox} style={{ background: lightBg }}>
                            <div className={styles.infoIcon} style={{ background: iconBg }}>
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                            </div>
                            <p style={{ color: themeColor === 'emerald' ? '#059669' : '#f59e0b' }}>
                                Donasi aman dan transparan. Laporan penggunaan dana akan dikirim ke email.
                            </p>
                        </div>
                    </div>

                    <button
                        className={styles.submitBtn}
                        style={{ background: brandColor }}
                        onClick={() => onDonate(Number(customAmount), prayer)}
                    >
                        {title} Sekarang
                    </button>

                    <div className={styles.collapsibleBody}>
                        <button className={styles.shareBtn}>
                            <Share2 size={20} color="#00BA88" />
                            <span>Bagikan</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
