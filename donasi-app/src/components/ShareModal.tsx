
'use client';

import React, { useState } from 'react';
import { X, Copy, Link as LinkIcon, Facebook, Twitter, Mail } from 'lucide-react';
import styles from './ShareModal.module.css';
import Swal from 'sweetalert2';

interface ShareModalProps {
    isOpen: boolean;
    onClose: () => void;
    campaignTitle: string;
}

export default function ShareModal({ isOpen, onClose, campaignTitle }: ShareModalProps) {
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

    const sharePlatforms = [
        {
            name: 'WhatsApp',
            icon: '💬',
            color: '#25D366',
            action: () => window.open(`https://wa.me/?text=${encodeURIComponent(`Mari bantu: ${campaignTitle} - ${shareUrl}`)}`, '_blank')
        },
        {
            name: 'Facebook',
            icon: <Facebook size={20} />,
            color: '#1877F2',
            action: () => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, '_blank')
        },
        {
            name: 'Twitter',
            icon: <Twitter size={20} />,
            color: '#1DA1F2',
            action: () => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Mari bantu: ${campaignTitle}`)}&url=${encodeURIComponent(shareUrl)}`, '_blank')
        }
    ];

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
                <div className={styles.header}>
                    <h3 className={styles.title}>Bagikan Kebaikan</h3>
                    <button className={styles.closeBtn} onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

                <div className={styles.body}>
                    <p className={styles.description}>Bantu lebih banyak orang mengetahui penggalangan dana ini</p>

                    <div className={styles.platformGrid}>
                        {sharePlatforms.map((platform, idx) => (
                            <button key={idx} className={styles.platformBtn} onClick={platform.action}>
                                <div className={styles.iconCircle} style={{ backgroundColor: platform.color }}>
                                    {platform.icon}
                                </div>
                                <span>{platform.name}</span>
                            </button>
                        ))}
                    </div>

                    <div className={styles.copyArea}>
                        <div className={styles.urlDisplay}>{shareUrl}</div>
                        <button className={styles.copyBtn} onClick={copyToClipboard}>
                            <Copy size={18} />
                            Salin
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
