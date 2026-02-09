'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Menu, X, User, LogOut, Wallet } from 'lucide-react';
import styles from './Navbar.module.css';
import WalletModal from './WalletModal';

import ProfileModal from './ProfileModal';

export default function Navbar() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isWalletOpen, setIsWalletOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [user, setUser] = useState<any>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const router = useRouter();

    const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && searchQuery.trim()) {
            router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
        }
    };

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            try {
                setUser(JSON.parse(storedUser));
            } catch (error) {
                console.error('Failed to parse user data:', error);
                localStorage.removeItem('user');
                setUser(null);
            }
        }
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
        window.location.href = '/';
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
                        {user ? (
                            <>
                                <button
                                    onClick={() => setIsWalletOpen(true)}
                                    className={styles.walletBtn}
                                    title="Dompet Kebaikan"
                                >
                                    <Wallet size={20} color="#10B981" />
                                </button>
                                <div className={styles.userProfile} onClick={() => setIsProfileOpen(true)} style={{ cursor: 'pointer' }}>
                                    <div className={styles.userName}>
                                        <User size={16} />
                                        <span>{user.name}</span>
                                    </div>
                                    <button onClick={(e) => { e.stopPropagation(); handleLogout(); }} className={styles.logoutBtn} title="Logout">
                                        <LogOut size={18} />
                                    </button>
                                </div>
                            </>
                        ) : (
                            <Link href="/login" className={styles.authBtn}>Masuk</Link>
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
                            <div className={styles.mobileUser} onClick={() => { setIsProfileOpen(true); setIsMenuOpen(false); }}>{user.name}</div>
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
        </header>
    );
}
