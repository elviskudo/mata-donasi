'use client';

import React, { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import QRCode from 'react-qr-code';
import { Camera, Share2, Download, Loader2, MessageCircle, Layout } from 'lucide-react';
import { Toast } from '@/utils/swal';

interface ShareProps {
    type: 'DONATION' | 'CAMPAIGN' | 'ZAKAT';
    donorName?: string;
    amount?: string;
    campaignTitle: string;
    campaignId: string;
    campaignImage?: string;
}

const ShareableStory: React.FC<ShareProps> = ({ type, donorName, amount, campaignTitle, campaignId, campaignImage }) => {
    const storyRef = useRef<HTMLDivElement>(null);
    const bannerRef = useRef<HTMLDivElement>(null);
    const [isGenerating, setIsGenerating] = useState<'STORY' | 'BANNER' | null>(null);

    const campaignUrl = `http://localhost:3000/donasi/${campaignId}`;

    const handleShare = async (mode: 'STORY' | 'BANNER') => {
        const ref = mode === 'STORY' ? storyRef : bannerRef;
        if (!ref.current) return;

        setIsGenerating(mode);
        try {
            // 1. Generate Canvas
            const canvas = await html2canvas(ref.current, {
                scale: 3,
                useCORS: true,
                backgroundColor: null,
                logging: false,
            });

            const image = canvas.toDataURL("image/png", 1.0);
            const fileName = `${type.toLowerCase()}-${mode.toLowerCase()}-${campaignId}.png`;

            // Caption for combined share
            const shareText = type === 'DONATION' || type === 'ZAKAT'
                ? `Alhamdulillah! Saya baru saja ${type === 'ZAKAT' ? 'menunaikan zakat' : 'berdonasi'} Rp ${amount} untuk "${campaignTitle}". Ayo ikut bantu juga di sini: ${campaignUrl}`
                : `Ada program kebaikan "${campaignTitle}" yang sedang membutuhkan bantuan kita. Ayo cek dan ikut bantu di sini: ${campaignUrl}`;

            // 2. Share or Download
            if (typeof navigator !== 'undefined' && (navigator as any).share) {
                try {
                    const blob = await (await fetch(image)).blob();
                    const file = new File([blob], fileName, { type: "image/png" });

                    await navigator.share({
                        files: [file],
                        title: type === 'DONATION' || type === 'ZAKAT' ? 'Terima Kasih Orang Baik!' : 'Ayo Bantu Sesama!',
                        text: shareText,
                    });
                    Toast.fire({ icon: 'success', title: 'Siap dibagikan!' });
                } catch (err) {
                    if ((err as Error).name !== 'AbortError') downloadFallback(image, fileName);
                }
            } else {
                downloadFallback(image, fileName);
            }
        } catch (error) {
            console.error('Error generating image:', error);
            Toast.fire({ icon: 'error', title: 'Gagal membuat gambar' });
        } finally {
            setIsGenerating(null);
        }
    };

    const downloadFallback = (dataUrl: string, fileName: string) => {
        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        Toast.fire({
            icon: 'success',
            title: 'Gambar Terdownload!',
            text: 'Silakan kirim gambar ini ke WhatsApp Anda.'
        });
    };


    return (
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {/* --- TRIGGER BUTTONS --- */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <button
                    onClick={() => handleShare('STORY')}
                    disabled={!!isGenerating}
                    style={{
                        padding: '14px',
                        background: 'linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '12px',
                        fontWeight: 800,
                        fontSize: '14px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        boxShadow: '0 4px 15px rgba(220, 39, 67, 0.2)',
                    }}
                >
                    {isGenerating === 'STORY' ? <Loader2 className="animate-spin" size={18} /> : <Camera size={18} />}
                    IG/FB Story
                </button>

                <button
                    onClick={() => handleShare('BANNER')}
                    disabled={!!isGenerating}
                    style={{
                        padding: '14px',
                        background: '#25D366',
                        color: 'white',
                        border: 'none',
                        borderRadius: '12px',
                        fontWeight: 800,
                        fontSize: '14px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        boxShadow: '0 4px 15px rgba(37, 211, 102, 0.2)',
                    }}
                >
                    {isGenerating === 'BANNER' ? <Loader2 className="animate-spin" size={18} /> : <MessageCircle size={18} />}
                    Share WhatsApp
                </button>
            </div>
            <p style={{ fontSize: '10px', color: '#94a3b8', textAlign: 'center' }}>
                * Klik Share WhatsApp untuk mengirim Gambar & Teks sekaligus
            </p>

            {/* --- HIDDEN STORY TEMPLATE (9:16) --- */}
            <div style={{ position: 'fixed', left: '-9999px', top: '0', zIndex: -100 }}>
                <div ref={storyRef} style={{ width: '1080px', height: '1920px', background: type === 'DONATION' || type === 'ZAKAT' ? 'linear-gradient(135deg, #00BA88 0%, #006D4E 100%)' : 'linear-gradient(135deg, #FF9933 0%, #FF6600 100%)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px', position: 'relative', fontFamily: "'Inter', sans-serif" }}>
                    <div style={{ background: 'white', width: '100%', borderRadius: '60px', padding: '60px', display: 'flex', flexDirection: 'column', alignItems: 'center', boxShadow: '0 30px 60px rgba(0,0,0,0.2)' }}>
                        <div style={{ background: type === 'DONATION' || type === 'ZAKAT' ? '#F0FDF4' : '#FFF7ED', padding: '10px 30px', borderRadius: '100px', color: type === 'DONATION' || type === 'ZAKAT' ? '#00BA88' : '#FF6600', fontSize: '24px', fontWeight: 800, textTransform: 'uppercase', marginBottom: '40px' }}>Mata Donasi</div>
                        <h2 style={{ fontSize: '56px', fontWeight: 900, color: '#1a1a1a', marginBottom: '20px' }}>{type === 'DONATION' || type === 'ZAKAT' ? 'Alhamdulillah! 🤲' : 'Ayo Bantu! ❤️'}</h2>
                        {type === 'CAMPAIGN' && campaignImage && <div style={{ width: '100%', height: '450px', borderRadius: '40px', overflow: 'hidden', marginBottom: '40px' }}><img src={campaignImage} alt="Campaign" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div>}
                        {(type === 'DONATION' || type === 'ZAKAT') && <div style={{ background: '#00BA88', color: 'white', padding: '30px 60px', borderRadius: '40px', fontSize: '84px', fontWeight: 900, marginBottom: '60px' }}>{amount}</div>}
                        <div style={{ background: '#F8FAFC', width: '100%', padding: '40px', borderRadius: '30px', border: '1px solid #E2E8F0', marginBottom: '60px' }}><p style={{ fontSize: '38px', fontWeight: 800, color: '#1E293B' }}>"{campaignTitle}"</p></div>
                        <div style={{ padding: '25px', background: 'white', borderRadius: '30px', border: '2px solid #F1F5F9' }}><QRCode value={campaignUrl} size={250} /></div>
                    </div>
                </div>
            </div>

            {/* --- HIDDEN BANNER TEMPLATE (1200x630) --- */}
            <div style={{ position: 'fixed', left: '-9999px', top: '1920px', zIndex: -100 }}>
                <div ref={bannerRef} style={{ width: '1200px', height: '630px', background: 'white', display: 'flex', fontFamily: "'Inter', sans-serif", overflow: 'hidden' }}>
                    {/* Left Side: Gradient Info */}
                    <div style={{ width: '450px', background: type === 'DONATION' || type === 'ZAKAT' ? 'linear-gradient(135deg, #00BA88 0%, #006D4E 100%)' : 'linear-gradient(135deg, #FF9933 0%, #FF6600 100%)', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '60px', color: 'white' }}>
                        <div style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '2px', marginBottom: '40px' }}>MATA DONASI</div>
                        <h2 style={{ fontSize: '48px', fontWeight: 900, lineHeight: 1.2, marginBottom: '30px' }}>{type === 'DONATION' || type === 'ZAKAT' ? 'Kebaikan Terkirim!' : 'Uluran Tangan Anda Sangat Berarti'}</h2>
                        <div style={{ width: '100px', height: '6px', background: 'white', opacity: 0.5, marginBottom: '40px' }}></div>
                        <div style={{ fontSize: '20px', opacity: 0.9, lineHeight: 1.6 }}>Scan QR Code untuk info lebih lanjut atau ikut {type === 'ZAKAT' ? 'berzakat' : 'berdonasi'}.</div>
                    </div>
                    {/* Right Side: Campaign Details */}
                    <div style={{ flex: 1, padding: '60px', display: 'flex', flexDirection: 'column', position: 'relative' }}>
                        {campaignImage && (
                            <div style={{ position: 'absolute', top: 0, right: 0, width: '300px', height: '100%', opacity: 0.05 }}>
                                <img src={campaignImage} alt="bg" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            </div>
                        )}
                        <p style={{ color: '#00BA88', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '15px', fontSize: '18px' }}>Program Kemanusiaan</p>
                        <h1 style={{ fontSize: '42px', fontWeight: 800, color: '#111827', marginBottom: '40px', lineHeight: 1.2, zIndex: 1 }}>{campaignTitle}</h1>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '40px', marginTop: 'auto' }}>
                            <div style={{ padding: '20px', background: 'white', borderRadius: '20px', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', border: '1px solid #f1f5f9' }}>
                                <QRCode value={campaignUrl} size={180} />
                            </div>
                            <div>
                                {(type === 'DONATION' || type === 'ZAKAT') && (
                                    <div style={{ marginBottom: '20px' }}>
                                        <p style={{ color: '#64748b', fontSize: '16px', fontWeight: 600 }}>Telah {type === 'ZAKAT' ? 'dizakatkan' : 'didonasikan'}:</p>
                                        <p style={{ color: '#00BA88', fontSize: '36px', fontWeight: 900 }}>{amount}</p>
                                    </div>
                                )}
                                <p style={{ color: '#94a3b8', fontSize: '14px', fontWeight: 500 }}>Menghubungkan Kebaikan untuk Indonesia.<br /><strong>www.matadonasi.com</strong></p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ShareableStory;
