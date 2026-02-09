'use client';

import { useState, useEffect } from 'react';
import { X, Wallet, CreditCard, ArrowRight, Banknote } from 'lucide-react';
import styles from './PaymentModal.module.css';
import Swal from 'sweetalert2';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    campaignId: string;
    prefilledAmount?: number;
    campaignTitle: string;
}

export default function PaymentModal({ isOpen, onClose, campaignId, prefilledAmount = 0, campaignTitle }: Props) {
    const [amount, setAmount] = useState<number>(prefilledAmount);
    const [method, setMethod] = useState<'WALLET' | 'BANK' | 'QRIS'>('WALLET');
    const [loading, setLoading] = useState(false);
    const [balance, setBalance] = useState(0);

    // Sync state when props change
    useEffect(() => {
        if (isOpen) {
            setAmount(prefilledAmount || 0);
            fetchBalance();
        }
    }, [isOpen, prefilledAmount]);

    const fetchBalance = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) return;
            const res = await fetch('http://localhost:3001/wallet/balance', {
                headers: { Authorization: `Bearer ${token}` }
            });
            const response = await res.json();
            const data = response.data || response;
            if (data && data.balance !== undefined) setBalance(Number(data.balance));
        } catch (e) {
            console.error(e);
        }
    };

    const handlePay = async () => {
        if (amount < 10000) {
            Swal.fire('Perhatian', 'Minimal donasi Rp 10.000', 'warning');
            return;
        }

        if (method === 'WALLET') {
            setLoading(true);
            try {
                const token = localStorage.getItem('token');
                if (!token) {
                    Swal.fire('Login Diperlukan', 'Silakan login terlebih dahulu.', 'info');
                    // redirect logic here if needed
                    return;
                }

                const res = await fetch('http://localhost:3001/wallet/pay', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ amount, campaignId })
                });

                const data = await res.json();
                if (res.ok) {
                    await Swal.fire('Terima Kasih!', 'Donasi Berhasil! Terima kasih orang baik.', 'success');
                    onClose();
                    window.location.reload();
                } else {
                    Swal.fire('Gagal', data.message || "Pembayaran Gagal. Saldo mungkin tidak cukup.", 'error');
                }
            } catch (e) {
                console.error(e);
                Swal.fire('Oops...', 'Terjadi kesalahan koneksi.', 'error');
            } finally {
                setLoading(false);
            }
        } else {
            Swal.fire('Info', "Metode pembayaran ini belum tersedia. Silakan gunakan Saldo Kebaikan (Simulasi).", 'info');
        }
    };

    if (!isOpen) return null;

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
                <div className={styles.header}>
                    <h3 className={styles.title}>Konfirmasi Donasi</h3>
                    <button className={styles.closeBtn} onClick={onClose}><X size={20} /></button>
                </div>

                <div className={styles.content}>
                    <p style={{ marginBottom: 20, fontSize: 14, color: '#666' }}>
                        Untuk: <strong>{campaignTitle}</strong>
                    </p>

                    <h4 className={styles.sectionTitle}>Nominal Donasi</h4>
                    <div className={styles.amountInputContainer}>
                        <span className={styles.currency}>Rp</span>
                        <input
                            type="text"
                            className={styles.amountInput}
                            value={amount ? amount.toLocaleString('id-ID') : ''}
                            onChange={(e) => {
                                const val = e.target.value.replace(/[^0-9]/g, '');
                                setAmount(val ? parseInt(val) : 0);
                            }}
                            placeholder="0"
                        />
                    </div>

                    <h4 className={styles.sectionTitle}>Metode Pembayaran</h4>
                    <div className={styles.methods}>
                        {/* Fake Money Wallet */}
                        <div
                            className={`${styles.methodCard} ${method === 'WALLET' ? styles.selected : ''}`}
                            onClick={() => setMethod('WALLET')}
                        >
                            <div className={styles.methodIcon} style={{ background: '#d1fae5', color: '#10B981' }}>
                                <Wallet size={20} />
                            </div>
                            <div className={styles.methodInfo}>
                                <div className={styles.methodName}>Saldo Kebaikan</div>
                                <div className={styles.methodDesc}>
                                    Saldo: {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(balance)}
                                </div>
                            </div>
                            {method === 'WALLET' && <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#10B981' }}></div>}
                        </div>

                        {/* Other Methods */}
                        <div
                            className={`${styles.methodCard} ${method === 'QRIS' ? styles.selected : ''}`}
                            onClick={() => setMethod('QRIS')}
                        >
                            <div className={styles.methodIcon}>
                                <CreditCard size={20} />
                            </div>
                            <div className={styles.methodInfo}>
                                <div className={styles.methodName}>QRIS (Gopay/OVO/Dana)</div>
                                <div className={styles.methodDesc}>Scan kode QR</div>
                            </div>
                        </div>

                        <div
                            className={`${styles.methodCard} ${method === 'BANK' ? styles.selected : ''}`}
                            onClick={() => setMethod('BANK')}
                        >
                            <div className={styles.methodIcon}>
                                <Banknote size={20} />
                            </div>
                            <div className={styles.methodInfo}>
                                <div className={styles.methodName}>Transfer Bank</div>
                                <div className={styles.methodDesc}>BCA, Mandiri, BNI, BRI</div>
                            </div>
                        </div>
                    </div>

                    <button
                        className={styles.payBtn}
                        onClick={handlePay}
                        disabled={loading}
                    >
                        {loading ? 'Memproses...' : (
                            <>
                                Bayar Sekarang <ArrowRight size={18} />
                            </>
                        )}
                    </button>

                    {method === 'WALLET' && balance < amount && (
                        <p style={{ color: '#ef4444', fontSize: 12, marginTop: 10, textAlign: 'center' }}>
                            Saldo tidak cukup. Silakan Top Up di menu navbar.
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
