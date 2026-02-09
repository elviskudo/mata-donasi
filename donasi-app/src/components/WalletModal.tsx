'use client';

import { useState, useEffect } from 'react';
import { X, Wallet, Plus } from 'lucide-react';
import styles from './WalletModal.module.css';
import Swal from 'sweetalert2';

interface Props {
    isOpen: boolean;
    onClose: () => void;
}

export default function WalletModal({ isOpen, onClose }: Props) {
    const [balance, setBalance] = useState(0);
    const [topUpAmount, setTopUpAmount] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen) {
            fetchBalance();
        }
    }, [isOpen]);

    const fetchBalance = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) return;

            const res = await fetch('http://localhost:3001/wallet/balance', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const response = await res.json();
            const data = response.data || response;
            if (data && data.balance !== undefined) {
                setBalance(Number(data.balance));
            }
        } catch (error) {
            console.error("Failed to fetch balance", error);
        }
    };

    const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawValue = e.target.value.replace(/\D/g, '');
        if (!rawValue) {
            setTopUpAmount('');
            return;
        }

        const formatted = new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(Number(rawValue));

        setTopUpAmount(formatted);
    };

    const handleTopUp = async () => {
        const numericAmount = Number(topUpAmount.replace(/\D/g, ''));
        if (!topUpAmount || numericAmount <= 0) return;
        setLoading(true);

        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:3001/wallet/topup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ amount: numericAmount })
            });

            const response = await res.json();
            const data = response.data || response;

            if (data && data.balance !== undefined) {
                setBalance(Number(data.balance));
                setTopUpAmount('');
                Swal.fire({ icon: 'success', title: 'Berhasil', text: 'Top Up Berhasil!' });
            } else {
                if (response.message) Swal.fire({ icon: 'info', text: response.message });
            }
        } catch (error) {
            console.error("Top up failed", error);
            Swal.fire({ icon: 'error', title: 'Gagal', text: 'Gagal melakukan Top Up' });
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
                <div className={styles.header}>
                    <h2 className={styles.title}>
                        <Wallet size={24} className="text-emerald-500" />
                        Dompet Kebaikan
                    </h2>
                    <button className={styles.closeBtn} onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

                <div className={styles.balanceCard}>
                    <div className={styles.balanceLabel}>Saldo Anda</div>
                    <div className={styles.balanceAmount}>
                        {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(balance)}
                    </div>
                </div>

                <div className={styles.topUpSection}>
                    <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Isi Saldo (Uang Bohongan)</h3>
                    <div className={styles.inputGroup}>
                        <input
                            type="text"
                            className={styles.input}
                            placeholder="Rp 0"
                            value={topUpAmount}
                            onChange={handleAmountChange}
                        />
                        <button
                            className={styles.topUpBtn}
                            onClick={handleTopUp}
                            disabled={loading}
                        >
                            {loading ? '...' : <Plus size={20} />}
                            Isi Saldo
                        </button>
                    </div>
                    <p style={{ fontSize: 12, color: '#666', marginTop: 8 }}>
                        *Fitur ini hanya simulasi untuk menguji pembayaran dengan saldo dompet.
                    </p>
                </div>
            </div>
        </div>
    );
}
