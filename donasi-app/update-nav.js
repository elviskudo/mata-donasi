const fs = require('fs');
const glob = require('glob');
const path = require('path');

const cssDir = path.join(process.cwd(), 'src/app/admin');
const files = glob.sync('**/page.tsx', { cwd: cssDir, absolute: true });

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');

    // Extract the portion to replace using regex
    const navRegex = /<nav className=\{styles\.nav\}>([\s\S]*?)<\/nav>/;
    const match = content.match(navRegex);

    if (match) {
        // Find the current active path based on the file path
        const relativePath = path.relative(cssDir, file);
        const folderName = path.dirname(relativePath); // e.g., 'dashboard', 'campaigns'
        const activePath = `/admin/${folderName}`;

        const isDashboardActive = activePath === '/admin/dashboard' ? ' ${styles.navItemActive}' : '';
        const isCampaignsActive = activePath === '/admin/campaigns' ? ' ${styles.navItemActive}' : '';
        const isDonorsActive = activePath === '/admin/donors' ? ' ${styles.navItemActive}' : '';
        const isDisbursementsActive = activePath === '/admin/disbursements' ? ' ${styles.navItemActive}' : '';
        const isWalletActive = activePath === '/admin/wallet-withdrawals' ? ' ${styles.navItemActive}' : '';
        const isBankQueueActive = activePath === '/admin/bank-queue' ? ' ${styles.navItemActive}' : '';
        const isTeamActive = activePath === '/admin/team' ? ' ${styles.navItemActive}' : '';
        const isSettingsActive = activePath === '/admin/settings' ? ' ${styles.navItemActive}' : '';

        // Wait, some pages might not be in the exact path (e.g. create-campaign). 
        // Let's adjust for create-campaign to highlight campaigns
        const finalActivePath = activePath === '/admin/create-campaign' ? '/admin/campaigns' : activePath;

        const getActive = (path) => finalActivePath === path ? ' ${styles.navItemActive}' : '';

        const newNav = `<nav className={styles.nav}>
                    <div className={styles.navCategory}>Utama</div>
                    <a href="/admin/dashboard" className={\`${styles.navItem}${getActive('/admin/dashboard')}\`}>
                        <LayoutDashboard size={20} /> Dashboard
                    </a>
                    {(user?.role === 'ADMIN' || user?.role === 'OWNER') && (
                        <>
                            <a href="/admin/campaigns" className={\`${styles.navItem}${getActive('/admin/campaigns')}\`}>
                                <HandHeart size={20} /> Kampanye
                            </a>
                            <a href="/admin/donors" className={\`${styles.navItem}${getActive('/admin/donors')}\`}>
                                <Users size={20} /> Donatur & Doa
                            </a>
                        </>
                    )}
                    <a href="/admin/disbursements" className={\`${styles.navItem}${getActive('/admin/disbursements')}\`}>
                        <Banknote size={20} /> Dana Kampanye
                    </a>

                    <div className={styles.navCategory}>Keuangan</div>
                    <a href="/admin/wallet-withdrawals" className={\`${styles.navItem}${getActive('/admin/wallet-withdrawals')}\`}>
                        <CreditCard size={20} /> Tarik Saldo User
                    </a>
                    <a href="/admin/bank-queue" className={\`${styles.navItem}${getActive('/admin/bank-queue')}\`}>
                        <Clock size={20} /> Antrean Bank
                    </a>

                    {user?.role === 'OWNER' && (
                        <>
                            <div className={styles.navCategory}>Umum</div>
                            <a href="/admin/team" className={\`${styles.navItem}${getActive('/admin/team')}\`}>
                                <Users size={20} /> Manajemen Tim
                            </a>
                            <a href="/admin/settings" className={\`${styles.navItem}${getActive('/admin/settings')}\`}>
                                <Settings size={20} /> Pengaturan
                            </a>
                        </>
                    )}
                </nav>`;

        content = content.replace(navRegex, newNav);
        fs.writeFileSync(file, content);
        console.log('Updated nav in ' + file);
    }
});
