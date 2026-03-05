'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Chrome } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Toast } from '@/utils/swal';
import styles from '../login/login.module.css';

function RegisterForm() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [password, setPassword] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const router = useRouter();

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            const res = await fetch('http://localhost:3001/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password, phoneNumber }),
            });

            const response = await res.json();
            const data = response.data || response;

            if (res.ok) {
                if (data && data.access_token) {
                    localStorage.setItem('token', data.access_token);
                    if (data.user) {
                        localStorage.setItem('user', JSON.stringify(data.user));
                    }

                    Toast.fire({
                        icon: 'success',
                        title: 'Registrasi Berhasil!',
                        text: `Selamat datang ${data.user?.name || 'User'}!`
                    });

                    window.location.href = '/';
                }
            } else {
                Toast.fire({
                    icon: 'error',
                    title: 'Registrasi Gagal',
                    text: data.message || 'Terjadi kesalahan saat mendaftar.'
                });
            }
        } catch (error) {
            Toast.fire({
                icon: 'error',
                title: 'Error',
                text: 'Terjadi kesalahan koneksi.'
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleGoogleRegister = () => {
        window.location.href = 'http://localhost:3001/auth/google';
    };

    return (
        <div className={styles.loginCard}>
            <h1 className={styles.title}>Daftar Akun</h1>
            <p className={styles.subtitle}>Bergabung Bersama Ribuan Orang Baik Lainnya</p>

            <form onSubmit={handleRegister}>
                <div className={styles.formGroup}>
                    <label className={styles.label}>Nama Lengkap</label>
                    <input
                        type="text"
                        className={styles.input}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Masukkan nama lengkap"
                        required
                    />
                </div>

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
                    {isSubmitting ? 'Memproses...' : 'Daftar Akun'}
                </button>
            </form>

            <div className={styles.divider}>
                <span>atau daftar dengan</span>
            </div>

            <button onClick={handleGoogleRegister} className={styles.googleBtn}>
                <Chrome size={20} />
                Lanjutkan dengan Google
            </button>

            <div className={styles.registerLink}>
                Sudah punya akun? <a href="/login">Masuk sekarang</a>
            </div>
        </div>
    );
}

export default function RegisterPage() {
    return (
        <div style={{ background: '#FAFAFA', minHeight: '100vh' }}>
            <Navbar />
            <div className={styles.loginContainer}>
                <Suspense fallback={<div>Loading...</div>}>
                    <RegisterForm />
                </Suspense>
            </div>
            <Footer />
        </div>
    );
}
