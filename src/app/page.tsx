import MapExplorer from "@/components/explorer/MapExplorer";
import Announcements from "@/components/site/Announcements";
import Footer from "@/components/site/Footer";
import Header from "@/components/site/Header";
import Hero from "@/components/site/Hero";
import Services from "@/components/site/Services";
import TopBar from "@/components/site/TopBar";
import Transparency from "@/components/site/Transparency";
import { getHeroStats, getSiteConfig } from "@/lib/server-data";

/** Re-read the published JSON hourly so refreshed data appears without a redeploy. */
export const revalidate = 3600;

export default async function HomePage() {
  const [site, stats] = await Promise.all([getSiteConfig(), getHeroStats()]);

  return (
    <>
      <TopBar />
      <Header agency={site.agency} />
      <main className="flex-1 bg-slate-50">
        <Hero hero={site.hero} stats={stats} />

        <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <MapExplorer />
          <Announcements items={site.announcements} />
          <Services items={site.services} />
          <Transparency items={site.transparency} />
        </div>
      </main>
      <Footer site={site} />
    </>
  );
}
