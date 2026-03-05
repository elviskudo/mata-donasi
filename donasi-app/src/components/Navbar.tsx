'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Menu, X, User, LogOut, Wallet } from 'lucide-react';
import Swal from 'sweetalert2';
import styles from './Navbar.module.css';
import WalletModal from './WalletModal';

import ProfileModal from './ProfileModal';
import QRScannerModal from './QRScannerModal';
import Avatar from './Avatar';
import { Camera } from 'lucide-react';

export default function Navbar() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isWalletOpen, setIsWalletOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isQRScannerOpen, setIsQRScannerOpen] = useState(false);
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const router = useRouter();

    const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && searchQuery.trim()) {
            router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
        }
    };

    useEffect(() => {
        const loadUser = () => {
            const storedUser = localStorage.getItem('user');
            if (storedUser && storedUser !== 'undefined') {
                try {
                    setUser(JSON.parse(storedUser));
                } catch (error) {
                    console.error('Failed to parse user data:', error);
                    localStorage.removeItem('user');
                    localStorage.removeItem('token');
                    setUser(null);
                }
            } else {
                if (storedUser === 'undefined') {
                    localStorage.removeItem('user');
                    localStorage.removeItem('token');
                }
                setUser(null);
            }
            setLoading(false);
        };

        loadUser();

        // Listen for profile updates from other components (like ProfileModal)
        window.addEventListener('userUpdated', loadUser);
        // Also listen for storage changes (good for multi-tab sync)
        window.addEventListener('storage', (e) => {
            if (e.key === 'user' || e.key === 'token') {
                loadUser();
            }
        });

        return () => {
            window.removeEventListener('userUpdated', loadUser);
            window.removeEventListener('storage', loadUser);
        };
    }, []);

    const handleLogout = () => {
        Swal.fire({
            title: 'Keluar dari Akun?',
            text: "Pastikan Anda masih ingat password Anda untuk masuk kembali nanti.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#10B981',
            cancelButtonColor: '#f43f5e',
            confirmButtonText: 'Ya, Logout Sekarang',
            cancelButtonText: 'Batal',
            reverseButtons: true,
            scrollbarPadding: false
        }).then((result) => {
            if (result.isConfirmed) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                setUser(null);
                window.location.href = '/';
            }
        });
    };

    return (
        <header className={styles.header}>
            <div className="container">
                <nav className={styles.nav}>
                    <Link href="/" className={styles.logo}>MataDonasi</Link>

                    <div className={styles.searchContainer}>
                        <input
                            type="text"
                            placeholder="Cari program donasi atau zakat..."
                            className={styles.searchInput}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={handleSearch}
                        />
                    </div>

                    <div className={styles.actions}>
                        {loading ? (
                            <div className={styles.skeletonActions}>
                                <div className="skeleton" style={{ width: 34, height: 34, borderRadius: '50%' }}></div>
                                <div className="skeleton" style={{ width: 100, height: 20, borderRadius: 10 }}></div>
                            </div>
                        ) : user ? (
                            <>
                                <button
                                    onClick={() => setIsWalletOpen(true)}
                                    className={styles.walletBtn}
                                    title="Dompet Kebaikan"
                                >
                                    <Wallet size={20} color="#10B981" />
                                </button>
                                <div className={styles.userProfile} onClick={() => setIsProfileOpen(true)}>
                                    <Avatar name={user.name} src={user.avatarUrl} size={34} />
                                    <div className={styles.userDetails}>
                                        <span className={styles.userNameText}>{user.name}</span>
                                        <span className={styles.userRoleText}>{user.role || 'Donatur'}</span>
                                    </div>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleLogout(); }}
                                        className={styles.logoutBtn}
                                        title="Logout"
                                    >
                                        <LogOut size={16} />
                                    </button>
                                </div>
                                <button
                                    onClick={() => setIsQRScannerOpen(true)}
                                    className={styles.qrBtn}
                                    title="Scan QRIS"
                                    style={{ marginLeft: 12, background: '#f5f5f5', border: 'none', padding: 8, borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                                >
                                    <Camera size={20} color="#333" />
                                </button>
                            </>
                        ) : (
                            <>
                                <button
                                    onClick={() => setIsQRScannerOpen(true)}
                                    className={styles.qrBtn}
                                    title="Scan QRIS"
                                    style={{ marginRight: 12, background: '#f5f5f5', border: 'none', padding: 8, borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                                >
                                    <Camera size={20} color="#333" />
                                </button>
                                <Link href="/login" className={styles.authBtn}>Masuk</Link>
                            </>
                        )}
                    </div>
                    <button className={styles.mobileMenuBtn} onClick={() => setIsMenuOpen(!isMenuOpen)}>
                        {isMenuOpen ? <X /> : <Menu />}
                    </button>
                </nav>
            </div>

            {/* Mobile Menu */}
            <div className={`${styles.mobileMenu} ${isMenuOpen ? styles.mobileMenuVisible : ''}`}>
                <div className={styles.mobileLinks}>
                    <Link href="/donasi" className={styles.mobileLink} onClick={() => setIsMenuOpen(false)}>Donasi</Link>
                    <Link href="/galang-dana" className={styles.mobileLink} onClick={() => setIsMenuOpen(false)}>Galang Dana</Link>
                    <Link href="/zakat" className={styles.mobileLink} onClick={() => setIsMenuOpen(false)}>Zakat</Link>
                    {user ? (
                        <>
                            <div className={styles.mobileUser} onClick={() => { setIsProfileOpen(true); setIsMenuOpen(false); }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <Avatar name={user.name} src={user.avatarUrl} size={30} />
                                    <span>{user.name}</span>
                                </div>
                            </div>
                            <button className={styles.mobileAuthBtn} onClick={() => { setIsWalletOpen(true); setIsMenuOpen(false); }}>Dompet Kebaikan</button>
                            <button className={styles.mobileAuthBtn} onClick={handleLogout}>Logout</button>
                        </>
                    ) : (
                        <Link href="/login" className={styles.mobileAuthBtn} onClick={() => setIsMenuOpen(false)}>Masuk/Daftar</Link>
                    )}
                </div>
            </div>

            <WalletModal
                isOpen={isWalletOpen}
                onClose={() => setIsWalletOpen(false)}
            />
            <ProfileModal
                isOpen={isProfileOpen}
                onClose={() => setIsProfileOpen(false)}
            />
            <QRScannerModal
                isOpen={isQRScannerOpen}
                onClose={() => setIsQRScannerOpen(false)}
            />
        </header>
    );
}
