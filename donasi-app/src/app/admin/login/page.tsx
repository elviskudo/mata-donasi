'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './login.module.css';
import { Toast } from '@/utils/swal';

export default function AdminLogin() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('ADMIN');
    const [error, setError] = useState('');
    const router = useRouter();

    const [mfaRequired, setMfaRequired] = useState(false);
    const [mfaUserId, setMfaUserId] = useState('');
    const [mfaCode, setMfaCode] = useState('');
    const [mfaLoading, setMfaLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            const res = await fetch('http://localhost:3001/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: username, password }),
            });

            const response = await res.json();
            const data = response.data;

            if (res.ok) {
                if (data.mfa_required) {
                    setMfaRequired(true);
                    setMfaUserId(data.userId);
                    return;
                }
                completeLogin(data);
            } else {
                Toast.fire({
                    icon: 'error',
                    title: 'Login Gagal',
                    text: response.message || 'Email atau Password salah!'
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

    const handleVerifyMfa = async (e: React.FormEvent) => {
        e.preventDefault();
        setMfaLoading(true);

        try {
            const res = await fetch('http://localhost:3001/auth/2fa/authenticate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: mfaUserId, code: mfaCode }),
            });

            const response = await res.json();
            if (res.ok) {
                completeLogin(response.data);
            } else {
                Toast.fire({ icon: 'error', title: 'Kode Salah', text: 'Silakan cek kembali aplikasi authenticator Anda.' });
            }
        } catch (error) {
            Toast.fire({ icon: 'error', title: 'Error', text: 'Gagal verifikasi 2FA' });
        } finally {
            setMfaLoading(false);
        }
    };

    const completeLogin = (data: any) => {
        const actualRole = data.user.role;

        if (role === 'OWNER' && actualRole !== 'OWNER') {
            throw new Error('Akses Ditolak: Akun Anda bukan Owner.');
        }

        if (role === 'ADMIN' && (actualRole !== 'ADMIN' && actualRole !== 'OWNER')) {
            throw new Error('Akses Ditolak: Akun Anda tidak memiliki akses Admin.');
        }

        if (role === 'MANAJEMEN' && actualRole !== 'MANAJEMEN' && actualRole !== 'OWNER') {
            throw new Error('Akses Ditolak: Akun Anda tidak memiliki akses Manajemen Keuangan.');
        }

        const sessionUser = { ...data.user };
        if ((role === 'ADMIN' || role === 'MANAJEMEN') && actualRole === 'OWNER') {
            sessionUser.role = role;
        }

        localStorage.setItem('isAdminLoggedIn', 'true');
        localStorage.setItem('token', data.access_token);
        localStorage.setItem('admin_user', JSON.stringify(sessionUser));

        Toast.fire({
            icon: 'success',
            title: 'Login Berhasil!',
            text: `Selamat datang kembali, ${data.user.name} (${role}).`
        });
        router.push('/admin/dashboard');
    };

    if (mfaRequired) {
        return (
            <div className={styles.loginContainer}>
                <div className={styles.loginCard}>
                    <h1 className={styles.title}>Verifikasi 2FA</h1>
                    <p className={styles.subtitle}>Masukkan 6-digit kode dari aplikasi authenticator Anda</p>

                    <form onSubmit={handleVerifyMfa}>
                        <div className={styles.formGroup}>
                            <input
                                type="text"
                                className={styles.input}
                                placeholder="000000"
                                value={mfaCode}
                                onChange={(e) => setMfaCode(e.target.value)}
                                style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.5rem', fontWeight: 'bold' }}
                                maxLength={6}
                                required
                                autoFocus
                            />
                        </div>

                        <button type="submit" className={styles.loginBtn} disabled={mfaLoading}>
                            {mfaLoading ? 'Verifikasi...' : 'Verifikasi & Masuk'}
                        </button>

                        <button
                            type="button"
                            className={styles.input}
                            style={{ marginTop: 10, background: 'transparent', border: '1px solid #ddd', color: '#666', cursor: 'pointer' }}
                            onClick={() => setMfaRequired(false)}
                        >
                            Kembali ke Login
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.loginContainer}>
            <div className={styles.loginCard}>
                <h1 className={styles.title}>Admin Login</h1>
                <p className={styles.subtitle}>Masukkan kredensial Anda untuk masuk</p>

                <form onSubmit={handleLogin}>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>Email Admin</label>
                        <input
                            type="email"
                            className={styles.input}
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="admin@example.com"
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

                    <div className={styles.formGroup}>
                        <label className={styles.label}>Masuk Sebagai</label>
                        <select
                            className={styles.input}
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                            style={{ cursor: 'pointer', background: 'white' }}
                        >
                            <option value="ADMIN">Admin</option>
                            <option value="MANAJEMEN">Manajemen Keuangan</option>
                            <option value="OWNER">Owner</option>
                        </select>
                    </div>

                    <button type="submit" className={styles.loginBtn}>
                        Masuk Ke Dashboard
                    </button>
                </form>
            </div>
        </div>
    );
}
