import styles from './WhyUs.module.css';

export default function WhyUs() {
    return (
        <section className={styles.section}>
            <div className="container">
                <div className={styles.grid}>
                    <div className={styles.featureList}>
                        <div className={styles.heading}>
                            <h2 className={styles.title}>Kenapa Pilih MataDonasi?</h2>
                        </div>
                        <div className={styles.feature}>
                            <h3 className={styles.featureTitle}>Donasi Kilat Tanpa Login</h3>
                            <p className={styles.featureText}>Tak perlu buang waktu daftar akun atau ingat password. Cukup pilih nominal, isi data singkat, dan kebaikanmu langsung tersalurkan dalam hitungan detik.</p>
                        </div>

                        <div className={styles.feature}>
                            <h3 className={styles.featureTitle}>Kasus Terverifikasi & Valid</h3>
                            <p className={styles.featureText}>Bukan sembarang galang dana. Setiap kampanye telah melalui kurasi dan verifikasi manual oleh admin untuk memastikan bantuan jatuh ke tangan yang tepat.</p>
                        </div>
                    </div>

                    <div className={styles.imageBox}>
                        <img src="/handshake.png" alt="Trusted" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                </div>
            </div>
        </section>
    );
}
