'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './login.module.css';
import { Toast } from '@/utils/swal';

export default function AdminLogin() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const router = useRouter();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            const res = await fetch('http://localhost:3001/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: 'admin@donasi.com', password }),
            });

            if (res.ok) {
                const response = await res.json();
                const data = response.data;

                if (data.user.role !== 'ADMIN') {
                    throw new Error('Hanya Admin yang diizinkan masuk.');
                }

                localStorage.setItem('isAdminLoggedIn', 'true');
                localStorage.setItem('token', data.access_token);
                localStorage.setItem('admin_user', JSON.stringify(data.user));

                Toast.fire({
                    icon: 'success',
                    title: 'Login Berhasil!',
                    text: 'Selamat datang kembali, Admin.'
                });
                router.push('/admin/dashboard');
            } else {
                Toast.fire({
                    icon: 'error',
                    title: 'Login Gagal',
                    text: 'Email atau Password salah!'
                });
            }
        } catch (error: any) {
            Toast.fire({
                icon: 'error',
                title: 'Login Gagal',
                text: error.message || 'Terjadi kesalahan.'
            });
        }
    };

    return (
        <div className={styles.loginContainer}>
            <div className={styles.loginCard}>
                <h1 className={styles.title}>Admin Login</h1>
                <p className={styles.subtitle}>Masukkan kredensial Anda untuk masuk</p>

                {error && <div className={styles.error}>{error}</div>}

                <form onSubmit={handleLogin}>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>Username</label>
                        <input
                            type="text"
                            className={styles.input}
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="admin"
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

                    <button type="submit" className={styles.loginBtn}>
                        Masuk Ke Dashboard
                    </button>
                </form>
            </div>
        </div>
    );
}
