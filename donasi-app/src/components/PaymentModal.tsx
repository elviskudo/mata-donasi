'use client';

import { useState, useEffect } from 'react';
import { X, Wallet, CreditCard, ArrowRight, Banknote, Heart } from 'lucide-react';
import styles from './PaymentModal.module.css';
import { Toast } from '@/utils/swal';
import Swal from 'sweetalert2';
import { triggerSuccessConfetti } from '@/utils/confetti';
import ShareableStory from './ShareableStory';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    campaignId: string;
    prefilledAmount?: number;
    campaignTitle: string;
    prayerMessage?: string;
    remainingAmount?: number;
    initialStatus?: 'INPUT' | 'SUCCESS';
    initialDonationId?: string | null;
    campaignImage: string;
    isZakat?: boolean;
}

export default function PaymentModal({ isOpen, onClose, campaignId, prefilledAmount = 0, campaignTitle, prayerMessage, remainingAmount, initialStatus = 'INPUT', initialDonationId = null, campaignImage, isZakat = false }: Props) {
    const [amount, setAmount] = useState<number>(remainingAmount && prefilledAmount > remainingAmount ? remainingAmount : prefilledAmount);
    const [method, setMethod] = useState<'WALLET' | 'MIDTRANS'>('WALLET');
    const [loading, setLoading] = useState(false);
    const [balance, setBalance] = useState(0);
    const [status, setStatus] = useState<'INPUT' | 'SUCCESS'>(initialStatus);
    const [donationId, setDonationId] = useState<string | null>(initialDonationId);
    const [finalPrayer, setFinalPrayer] = useState(prayerMessage || '');
    const [guestName, setGuestName] = useState('');
    const [guestPhone, setGuestPhone] = useState('');
    const [guestEmail, setGuestEmail] = useState('');
    const [user, setUser] = useState<any>(null);
    const [isAnonymous, setIsAnonymous] = useState(false);

    // Sync state when props change
    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser && storedUser !== 'undefined') {
            try {
                const userData = JSON.parse(storedUser);
                setUser(userData);
                setGuestName(userData.name);
            } catch (e) {
                console.error(e);
            }
        } else {
            // If not logged in, default to QRIS or BANK
            setMethod('MIDTRANS');
            // Load persistent guest info for "donating again and again"
            setGuestName(localStorage.getItem('guest_name') || '');
            setGuestPhone(localStorage.getItem('guest_phone') || '');
            setGuestEmail(localStorage.getItem('guest_email') || '');
        }

        if (isOpen) {
            // Only sync initialStatus/donId if we're not currently in the middle of a success flow
            // or if the modal just opened
            if (status !== 'SUCCESS') {
                setStatus(initialStatus);
                setDonationId(initialDonationId);

                let finalAmt = prefilledAmount || 0;
                if (remainingAmount !== undefined && finalAmt > remainingAmount) {
                    finalAmt = remainingAmount;
                }
                setAmount(finalAmt);
                setFinalPrayer(prayerMessage || '');
            }
            fetchBalance();
        }
    }, [isOpen, prefilledAmount, prayerMessage, remainingAmount, initialStatus, initialDonationId]);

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
            Swal.fire('Perhatian', `Minimal ${isZakat ? 'zakat' : 'donasi'} Rp 10.000`, 'warning');
            return;
        }

        if (method === 'WALLET') {
            const result = await Swal.fire({
                title: 'Konfirmasi Pembayaran',
                text: `Anda akan berdonasi sebesar Rp ${amount.toLocaleString('id-ID')} menggunakan Saldo Kebaikan. Lanjutkan?`,
                icon: 'question',
                showCancelButton: true,
                confirmButtonColor: '#10B981',
                cancelButtonColor: '#d33',
                confirmButtonText: 'Ya, Bayar Sekarang',
                cancelButtonText: 'Batal'
            });

            if (!result.isConfirmed) return;

            setLoading(true);
            try {
                const token = localStorage.getItem('token');
                if (!token) {
                    Swal.fire('Login Diperlukan', 'Silakan login terlebih dahulu untuk menggunakan Saldo Kebaikan.', 'info');
                    return;
                }

                const res = await fetch('http://localhost:3001/wallet/pay', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ amount, campaignId, prayer: finalPrayer, isAnonymous })
                });

                const data = await res.json();
                if (res.ok) {
                    setDonationId(data.donation?.id || data.data?.donation?.id);
                    setStatus('SUCCESS');
                    triggerSuccessConfetti();
                    fetchBalance(); // Refresh balance after pay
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
            // AUTOMATIC PAYMENT (MIDTRANS) - Supports Guest
            // If anonymous or no name, it will be "Hamba Allah"
            const finalName = isAnonymous ? "Hamba Allah" : (guestName || "Hamba Allah");

            // Persist guest info for convenience if provided
            if (!user) {
                if (guestName) localStorage.setItem('guest_name', guestName);
                if (guestPhone) localStorage.setItem('guest_phone', guestPhone);
                if (guestEmail) localStorage.setItem('guest_email', guestEmail);
            }

            setLoading(true);
            try {
                const payload = {
                    amount,
                    campaignId,
                    prayer: finalPrayer,
                    name: user ? user.name : finalName,
                    email: user ? (user as any).email : guestEmail,
                    phone: user ? (user as any).phoneNumber : guestPhone,
                    isAnonymous
                };

                const token = localStorage.getItem('token');
                const endpoint = token ? 'http://localhost:3001/donations' : 'http://localhost:3001/donations/guest';

                const res = await fetch(endpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                    },
                    body: JSON.stringify({ ...payload, userId: user?.id })
                });

                const resData = await res.json();
                if (res.ok) {
                    const data = resData.data || resData;
                    setDonationId(data.id);

                    if (data.snapToken) {
                        try {
                            // 1. Ensure Snap is loaded with the right environment
                            const snapScript = `https://app${data.midtransMode === 'production' ? '' : '.sandbox'}.midtrans.com/snap/snap.js`;

                            // Check if script already exists
                            let isLoaded = !!(window as any).snap;
                            if (!isLoaded) {
                                await new Promise((resolve, reject) => {
                                    const script = document.createElement('script');
                                    script.src = snapScript;
                                    script.setAttribute('data-client-key', data.midtransClientKey);
                                    script.onload = resolve;
                                    script.onerror = () => reject(new Error("Gagal memat Midtrans Snap UI"));
                                    document.body.appendChild(script);
                                });
                            }

                            //@ts-ignore - Midtrans snap injects globally
                            window.snap.pay(data.snapToken, {
                                onSuccess: async function (result: any) {
                                    await fetch(`http://localhost:3001/donations/sync-midtrans/${data.id}`);
                                    setStatus('SUCCESS');
                                },
                                onPending: async function (result: any) {
                                    await fetch(`http://localhost:3001/donations/sync-midtrans/${data.id}`);
                                    Swal.fire('Instruksi Pembayaran', 'Menunggu pembayaran diselesaikan. Silakan ikuti instruksi.', 'info');
                                    onClose();
                                },
                                onError: function (result: any) {
                                    Swal.fire('Gagal', 'Pembayaran gagal diproses Midtrans.', 'error');
                                },
                                onClose: function () {
                                    Toast.fire({
                                        icon: 'warning',
                                        title: 'Anda menutup popup pembayaran sebelum selesai.'
                                    });
                                }
                            });
                            return;
                        } catch (e) {
                            console.error("Snap error", e);
                            if (data.snapRedirectUrl) {
                                window.location.href = data.snapRedirectUrl;
                                return;
                            }
                        }
                    }

                    // For MIDTRANS, if there is no snapToken and it didn't redirect, something failed
                    Swal.fire('Akses Gateway Gagal', 'Sistem pembayaran belum dapat diakses saat ini.', 'error');
                } else {
                    Swal.fire('Gagal', resData?.message || resData?.error || `Gagal memproses ${isZakat ? 'zakat' : 'donasi'}.`, 'error');
                }
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        }
    };

    const handleSavePrayer = async () => {
        if (!donationId) return;
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://localhost:3001/donations/${donationId}/prayer`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                },
                body: JSON.stringify({ prayer: finalPrayer })
            });

            if (res.ok) {
                await Swal.fire('Tersimpan', 'Doamu telah dikirim dan akan muncul setelah konfirmasi admin.', 'success');
                handleComplete();
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        setDonationId(null);
        setStatus('INPUT');
        setFinalPrayer('');
        setAmount(0);
    };

    const handleComplete = () => {
        onClose();
        window.location.reload();
    };

    if (!isOpen) return null;

    const isPaid = status === 'SUCCESS';

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
                <div className={styles.header}>
                    <h3 className={styles.title}>{status === 'INPUT' ? `Konfirmasi ${isZakat ? 'Zakat' : 'Donasi'}` : `${isZakat ? 'Zakat' : 'Donasi'} Tercatat!`}</h3>
                    <button className={styles.closeBtn} onClick={isPaid ? handleComplete : onClose}><X size={20} /></button>
                </div>

                <div className={styles.content}>
                    {status === 'INPUT' ? (
                        <>
                            <p style={{ marginBottom: 20, fontSize: 14, color: '#666' }}>
                                Untuk: <strong>{campaignTitle}</strong>
                            </p>

                            <h4 className={styles.sectionTitle}>Nominal {isZakat ? 'Zakat' : 'Donasi'}</h4>
                            <div className={styles.amountInputContainer}>
                                <span className={styles.currency}>Rp</span>
                                <input
                                    type="text"
                                    className={styles.amountInput}
                                    value={amount ? amount.toLocaleString('id-ID') : ''}
                                    onChange={(e) => {
                                        const val = e.target.value.replace(/[^0-9]/g, '');
                                        let num = val ? parseInt(val) : 0;
                                        if (remainingAmount !== undefined && num > remainingAmount) {
                                            num = remainingAmount;
                                            Toast.fire({
                                                icon: 'warning',
                                                title: `Maksimal donasi adalah sisa target: Rp ${remainingAmount.toLocaleString('id-ID')}`
                                            });
                                        }
                                        setAmount(num);
                                    }}
                                    placeholder="0"
                                />
                            </div>

                            {!user && method === 'MIDTRANS' && (
                                <div style={{ marginBottom: '24px', background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                                    <h4 className={styles.sectionTitle} style={{ marginBottom: '16px' }}>Data {isZakat ? 'Muzakki' : 'Donatur'} (Guest)</h4>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px' }}>
                                        <input
                                            type="text"
                                            placeholder="Nama Lengkap"
                                            className={styles.amountInput}
                                            style={{ fontSize: '14px', padding: '12px', border: '1px solid #cbd5e1', fontWeight: 500 }}
                                            value={guestName}
                                            onChange={(e) => setGuestName(e.target.value)}
                                        />
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                            <input
                                                type="text"
                                                placeholder="WhatsApp (Opsional)"
                                                className={styles.amountInput}
                                                style={{ fontSize: '14px', padding: '12px', border: '1px solid #cbd5e1', fontWeight: 500 }}
                                                value={guestPhone}
                                                onChange={(e) => setGuestPhone(e.target.value)}
                                            />
                                            <input
                                                type="email"
                                                placeholder="Email (untuk Invoice)"
                                                className={styles.amountInput}
                                                style={{ fontSize: '14px', padding: '12px', border: '1px solid #cbd5e1', fontWeight: 500 }}
                                                value={guestEmail}
                                                onChange={(e) => setGuestEmail(e.target.value)}
                                            />
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
                                            <input
                                                type="checkbox"
                                                id="isAnonymous"
                                                checked={isAnonymous}
                                                onChange={(e) => setIsAnonymous(e.target.checked)}
                                                style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#10B981' }}
                                            />
                                            <label htmlFor="isAnonymous" style={{ fontSize: '13px', color: '#475569', cursor: 'pointer', fontWeight: 500 }}>
                                                Sembunyikan nama saya (Tampilkan sebagai Hamba Allah)
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <h4 className={styles.sectionTitle}>Metode Pembayaran</h4>
                            <div className={styles.methods}>
                                {user && (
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
                                )}

                                <div
                                    className={`${styles.methodCard} ${method === 'MIDTRANS' ? styles.selected : ''}`}
                                    onClick={() => { setMethod('MIDTRANS'); if (!user && method === 'WALLET') setMethod('MIDTRANS'); }}
                                >
                                    <div className={styles.methodIcon}>
                                        <CreditCard size={20} />
                                    </div>
                                    <div className={styles.methodInfo}>
                                        <div className={styles.methodName}>E-Wallet, Transfer & Kartu</div>
                                        <div className={styles.methodDesc}>Gopay, OVO, Dana, VA, Kartu Kredit (Otomatis)</div>
                                    </div>
                                    {method === 'MIDTRANS' && <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#10B981' }}></div>}
                                </div>
                            </div>

                            <button
                                className={styles.payBtn}
                                onClick={handlePay}
                                disabled={loading}
                            >
                                {loading ? 'Memproses...' : `Lanjut Pembayaran ${isZakat ? 'Zakat' : 'Donasi'} `} <ArrowRight size={18} />
                            </button>

                            {method === 'WALLET' && balance < amount && (
                                <p style={{ color: '#ef4444', fontSize: 12, marginTop: 10, textAlign: 'center' }}>
                                    Saldo tidak cukup. Silakan Top Up di menu navbar.
                                </p>
                            )}
                        </>
                    ) : (
                        <div style={{ textAlign: 'center', padding: '10px 0' }}>
                            <div style={{ width: 80, height: 80, background: '#d1fae5', borderRadius: '50%', color: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                                <Heart size={40} fill="currentColor" />
                            </div>
                            <h4 style={{ fontSize: 20, fontWeight: 800, marginBottom: 10 }}>Terima Kasih, Orang Baik!</h4>
                            <p style={{ color: '#666', fontSize: 14, marginBottom: 20 }}>
                                {isZakat ? 'Zakat' : 'Donasi'} sebesar <strong>Rp {amount.toLocaleString('id-ID')}</strong> berhasil dikirimkan.
                            </p>

                            {/* Viral Loop: Share to Instagram */}
                            <div style={{ marginBottom: 25 }}>
                                <ShareableStory
                                    type={isZakat ? 'ZAKAT' : 'DONATION'}
                                    donorName={user ? user.name : (guestName || "Hamba Allah")}
                                    amount={`Rp ${amount.toLocaleString('id-ID')}`}
                                    campaignTitle={campaignTitle}
                                    campaignId={campaignId}
                                    campaignImage={campaignImage}
                                />
                                <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 10 }}>
                                    ✨ Ajak teman-temanmu ikut {isZakat ? 'berzakat' : 'berdonasi'} dengan share ke Story!
                                </p>
                            </div>

                            <div style={{ textAlign: 'left', background: '#f9f9f9', padding: 20, borderRadius: 12, border: '1px solid #eee' }}>
                                <label style={{ display: 'block', fontSize: 13, fontWeight: 700, marginBottom: 10, color: '#333' }}>Tulis Doa atau Dukungan</label>
                                <textarea
                                    className={styles.prayerInput}
                                    placeholder="Tulis doa atau dukunganmu di sini..."
                                    value={finalPrayer}
                                    onChange={(e) => setFinalPrayer(e.target.value)}
                                    rows={4}
                                    style={{ width: '100%', padding: 12, borderRadius: 8, border: '1px solid #ddd', fontSize: 14, fontFamily: 'inherit', resize: 'none', marginBottom: 10 }}
                                />
                                <p style={{ fontSize: 11, color: '#999', lineHeight: 1.4 }}>
                                    * Doa Anda akan ditampilkan di kolom "Doa-doa Orang Baik" setelah dikonfirmasi oleh admin (untuk menghindari pesan spam/negatif).
                                </p>
                            </div>

                            <div style={{ display: 'flex', gap: 12, marginTop: 25 }}>
                                <button
                                    onClick={handleSavePrayer}
                                    disabled={loading}
                                    style={{ flex: 2, padding: '14px', background: '#10B981', color: 'white', border: 'none', borderRadius: 10, fontWeight: 700, cursor: 'pointer' }}
                                >
                                    {loading ? 'Menyimpan...' : 'Kirim Doa'}
                                </button>
                                <button
                                    onClick={handleReset}
                                    style={{ flex: 1.5, padding: '14px', background: isZakat ? '#ecfdf5' : '#fff9c4', color: isZakat ? '#10B981' : '#f59e0b', border: `1px solid ${isZakat ? '#d1fae5' : '#fff176'}`, borderRadius: 10, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                                >
                                    <Heart size={16} fill="currentColor" /> {isZakat ? 'Zakat Lagi' : 'Donasi Lagi'}
                                </button>
                                <button
                                    onClick={handleComplete}
                                    style={{ flex: 1, padding: '14px', background: 'white', color: '#666', border: '1px solid #ddd', borderRadius: 10, fontWeight: 600, cursor: 'pointer' }}
                                >
                                    Selesai
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div >
    );
}
