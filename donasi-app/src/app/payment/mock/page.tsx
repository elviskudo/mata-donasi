
'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ShieldCheck, Smartphone, ArrowLeft, CheckCircle2 } from 'lucide-react';
import Swal from 'sweetalert2';

function MockPaymentContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const [isPaid, setIsPaid] = useState(false);
    const [loading, setLoading] = useState(false);

    const donationId = searchParams.get('donationId');
    const amount = searchParams.get('amount');
    const campaignTitle = searchParams.get('campaignTitle');
    const donorName = searchParams.get('name') || 'Orang Baik';

    const handlePayment = async () => {
        setLoading(true);
        // Simulate processing
        setTimeout(async () => {
            try {
                // In a real app, this would be a real API call to confirm payment
                const res = await fetch(`http://localhost:3001/donations/${donationId}/confirm-mock`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' }
                });

                // Even if the backend endpoint doesn't exist yet, we'll simulate success for "functional" feel
                setIsPaid(true);
                setLoading(false);

                Swal.fire({
                    title: 'Pembayaran Berhasil!',
                    text: 'Terima kasih atas donasi Anda.',
                    icon: 'success',
                    timer: 2000,
                    showConfirmButton: false
                }).then(() => {
                    // Redirect back to campaign page or success page
                    const finalAmount = amount || '0';
                    window.location.href = `/donasi/${searchParams.get('campaignId')}?status=success&donationId=${donationId}&amount=${finalAmount}`;
                });
            } catch (error) {
                console.error(error);
                setIsPaid(true); // Fallback to success for demo
                setLoading(false);
            }
        }, 1500);
    };

    if (isPaid) {
        return (
            <div style={{ minHeight: '100vh', background: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px', textAlign: 'center' }}>
                <div style={{ width: '80px', height: '80px', background: '#e8f5e9', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
                    <CheckCircle2 size={48} color="#2e7d32" />
                </div>
                <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#1b5e20', marginBottom: '8px' }}>Pembayaran Berhasil</h1>
                <p style={{ color: '#666', marginBottom: '32px' }}>Donasi Anda telah kami terima.</p>
                <button
                    onClick={() => window.location.href = '/'}
                    style={{ width: '100%', maxWidth: '300px', padding: '14px', background: '#10B981', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 700, fontSize: '16px' }}
                >
                    Kembali ke Beranda
                </button>
            </div>
        );
    }

    return (
        <div style={{ minHeight: '100vh', background: '#f5f5f5', fontFamily: 'sans-serif' }}>
            {/* Header */}
            <div style={{ background: '#fff', padding: '16px', display: 'flex', alignItems: 'center', borderBottom: '1px solid #eee', position: 'sticky', top: 0, zIndex: 10 }}>
                <ArrowLeft size={24} style={{ marginRight: '16px', cursor: 'pointer' }} onClick={() => router.back()} />
                <h1 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>Pembayaran QRIS</h1>
            </div>

            <div style={{ maxWidth: '500px', margin: '0 auto', padding: '20px' }}>
                {/* Merchant Info */}
                <div style={{ background: '#fff', borderRadius: '16px', padding: '20px', marginBottom: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
                        <div style={{ width: '48px', height: '48px', background: '#00BA88', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', marginRight: '12px' }}>
                            <Smartphone size={24} />
                        </div>
                        <div>
                            <div style={{ fontSize: '12px', color: '#888', fontWeight: 600 }}>METODE PEMBAYARAN</div>
                            <div style={{ fontSize: '16px', fontWeight: 700 }}>MATADONASI - QRIS</div>
                        </div>
                    </div>

                    <div style={{ borderTop: '1px dashed #eee', paddingTop: '16px' }}>
                        <div style={{ fontSize: '12px', color: '#888', marginBottom: '4px' }}>DONASI UNTUK</div>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: '#333', marginBottom: '12px' }}>{campaignTitle || 'Kampanye Kebaikan'}</div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '14px', color: '#666' }}>Total Bayar</span>
                            <span style={{ fontSize: '20px', fontWeight: 800, color: '#00BA88' }}>
                                Rp {Number(amount).toLocaleString('id-ID')}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Secure Info */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: '#666', fontSize: '12px', marginBottom: '32px' }}>
                    <ShieldCheck size={16} color="#00BA88" />
                    Pembayaran Aman & Terenkripsi
                </div>

                {/* Action */}
                <button
                    onClick={handlePayment}
                    disabled={loading}
                    style={{
                        width: '100%',
                        padding: '16px',
                        background: '#00BA88',
                        color: 'white',
                        border: 'none',
                        borderRadius: '16px',
                        fontWeight: 700,
                        fontSize: '18px',
                        boxShadow: '0 4px 12px rgba(0, 186, 136, 0.3)',
                        cursor: loading ? 'not-allowed' : 'pointer',
                        opacity: loading ? 0.7 : 1
                    }}
                >
                    {loading ? 'Memproses...' : 'BAYAR SEKARANG'}
                </button>

                <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '12px', color: '#999', lineHeight: 1.5 }}>
                    Dengan menekan tombol di atas, Anda menyetujui <br />
                    syarat dan ketentuan pembayaran MataDonasi.
                </p>
            </div>
        </div>
    );
}

export default function MockPaymentPage() {
    return (
        <Suspense fallback={<div style={{ padding: 40, textAlign: 'center' }}>Loading...</div>}>
            <MockPaymentContent />
        </Suspense>
    );
}
