import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import StatsBar from '@/components/StatsBar';
import CategoryGrid from '@/components/CategoryGrid';
import CampaignSection from '@/components/CampaignSection';
import RealtimeCampaigns from '@/components/RealtimeCampaigns';
import WhyUs from '@/components/WhyUs';
import PrayerWall from '@/components/PrayerWall';
import Footer from '@/components/Footer';

import styles from './page.module.css';

export default function Home() {
  return (
    <main className={styles.main}>
      <Navbar />
      <Hero />
      <StatsBar />
      <CategoryGrid />
      <CampaignSection />
      <RealtimeCampaigns />
      <WhyUs />
      <PrayerWall />
      <Footer />
    </main>
  );
}
