'use client';

import { useState, Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Chrome } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Toast } from '@/utils/swal';
import styles from './login.module.css';

function LoginForm() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [step, setStep] = useState<'login' | 'mfa' | 'phone_setup'>('login');
    const [userId, setUserId] = useState('');
    const [otp, setOtp] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const router = useRouter();
    const searchParams = useSearchParams();

    useEffect(() => {
        const token = searchParams.get('token');
        const userJson = searchParams.get('user');
        const mfaRequired = searchParams.get('mfa_required');
        const phoneRequired = searchParams.get('phoneNumberRequired');
        const rid = searchParams.get('userId');

        if (token && userJson) {
            try {
                const decodedUser = decodeURIComponent(userJson);
                const parsedUser = JSON.parse(decodedUser); // Validate it's real JSON
                localStorage.setItem('token', token);
                localStorage.setItem('user', JSON.stringify(parsedUser));

                Toast.fire({
                    icon: 'success',
                    title: 'Login Berhasil!',
                    text: 'Selamat datang kembali!'
                });

                window.location.href = '/';
            } catch (e) {
                console.error('Failed to parse Google user data:', e);
                Toast.fire({ icon: 'error', title: 'Login Gagal', text: 'Data pengguna tidak valid.' });
            }
        } else if (mfaRequired && rid) {
            setUserId(rid);
            setStep('mfa');
            Toast.fire({
                icon: 'info',
                title: 'Verifikasi Diperlukan',
                text: 'Kode OTP telah dikirim ke WhatsApp/Email Anda.'
            });
        } else if (phoneRequired && rid) {
            setUserId(rid);
            setStep('phone_setup');
            Toast.fire({
                icon: 'warning',
                title: 'Lengkapi Profil',
                text: 'Mohon masukkan nomor WhatsApp untuk melanjutkan.'
            });
        }
    }, [searchParams]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            const res = await fetch('http://localhost:3001/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            const response = await res.json();
            const data = response.data || response;

            if (res.ok) {
                if (data.mfa_required) {
                    setUserId(data.userId);
                    setStep('mfa');
                    Toast.fire({
                        icon: 'info',
                        title: 'MFA Aktif',
                        text: 'Silakan masukkan kode OTP yang dikirim ke HP/Email Anda.'
                    });
                } else if (data.phoneNumberRequired) {
                    setUserId(data.userId);
                    setStep('phone_setup');
                } else if (data.access_token) {
                    completeLogin(data);
                }
            } else {
                Toast.fire({
                    icon: 'error',
                    title: 'Login Gagal',
                    text: data.message || 'Email atau Password salah!'
                });
            }
        } catch (error) {
            Toast.fire({ icon: 'error', title: 'Error', text: 'Kesalahan koneksi.' });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleMfaSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            const res = await fetch('http://localhost:3001/auth/2fa/authenticate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, code: otp }),
            });

            const response = await res.json();
            const data = response.data || response;

            if (res.ok) {
                completeLogin(data);
            } else {
                Toast.fire({ icon: 'error', title: 'Verifikasi Gagal', text: data.message || response.message || 'Kode salah.' });
            }
        } catch (error) {
            Toast.fire({ icon: 'error', title: 'Error', text: 'Kesalahan koneksi.' });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handlePhoneSetup = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            // Update profile with phone number
            // Using internal update that doesn't necessarily need token if we have userId (but best to use a specific endpoint or temp token)
            // For simplicity, let's assume we can update by userId if it's a part of registration flow or just use a patch
            // Actually, we don't have token yet. So we need an endpoint that accepts userId for initial setup, or just login with temp permissions.
            // Actually, we don't have token yet. So we need an endpoint that accepts userId and phoneNumber.

            // Wait, I should have a token to update profile. 
            // My backend returns `phoneNumberRequired` WITHOUT token.
            // So I should probably add an endpoint `auth/setup-phone` that takes userId and phoneNumber.

            const res = await fetch('http://localhost:3001/auth/setup-phone', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, phoneNumber }),
            });
            // ... I'll add this endpoint to backend later.

            // For now, let's assume it works and re-tries login or returns token
            const response = await res.json();
            const data = response.data || response;
            if (res.ok) {
                Toast.fire({ icon: 'success', title: 'Sukses', text: 'Nomor telepon berhasil disimpan.' });
                // If it returns a token, complete login
                if (data.access_token) {
                    completeLogin(data);
                } else {
                    setStep('login'); // Go back to login
                }
            } else {
                Toast.fire({ icon: 'error', title: 'Gagal', text: data.message || response.message });
            }
        } catch (error) {
            Toast.fire({ icon: 'error', title: 'Error', text: 'Kesalahan koneksi.' });
        } finally {
            setIsSubmitting(false);
        }
    };

    const completeLogin = (data: any) => {
        if (!data?.access_token || !data?.user) {
            console.error('completeLogin: Missing access_token or user data', data);
            Toast.fire({ icon: 'error', title: 'Login Gagal', text: 'Data login tidak lengkap.' });
            return;
        }
        localStorage.setItem('token', data.access_token);
        localStorage.setItem('user', JSON.stringify(data.user));
        Toast.fire({ icon: 'success', title: 'Berhasil!', text: `Selamat datang!` });
        window.location.href = '/';
    };

    const handleGoogleLogin = () => {
        window.location.href = 'http://localhost:3001/auth/google';
    };

    if (step === 'mfa') {
        return (
            <div className={styles.loginCard}>
                <h1 className={styles.title}>Verifikasi 2FA</h1>
                <p className={styles.subtitle}>Masukkan kode 6-digit yang kami kirimkan</p>
                <form onSubmit={handleMfaSubmit}>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>Kode OTP</label>
                        <input
                            type="text"
                            className={styles.input}
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            placeholder="123456"
                            maxLength={6}
                            required
                        />
                    </div>
                    <button type="submit" className={styles.loginBtn} disabled={isSubmitting}>
                        {isSubmitting ? 'Memverifikasi...' : 'Verifikasi'}
                    </button>
                    <button type="button" className={styles.googleBtn} style={{ marginTop: 10 }} onClick={() => setStep('login')}>
                        Kembali
                    </button>
                </form>
            </div>
        );
    }

    if (step === 'phone_setup') {
        return (
            <div className={styles.loginCard}>
                <h1 className={styles.title}>Lengkapi Profil</h1>
                <p className={styles.subtitle}>Nomor WhatsApp diperlukan untuk keamanan dan koordinasi</p>
                <form onSubmit={handlePhoneSetup}>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>Nomor WhatsApp</label>
                        <input
                            type="text"
                            className={styles.input}
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                            placeholder="628123456789"
                            required
                        />
                    </div>
                    <button type="submit" className={styles.loginBtn} disabled={isSubmitting}>
                        {isSubmitting ? 'Menyimpan...' : 'Simpan & Lanjutkan'}
                    </button>
                </form>
            </div>
        );
    }

    return (
        <div className={styles.loginCard}>
            <h1 className={styles.title}>Masuk</h1>
            <p className={styles.subtitle}>Ayo bantu sesama dengan berdonasi hari ini</p>

            <form onSubmit={handleLogin}>
                <div className={styles.formGroup}>
                    <label className={styles.label}>Email</label>
                    <input
                        type="email"
                        className={styles.input}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="user@example.com"
                        required
                    />
                </div>

                <div className={styles.formGroup}>
                    <label className={styles.label}>Password</label>
                    <input
                        type="password"
                        className={styles.input}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                    />
                </div>

                <button type="submit" className={styles.loginBtn} disabled={isSubmitting}>
                    {isSubmitting ? 'Memproses...' : 'Masuk'}
                </button>
            </form>

            <div className={styles.divider}>
                <span>atau masuk dengan</span>
            </div>

            <button onClick={handleGoogleLogin} className={styles.googleBtn}>
                <Chrome size={20} />
                Lanjutkan dengan Google
            </button>

            <div className={styles.registerLink}>
                Belum punya akun? <a href="/register">Daftar sekarang</a>
            </div>
        </div>
    );
}

export default function UserLogin() {
    return (
        <div style={{ background: '#FAFAFA', minHeight: '100vh' }}>
            <Navbar />
            <div className={styles.loginContainer}>
                <Suspense fallback={<div>Loading...</div>}>
                    <LoginForm />
                </Suspense>
            </div>
            <Footer />
        </div>
    );
}
