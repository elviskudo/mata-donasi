const fs = require('fs');
const glob = require('glob');
const path = require('path');

const cssDir = path.join(process.cwd(), 'src/app/admin');
const pageFiles = glob.sync('**/page.tsx', { cwd: cssDir, absolute: true });

pageFiles.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');

    // Extract the portion to replace using regex
    const navRegex = /<nav className=\{styles\.nav\}>([\s\S]*?)<\/nav>/;
    const match = content.match(navRegex);

    if (match) {
        let text = match[0];
        const isAdminUser = text.includes('adminUser?.role');
        const userVar = isAdminUser ? 'adminUser' : 'user';

        const relativePath = path.relative(cssDir, file);
        const folderName = path.dirname(relativePath);
        const activePath = `/admin/${folderName}`;
        const finalActivePath = activePath === '/admin/create-campaign' ? '/admin/campaigns' : activePath;
        const getActive = (p) => finalActivePath === p ? ' ${styles.navItemActive}' : '';

        const newNav = `<nav className={styles.nav}>
                    <details className={styles.navDetails} open>
                        <summary className={styles.navCategory}>Utama <ChevronDown size={14} /></summary>
                        <div className={styles.navGroup}>
                            <a href="/admin/dashboard" className={\`\${styles.navItem}${getActive('/admin/dashboard')}\`}>
                                <LayoutDashboard size={20} /> Dashboard
                            </a>
                            {(${userVar}?.role === 'ADMIN' || ${userVar}?.role === 'OWNER') && (
                                <>
                                    <a href="/admin/campaigns" className={\`\${styles.navItem}${getActive('/admin/campaigns')}\`}>
                                        <HandHeart size={20} /> Kampanye
                                    </a>
                                    <a href="/admin/donors" className={\`\${styles.navItem}${getActive('/admin/donors')}\`}>
                                        <Users size={20} /> Donatur & Doa
                                    </a>
                                </>
                            )}
                        </div>
                    </details>

                    {(${userVar}?.role === 'MANAJEMEN' || ${userVar}?.role === 'OWNER') && (
                        <details className={styles.navDetails} open>
                            <summary className={styles.navCategory}>Keuangan <ChevronDown size={14} /></summary>
                            <div className={styles.navGroup}>
                                <a href="/admin/disbursements" className={\`\${styles.navItem}${getActive('/admin/disbursements')}\`}>
                                    <Banknote size={20} /> Dana Kampanye
                                </a>
                                <a href="/admin/wallet-withdrawals" className={\`\${styles.navItem}${getActive('/admin/wallet-withdrawals')}\`}>
                                    <CreditCard size={20} /> Tarik Saldo User
                                </a>
                                <a href="/admin/bank-queue" className={\`\${styles.navItem}${getActive('/admin/bank-queue')}\`}>
                                    <Clock size={20} /> Antrean Bank
                                </a>
                            </div>
                        </details>
                    )}

                    <details className={styles.navDetails} open>
                        <summary className={styles.navCategory}>Umum <ChevronDown size={14} /></summary>
                        <div className={styles.navGroup}>
                            {${userVar}?.role === 'OWNER' && (
                                <a href="/admin/team" className={\`\${styles.navItem}${getActive('/admin/team')}\`}>
                                    <Users size={20} /> Manajemen Tim
                                </a>
                            )}
                            <a href="/admin/settings" className={\`\${styles.navItem}${getActive('/admin/settings')}\`}>
                                <Settings size={20} /> Pengaturan
                            </a>
                        </div>
                    </details>
                </nav>`;

        content = content.replace(navRegex, newNav);
        fs.writeFileSync(file, content);
        console.log('Updated nav in ' + file);
    }
});
