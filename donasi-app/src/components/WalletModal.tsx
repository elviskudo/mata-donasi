'use client';

import { useState, useEffect } from 'react';
import { X, Wallet, Plus, ArrowUpRight, ArrowDownLeft, RefreshCcw, CreditCard } from 'lucide-react';
import styles from './WalletModal.module.css';
import Swal from 'sweetalert2';

interface Props {
    isOpen: boolean;
    onClose: () => void;
}

interface Transaction {
    id: string;
    amount: number;
    type: 'TOPUP' | 'SPENDING' | 'REFUND';
    description: string;
    createdAt: string;
    status?: string;
}

const formatToIDR = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
};

export default function WalletModal({ isOpen, onClose }: Props) {
    const [balance, setBalance] = useState(0);
    const [frozenBalance, setFrozenBalance] = useState(0);
    const [lastBank, setLastBank] = useState({ name: '', accNo: '', accName: '' });
    const [savedBanks, setSavedBanks] = useState<any[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [topUpAmount, setTopUpAmount] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen) {
            fetchBalance();
            fetchTransactions();
            fetchSavedBanks();
        }
    }, [isOpen]);

    const fetchSavedBanks = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:3001/wallet/saved-banks', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const response = await res.json();
            setSavedBanks(response.data || response || []);
        } catch (error) {
            console.error("Failed to fetch saved banks", error);
        }
    };

    const fetchBalance = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) return;

            const res = await fetch('http://localhost:3001/wallet/balance', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const response = await res.json();
            const data = response.data || response;
            if (data && data.balance !== undefined) {
                setBalance(Number(data.balance));
                setFrozenBalance(Number(data.frozenBalance || 0));
                setLastBank({
                    name: data.bankName || '',
                    accNo: data.bankAccountNumber || '',
                    accName: data.bankAccountName || ''
                });
            }
        } catch (error) {
            console.error("Failed to fetch balance", error);
        }
    };

    const fetchTransactions = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:3001/wallet/transactions', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const response = await res.json();
            if (response.success) {
                setTransactions(response.data);
            }
        } catch (error) {
            console.error(error);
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

            if (data && data.snapToken) {
                try {
                    //@ts-ignore
                    window.snap.pay(data.snapToken, {
                        onSuccess: async function (result: any) {
                            await fetch(`http://localhost:3001/donations/sync-midtrans/${data.id}`);
                            fetchBalance();
                            fetchTransactions();
                            setTopUpAmount('');
                            Swal.fire({ icon: 'success', title: 'Berhasil', text: 'Top Up Berhasil diproses' });
                        },
                        onPending: async function (result: any) {
                            await fetch(`http://localhost:3001/donations/sync-midtrans/${data.id}`);
                            fetchBalance();
                            fetchTransactions();
                            setTopUpAmount('');
                            Swal.fire({ icon: 'info', title: 'Menunggu', text: 'Selesaikan instruksi pembayaran Anda!' });
                        },
                        onError: function (result: any) {
                            Swal.fire({ icon: 'error', title: 'Gagal', text: 'Pembayaran Top Up dibatalkan/gagal.' });
                        }
                    });
                } catch (e) {
                    if (data.snapRedirectUrl) window.location.href = data.snapRedirectUrl;
                }
            } else if (data && data.balance !== undefined) {
                setBalance(Number(data.balance));
                setTopUpAmount('');
                fetchTransactions();
                Swal.fire({ icon: 'success', title: 'Berhasil', text: 'Top Up Simulasi Berhasil!' });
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

    const handleWithdraw = async () => {
        const availableAmount = balance - frozenBalance;
        const savedBanksHtml = savedBanks.length > 0 ? `
            <div style="margin-top: 25px; border-top: 1px dashed #e2e8f0; pt-4">
                <label style="display: block; font-size: 11px; font-weight: 800; color: #94a3b8; margin: 15px 0 10px 0; text-transform: uppercase; letter-spacing: 0.5px;">Akun Tersimpan</label>
                <div style="display: flex; flex-direction: column; gap: 8px; max-height: 150px; overflow-y: auto; padding-right: 5px;" id="saved-banks-list">
                    ${savedBanks.map((bank, index) => `
                        <div class="saved-bank-card" 
                             data-bank='${JSON.stringify(bank)}'
                             style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px; cursor: pointer; transition: all 0.2s; display: flex; align-items: center; gap: 12px; text-align: left;">
                            <div style="width: 35px; height: 35px; background: #fff; border-radius: 8px; display: flex; align-items: center; justify-content: center; border: 1px solid #f1f5f9;">
                                <span style="font-weight: 800; color: #10b981; font-size: 10px;">${bank.bankName.substring(0, 3).toUpperCase()}</span>
                            </div>
                            <div style="flex: 1;">
                                <div style="font-size: 12px; font-weight: 700; color: #1e293b;">${bank.bankAccountNumber}</div>
                                <div style="font-size: 10px; color: #64748b;">${bank.bankName} • ${bank.bankAccountName}</div>
                            </div>
                            <div style="color: #10b981;">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        ` : '';

        const { value: formValues } = await Swal.fire({
            title: 'Tarik Saldo Kebaikan',
            width: '450px',
            html: `
                <style>
                    .saved-bank-card:hover { border-color: #10b981 !important; background: #f0fdf4 !important; }
                    #saved-banks-list::-webkit-scrollbar { width: 4px; }
                    #saved-banks-list::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
                </style>
                <div style="text-align: left; padding: 10px 5px;">
                    <!-- Balance Summary Box -->
                    <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 12px; margin-bottom: 20px;">
                        <div style="font-size: 11px; color: #166534; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">Saldo Bisa Ditarik</div>
                        <div style="font-size: 20px; font-weight: 800; color: #15803d;">${formatToIDR(availableAmount)}</div>
                        <div style="font-size: 11px; color: #16a34a; margin-top: 4px;">*Min. penarikan Rp 10.000</div>
                    </div>

                    <div style="margin-bottom: 15px;">
                        <label style="display: block; font-size: 12px; font-weight: 700; color: #64748b; margin-bottom: 6px; text-transform: uppercase;">Nominal Penarikan</label>
                        <div style="position: relative;">
                            <span style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; font-weight: 700;">Rp</span>
                            <input id="swal-amount" class="swal2-input" placeholder="0" type="number" 
                                style="margin: 0; width: 100%; padding-left: 40px; height: 45px; border-radius: 10px; border: 1px solid #e2e8f0; font-size: 16px; font-weight: 700;">
                        </div>
                    </div>
                    
                    <div style="margin-bottom: 15px;">
                        <label style="display: block; font-size: 12px; font-weight: 700; color: #64748b; margin-bottom: 6px; text-transform: uppercase;">Nama Bank / E-Wallet</label>
                        <input id="swal-bank" class="swal2-input" placeholder="Contoh: BCA, Mandiri, DANA, GoPay..." value="${lastBank.name}"
                            style="margin: 0; width: 100%; height: 45px; border-radius: 10px; border: 1px solid #e2e8f0; font-size: 14px;">
                    </div>
                    
                    <div style="margin-bottom: 15px;">
                        <label style="display: block; font-size: 12px; font-weight: 700; color: #64748b; margin-bottom: 6px; text-transform: uppercase;">Nomor Rekening / HP</label>
                        <input id="swal-accno" class="swal2-input" placeholder="Wajib sesuai buku tabungan / akun" value="${lastBank.accNo}"
                            style="margin: 0; width: 100%; height: 45px; border-radius: 10px; border: 1px solid #e2e8f0; font-size: 14px;">
                    </div>
                    
                    <div style="margin-bottom: 5px;">
                        <label style="display: block; font-size: 12px; font-weight: 700; color: #64748b; margin-bottom: 6px; text-transform: uppercase;">Nama Pemilik</label>
                        <input id="swal-accname" class="swal2-input" placeholder="Nama lengkap Anda" value="${lastBank.accName}"
                            style="margin: 0; width: 100%; height: 45px; border-radius: 10px; border: 1px solid #e2e8f0; font-size: 14px;">
                    </div>
                    
                    ${savedBanksHtml}
                </div>
            `,
            didOpen: () => {
                const cards = document.querySelectorAll('.saved-bank-card');
                cards.forEach(card => {
                    card.addEventListener('click', () => {
                        const data = JSON.parse(card.getAttribute('data-bank') || '{}');
                        (document.getElementById('swal-bank') as HTMLInputElement).value = data.bankName;
                        (document.getElementById('swal-accno') as HTMLInputElement).value = data.bankAccountNumber;
                        (document.getElementById('swal-accname') as HTMLInputElement).value = data.bankAccountName;

                        // Visual feedback
                        card.classList.add('animate-pulse');
                        setTimeout(() => card.classList.remove('animate-pulse'), 500);
                    });
                });
            },
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'Ajukan Penarikan',
            cancelButtonText: 'Batal',
            confirmButtonColor: '#00BA88',
            cancelButtonColor: '#94a3b8',
            customClass: {
                popup: 'rounded-2xl shadow-xl border-none',
                confirmButton: 'rounded-xl px-8 py-3 font-bold',
                cancelButton: 'rounded-xl px-8 py-3 font-bold'
            },
            preConfirm: () => {
                const amount = (document.getElementById('swal-amount') as HTMLInputElement).value;
                const bankName = (document.getElementById('swal-bank') as HTMLInputElement).value;
                const accNo = (document.getElementById('swal-accno') as HTMLInputElement).value;
                const accName = (document.getElementById('swal-accname') as HTMLInputElement).value;

                if (!amount || Number(amount) < 10000) return Swal.showValidationMessage('Minimal penarikan Rp 10.000');
                if (Number(amount) > availableAmount) return Swal.showValidationMessage('Saldo tidak mencukupi!');
                if (!bankName || !accNo || !accName) return Swal.showValidationMessage('Mohon lengkapi semua data bank!');

                return { amount: Number(amount), bankName, bankAccountNumber: accNo, bankAccountName: accName };
            }
        });

        if (!formValues) return;

        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:3001/wallet/withdraw', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formValues)
            });

            if (res.ok) {
                Swal.fire({ icon: 'success', title: 'Berhasil', text: 'Permintaan tarik dana dikirim. Saldo Anda sementara dibekukan untuk antrean bank.' });
                fetchBalance();
                fetchTransactions();
                fetchSavedBanks();
            } else {
                const error = await res.json();
                Swal.fire({ icon: 'error', title: 'Gagal', text: error.message || 'Gagal mengajukan penarikan' });
            }
        } catch (error) {
            Swal.fire({ icon: 'error', title: 'Error', text: 'Terjadi kesalahan sistem' });
        } finally {
            setLoading(false);
        }
    };
    const handleMockTopUp = async () => {
        const numericAmount = Number(topUpAmount.replace(/\D/g, ''));
        if (!topUpAmount || numericAmount <= 0) return;
        setLoading(true);

        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:3001/wallet/mock-topup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ amount: numericAmount })
            });

            if (res.ok) {
                fetchBalance();
                fetchTransactions();
                setTopUpAmount('');
                Swal.fire({ icon: 'success', title: 'Berhasil', text: 'Top Up Simulasi Berhasil Ditambahkan!' });
            }
        } catch (error) {
            console.error("Top up simulasi failed", error);
        } finally {
            setLoading(false);
        }
    };

    const getFontSize = (val: number) => {
        const formatted = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(val);
        const length = formatted.length;
        if (length > 28) return '14px';
        if (length > 24) return '18px';
        if (length > 20) return '22px';
        if (length > 16) return '28px';
        return '32px';
    };

    if (!isOpen) return null;

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
                <div className={styles.header}>
                    <h2 className={styles.title}>
                        <Wallet size={24} style={{ color: '#10b981' }} />
                        Dompet Kebaikan
                    </h2>
                    <button className={styles.closeBtn} onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

                <div className={styles.content}>
                    <div className={styles.balanceCard}>
                        <div className={styles.balanceLabel}>Saldo Anda</div>
                        <div className={styles.balanceAmount} style={{ fontSize: getFontSize(balance) }}>
                            {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(balance)}
                        </div>
                        {frozenBalance > 0 && (
                            <div className={styles.frozenInfo}>
                                Sedang ditarik: {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(frozenBalance)}
                            </div>
                        )}
                    </div>

                    <div className={styles.topUpSection}>
                        <h3 style={{ fontSize: 13, fontWeight: 800, marginBottom: 16, color: '#475569', textTransform: 'uppercase', letterSpacing: '1px' }}>Top Up Saldo</h3>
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
                                {loading ? '...' : <Plus size={18} strokeWidth={3} />}
                                <span>Bayar</span>
                            </button>
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                                className={styles.mockBtn}
                                onClick={handleMockTopUp}
                                disabled={loading}
                                style={{ flex: 1 }}
                            >
                                <RefreshCcw size={14} className={loading ? 'animate-spin' : ''} />
                                Simulasi Isi
                            </button>
                            <button
                                className={styles.withdrawBtn}
                                onClick={handleWithdraw}
                                disabled={loading}
                                style={{ flex: 1 }}
                            >
                                <CreditCard size={14} />
                                Tarik Dana
                            </button>
                        </div>
                    </div>

                    <div className={styles.historySection}>
                        <h3 style={{ fontSize: 13, fontWeight: 800, marginBottom: 16, color: '#475569', textTransform: 'uppercase', letterSpacing: '1px' }}>Riwayat Transaksi</h3>
                        <div className={styles.historyList}>
                            {transactions.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8', fontSize: 13, background: '#f8fafc', borderRadius: 12, border: '1px dashed #e2e8f0' }}>
                                    Belum ada catatan transaksi
                                </div>
                            ) : (
                                transactions.map(t => {
                                    const isSpending = t.type === 'SPENDING';
                                    const isTopup = t.type === 'TOPUP';
                                    return (
                                        <div key={t.id} className={styles.historyItem}>
                                            <div className={styles.iconBox} style={{
                                                background: isSpending ? '#fff1f2' : isTopup ? '#f0fdf4' : '#f0f9ff',
                                                color: isSpending ? '#f43f5e' : isTopup ? '#10b981' : '#0ea5e9'
                                            }}>
                                                {isSpending ? <ArrowUpRight size={18} /> : <ArrowDownLeft size={18} />}
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <div className={styles.desc} title={t.description}>{t.description}</div>
                                                <div className={styles.date}>
                                                    {new Date(t.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} • {new Date(t.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                                                </div>
                                            </div>
                                            <div className={styles.amount} style={{ color: isSpending ? '#ef4444' : '#10b981' }}>
                                                <div>{isSpending ? '-' : '+'}{new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(t.amount)}</div>
                                                {t.status === 'PENDING' && <span className={styles.status} style={{ color: '#f59e0b' }}>Pending</span>}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 24, textAlign: 'center', lineHeight: 1.5 }}>
                        Sistem pembayaran terenkripsi dan terintegrasi langsung dengan <br /><strong>Midtrans Payment Gateway</strong>.
                    </p>
                </div>
            </div>
        </div>
    );
}
