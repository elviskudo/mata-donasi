'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './login.module.css';
import { Toast } from '@/utils/swal';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function UserLogin() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const router = useRouter();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            const res = await fetch('http://localhost:3001/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            if (res.ok) {
                const response = await res.json();
                console.log('Login Response:', response);

                // Handle response wrapped in data (Interceptor) or direct
                const data = response.data || response;

                if (data && data.access_token) {
                    localStorage.setItem('token', data.access_token);
                    if (data.user) {
                        localStorage.setItem('user', JSON.stringify(data.user));
                    }

                    Toast.fire({
                        icon: 'success',
                        title: 'Login Berhasil!',
                        text: `Halo ${data.user?.name || 'User'}, selamat datang!`
                    });

                    // Force reload to update Navbar state if simple router.push doesn't re-render layout
                    window.location.href = '/';
                } else {
                    console.error('Invalid token structure:', data);
                    throw new Error('Struktur response tidak valid');
                }
            } else {
                const errorData = await res.json();
                console.error('Login Error:', errorData);
                Toast.fire({
                    icon: 'error',
                    title: 'Login Gagal',
                    text: errorData.message || 'Email atau Password salah!'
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

    return (
        <div style={{ background: '#FAFAFA', minHeight: '100vh' }}>
            <Navbar />
            <div className={styles.loginContainer}>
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

                    <div className={styles.registerLink}>
                        Belum punya akun? <a href="/register">Daftar sekarang</a>
                    </div>
                </div>
            </div>
            <Footer />
        </div>
    );
}
