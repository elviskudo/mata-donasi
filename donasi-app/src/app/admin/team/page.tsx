'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import styles from './team.module.css';
import { LayoutDashboard,
    ChevronDown, HandHeart, Users, Settings, LogOut, Plus, Trash2, Shield, ShieldCheck, Mail, Search, Filter, Banknote, CreditCard, Clock } from 'lucide-react';
import { Toast, Alert } from '@/utils/swal';

interface User {
    id: string;
    name: string;
    email: string;
    role: 'ADMIN' | 'OWNER' | 'DONATUR' | 'MANAJEMEN';
    avatarUrl?: string;
    createdAt: string;
}

export default function TeamPage() {
    const [admins, setAdmins] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [newAdminEmail, setNewAdminEmail] = useState('');
    const [newAdminRole, setNewAdminRole] = useState<'ADMIN' | 'MANAJEMEN'>('ADMIN');
    const [searchTerm, setSearchTerm] = useState('');
    const [roleFilter, setRoleFilter] = useState('all');
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [user, setUser] = useState<any>(null);
    const router = useRouter();

    // Check Auth & Owner
    useEffect(() => {
        const checkAuth = () => {
            const userStr = localStorage.getItem('admin_user');
            if (!userStr) { router.push('/admin/login'); return; }
            const userData = JSON.parse(userStr);
            if (userData.role !== 'OWNER') {
                Toast.fire({ icon: 'error', title: 'Akses Ditolak', text: 'Halaman ini khusus Owner.' });
                router.push('/admin/dashboard');
            } else {
                setUser(userData);
                fetchAdmins();
            }
        };
        checkAuth();
    }, []);

    const fetchAdmins = async () => {
        try {
            const res = await fetch('http://localhost:3001/user/admins', {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            if (res.ok) {
                const response = await res.json();
                setAdmins(response.data);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddAdmin = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('http://localhost:3001/user/admin', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ email: newAdminEmail, role: newAdminRole })
            });

            if (res.ok) {
                Toast.fire({ icon: 'success', title: 'Berhasil', text: 'User berhasil dijadikan Admin.' });
                setIsAddModalOpen(false);
                setNewAdminEmail('');
                setNewAdminRole('ADMIN');
                fetchAdmins();
            } else {
                const err = await res.json();
                Toast.fire({ icon: 'error', title: 'Gagal', text: err.message });
            }
        } catch (error) {
            Toast.fire({ icon: 'error', title: 'Error', text: 'Gagal menambah admin' });
        }
    };

    const handleDemote = async (user: User) => {
        if (user.role === 'OWNER') return;

        const result = await Alert.fire({
            title: 'Hapus Akses Admin?',
            text: `Anda yakin ingin menurunkan ${user.name} menjadi Donatur biasa?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Ya, Turunkan',
            cancelButtonText: 'Batal'
        });

        if (result.isConfirmed) {
            try {
                const res = await fetch(`http://localhost:3001/user/${user.id}/role`, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${localStorage.getItem('token')}`
                    },
                    body: JSON.stringify({ role: 'DONATUR' })
                });

                if (res.ok) {
                    Toast.fire({ icon: 'success', title: 'Berhasil', text: 'Akses admin dicabut.' });
                    setAdmins(admins.filter(a => a.id !== user.id));
                }
            } catch (error) {
                Toast.fire({ icon: 'error', title: 'Error', text: 'Gagal mengubah role' });
            }
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('isAdminLoggedIn');
        localStorage.removeItem('token');
        localStorage.removeItem('admin_user');
        router.push('/admin/login');
    };

    return (
        <div className={styles.dashboardContainer}>
            <aside className={styles.sidebar}>
                <div className={styles.sidebarTitle}>
                    <HandHeart size={28} color="#0070f3" />
                    MataDonasi Admin
                </div>

                <nav className={styles.nav}>
                    <details className={styles.navDetails} open>
                        <summary className={styles.navCategory}>Utama <ChevronDown size={14} /></summary>
                        <div className={styles.navGroup}>
                            <a href="/admin/dashboard" className={`${styles.navItem}`}>
                                <LayoutDashboard size={20} /> Dashboard
                            </a>
                            {(user?.role === 'ADMIN' || user?.role === 'OWNER') && (
                                <>
                                    <a href="/admin/campaigns" className={`${styles.navItem}`}>
                                        <HandHeart size={20} /> Kampanye
                                    </a>
                                    <a href="/admin/donors" className={`${styles.navItem}`}>
                                        <Users size={20} /> Donatur & Doa
                                    </a>
                                </>
                            )}
                        </div>
                    </details>

                    {(user?.role === 'MANAJEMEN' || user?.role === 'OWNER') && (
                        <details className={styles.navDetails} open>
                            <summary className={styles.navCategory}>Keuangan <ChevronDown size={14} /></summary>
                            <div className={styles.navGroup}>
                                <a href="/admin/disbursements" className={`${styles.navItem}`}>
                                    <Banknote size={20} /> Dana Kampanye
                                </a>
                                <a href="/admin/wallet-withdrawals" className={`${styles.navItem}`}>
                                    <CreditCard size={20} /> Tarik Saldo User
                                </a>
                                <a href="/admin/bank-queue" className={`${styles.navItem}`}>
                                    <Clock size={20} /> Antrean Bank
                                </a>
                            </div>
                        </details>
                    )}

                    <details className={styles.navDetails} open>
                        <summary className={styles.navCategory}>Umum <ChevronDown size={14} /></summary>
                        <div className={styles.navGroup}>
                            {user?.role === 'OWNER' && (
                                <a href="/admin/team" className={`${styles.navItem} ${styles.navItemActive}`}>
                                    <Users size={20} /> Manajemen Tim
                                </a>
                            )}
                            <a href="/admin/settings" className={`${styles.navItem}`}>
                                <Settings size={20} /> Pengaturan
                            </a>
                        </div>
                    </details>
                </nav>

                <button onClick={handleLogout} className={styles.logoutBtn}>
                    <LogOut size={20} /> Logout
                </button>
            </aside>

            <main className={styles.mainContent}>
                <header className={styles.header}>
                    <h1 className={styles.headerTitle}>Manajemen Tim Admin</h1>
                    <button onClick={() => setIsAddModalOpen(true)} className={styles.saveBtn} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <Plus size={18} /> Tambah Admin Baru
                    </button>
                </header>

                {/* --- SEARCH & FILTER BAR --- */}
                <div style={{ background: 'white', padding: '1rem', borderRadius: '1rem', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', marginBottom: '1.5rem', display: 'flex', gap: '25px', alignItems: 'center' }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                        <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} size={18} />
                        <input
                            type="text"
                            placeholder="Cari anggota tim..."
                            style={{ width: '100%', padding: '0.6rem 1rem 0.6rem 2.5rem', borderRadius: '0.5rem', border: '1px solid #ddd', outline: 'none' }}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button
                        onClick={() => setIsFilterOpen(!isFilterOpen)}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: '0.6rem 1rem',
                            border: isFilterOpen ? '1px solid #00BA88' : '1px solid #ddd',
                            borderRadius: '0.5rem',
                            background: isFilterOpen ? '#f0fbf8' : 'white',
                            color: isFilterOpen ? '#00BA88' : '#666',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                        }}
                    >
                        <Filter size={16} /> Filter
                    </button>
                </div>

                {isFilterOpen && (
                    <div style={{ background: 'white', padding: '1rem', borderRadius: '1rem', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', marginBottom: '1.5rem', border: '1px solid #eee' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 600, color: '#444' }}>Peran (Role)</label>
                                <select
                                    value={roleFilter}
                                    onChange={(e) => setRoleFilter(e.target.value)}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #ddd', outline: 'none', fontSize: '0.9rem' }}
                                >
                                    <option value="all">Semua Role</option>
                                    <option value="ADMIN">Admin</option>
                                    <option value="MANAJEMEN">Manajemen</option>
                                    <option value="OWNER">Owner</option>
                                </select>
                            </div>
                        </div>
                    </div>
                )}

                <div className={styles.tableContainer}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>NAMA</th>
                                <th>EMAIL</th>
                                <th>ROLE</th>
                                <th>BERGABUNG</th>
                                <th style={{ textAlign: 'right' }}>AKSI</th>
                            </tr>
                        </thead>
                        <tbody>
                            {admins.filter(admin => {
                                const matchesSearch = admin.name.toLowerCase().includes(searchTerm.toLowerCase()) || admin.email.toLowerCase().includes(searchTerm.toLowerCase());
                                const matchesRole = roleFilter === 'all' || admin.role === roleFilter;
                                return matchesSearch && matchesRole;
                            }).map(admin => (
                                <tr key={admin.id}>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                            <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#eee', overflow: 'hidden' }}>
                                                {admin.avatarUrl ? (
                                                    <img src={admin.avatarUrl} alt={admin.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                ) : (
                                                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#888', fontWeight: 700 }}>
                                                        {admin.name.charAt(0)}
                                                    </div>
                                                )}
                                            </div>
                                            <span style={{ fontWeight: 600 }}>{admin.name}</span>
                                        </div>
                                    </td>
                                    <td>{admin.email}</td>
                                    <td>
                                        <span className={styles.badge} style={{
                                            background: admin.role === 'OWNER' ? '#e6f7ff' : '#f6ffed',
                                            color: admin.role === 'OWNER' ? '#1890ff' : '#52c41a',
                                            display: 'inline-flex', alignItems: 'center', gap: 4
                                        }}>
                                            {admin.role === 'OWNER' ? <><ShieldCheck size={12} /> OWNER</> : admin.role === 'MANAJEMEN' ? <><Banknote size={12} /> MANAJEMEN</> : <><Shield size={12} /> ADMIN</>}
                                        </span>
                                    </td>
                                    <td>{new Date(admin.createdAt).toLocaleDateString()}</td>
                                    <td style={{ textAlign: 'right' }}>
                                        {admin.role !== 'OWNER' && (
                                            <button
                                                onClick={() => handleDemote(admin)}
                                                className={styles.editBtn}
                                                style={{ color: '#ef4444', background: '#fff1f0' }}
                                                title="Hapus Akses Admin"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </main>

            {isAddModalOpen && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modal}>
                        <h2 className={styles.modalTitle}>Tambah Admin Baru</h2>
                        <form onSubmit={handleAddAdmin}>
                            <div className={styles.formField}>
                                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, color: '#444' }}>Email User</label>
                                <div style={{ position: 'relative' }}>
                                    <Mail size={18} style={{ position: 'absolute', top: 12, left: 12, color: '#999' }} />
                                    <input
                                        type="email"
                                        className={styles.input}
                                        style={{ paddingLeft: 40 }}
                                        placeholder="contoh: user@donasi.com"
                                        value={newAdminEmail}
                                        onChange={e => setNewAdminEmail(e.target.value)}
                                        required
                                    />
                                </div>
                                <p style={{ fontSize: '0.8rem', color: '#666', marginTop: 6 }}>
                                    User harus sudah terdaftar di aplikasi.
                                </p>
                            </div>
                            <div className={styles.formField}>
                                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, color: '#444', marginBottom: '0.5rem' }}>Role</label>
                                <select
                                    className={styles.input}
                                    value={newAdminRole}
                                    onChange={e => setNewAdminRole(e.target.value as any)}
                                    required
                                >
                                    <option value="ADMIN">Admin (Full Access)</option>
                                    <option value="MANAJEMEN">Manajemen Keuangan</option>
                                </select>
                            </div>
                            <div className={styles.modalActions}>
                                <button type="button" onClick={() => setIsAddModalOpen(false)} className={styles.cancelBtn}>Batal</button>
                                <button type="submit" className={styles.saveBtn}>Jadikan Admin</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
