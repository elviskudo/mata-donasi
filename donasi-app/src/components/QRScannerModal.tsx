
'use client';

import { useState, useRef, useEffect } from 'react';
import { X, Camera, SwitchCamera, Info, AlertCircle } from 'lucide-react';
import styles from './QRScannerModal.module.css';
import Swal from 'sweetalert2';

interface Props {
    isOpen: boolean;
    onClose: () => void;
}

export default function QRScannerModal({ isOpen, onClose }: Props) {
    const [status, setStatus] = useState<'IDLE' | 'SCANNING' | 'ERROR'>('IDLE');
    const [scanResult, setScanResult] = useState<string | null>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);

    useEffect(() => {
        if (isOpen) {
            startCamera();
        } else {
            stopCamera();
            setStatus('IDLE');
            setScanResult(null);
        }
        return () => stopCamera();
    }, [isOpen]);

    const startCamera = async () => {
        setStatus('SCANNING');
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' }
            });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                streamRef.current = stream;
            }
        } catch (err) {
            console.error("Camera access error:", err);
            setStatus('ERROR');
        }
    };

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
    };

    const handleSimulateScan = () => {
        // Mock a detected URL (from our generator)
        const mockUrl = `${window.location.origin}/payment/mock?donationId=demo-123&amount=50000&campaignTitle=Donasi%20Kebaikan&campaignId=demo-cam-1`;

        Swal.fire({
            title: 'QR Terdeteksi!',
            text: 'Mengarahkan ke halaman pembayaran...',
            icon: 'success',
            timer: 1500,
            showConfirmButton: false
        }).then(() => {
            onClose();
            window.location.href = mockUrl;
        });
    };

    if (!isOpen) return null;

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
                <div className={styles.header}>
                    <h3 className={styles.title}>Pindai QRIS</h3>
                    <button className={styles.closeBtn} onClick={onClose}><X size={20} /></button>
                </div>

                <div className={styles.body}>
                    <div className={styles.scannerWrapper}>
                        {status === 'SCANNING' && (
                            <>
                                <video ref={videoRef} autoPlay playsInline className={styles.video} />
                                <div className={styles.scanOverlay}>
                                    <div className={styles.cornerTopLeft}></div>
                                    <div className={styles.cornerTopRight}></div>
                                    <div className={styles.cornerBottomLeft}></div>
                                    <div className={styles.cornerBottomRight}></div>
                                    <div className={styles.scanLine}></div>
                                </div>
                            </>
                        )}

                        {status === 'ERROR' && (
                            <div className={styles.errorState}>
                                <AlertCircle size={48} color="#ef4444" />
                                <p>Akses kamera ditolak atau tidak tersedia.</p>
                                <button className={styles.retryBtn} onClick={startCamera}>Coba Lagi</button>
                            </div>
                        )}
                    </div>

                    <div className={styles.infoBox}>
                        <Info size={16} />
                        <p>Posisikan kode QRIS di dalam kotak untuk memindai secara otomatis.</p>
                    </div>

                    <div className={styles.actions}>
                        <button className={styles.simulateBtn} onClick={handleSimulateScan}>
                            <Camera size={18} />
                            Simulasi Deteksi QR
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
