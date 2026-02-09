'use client';

import { useState } from 'react';
import { Calculator } from 'lucide-react';
import styles from './ZakatCalculator.module.css';

export default function ZakatCalculator() {
    const [income, setIncome] = useState('');
    const [zakat, setZakat] = useState(0);

    const calculateZakat = (value: string) => {
        // Remove non-numeric chars
        const numericValue = parseInt(value.replace(/\D/g, '') || '0');
        setIncome(numericValue.toLocaleString('id-ID'));
        setZakat(Math.floor(numericValue * 0.025));
    };

    return (
        <div className={styles.container}>
            <div className={styles.title}>
                <Calculator className="w-5 h-5 text-emerald-500" />
                Kalkulator Zakat Profesi
            </div>

            <div className={styles.inputGroup}>
                <label className={styles.label}>Penghasilan Bulanan</label>
                <div className={styles.inputWrapper}>
                    <span className={styles.inputPrefix}>Rp</span>
                    <input
                        type="text"
                        className={styles.input}
                        value={income}
                        onChange={(e) => calculateZakat(e.target.value)}
                        placeholder="0"
                    />
                </div>
            </div>

            <div className={styles.resultBox}>
                <div className={styles.resultLabel}>Wajib Zakat (2.5%)</div>
                <div className={styles.resultAmount}>
                    Rp {zakat.toLocaleString('id-ID')}
                </div>
            </div>

            <div className={styles.niatContainer}>
                <h4 className={styles.niatTitle}>Niat Zakat Fitrah/Profesi</h4>
                <p className={styles.niatArabic}>نَوَيْتُ أَنْ أُخْرِجَ زَكَاةَ مَالِي فَرْضًا لِلَّهِ تَعَالَى</p>
                <p className={styles.niatText}>
                    "Saya berniat mengeluarkan zakat harta saya, fardhu karena Allah Ta'ala."
                </p>
            </div>

            <button className={styles.payBtn}>
                Bayar Zakat Sekarang
            </button>
        </div>
    );
}
