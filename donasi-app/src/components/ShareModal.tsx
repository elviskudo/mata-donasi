
'use client';

import React from 'react';
import { X, Copy } from 'lucide-react';
import styles from './ShareModal.module.css';
import Swal from 'sweetalert2';
import ShareableStory from './ShareableStory';

interface ShareModalProps {
    isOpen: boolean;
    onClose: () => void;
    campaignTitle: string;
    collected: string;
    target: string;
    campaignId: string;
    campaignImage: string;
    isZakat?: boolean;
}

export default function ShareModal({ isOpen, onClose, campaignTitle, collected, target, campaignId, campaignImage, isZakat = false }: ShareModalProps) {
    if (!isOpen) return null;

    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

    const copyToClipboard = async () => {
        try {
            await navigator.clipboard.writeText(shareUrl);
            Swal.fire({
                icon: 'success',
                title: 'Link Berhasil Disalin!',
                text: 'Silakan bagikan ke teman-temanmu.',
                timer: 2000,
                showConfirmButton: false,
                toast: true,
                position: 'top-end'
            });
        } catch (err) {
            console.error('Failed to copy: ', err);
        }
    };

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
                <div className={styles.header}>
                    <h3 className={styles.title}>Bagikan {isZakat ? 'Zakat' : 'Kebaikan'}</h3>
                    <button className={styles.closeBtn} onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

                <div className={styles.body}>
                    <p className={styles.description}>Klik untuk mulai berbagi {isZakat ? 'zakat' : 'kebaikan'}:</p>

                    <div style={{ marginBottom: '24px' }}>
                        <ShareableStory
                            type={isZakat ? 'ZAKAT' : 'CAMPAIGN'}
                            campaignTitle={campaignTitle}
                            campaignId={campaignId}
                            campaignImage={campaignImage}
                        />
                    </div>

                    <div className={styles.copyArea}>
                        <div className={styles.urlDisplay}>{shareUrl}</div>
                        <button className={styles.copyBtn} onClick={copyToClipboard}>
                            <Copy size={16} />
                            Salin Link
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
