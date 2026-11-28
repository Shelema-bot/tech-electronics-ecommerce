import Hero from "../components/Hero/Hero";
import CategoryCard from "../components/CategoryCard/CategoryCard";
import LatestProducts from "../components/LatestProducts/LatestProducts";
import TrustBadges from "../components/TrustBadges/TrustBadges";
import PromoVideo from "../components/PromoVideo/PromoVideo";

function Home() {
  return (
    <>
      <Hero />
      <TrustBadges />
      <PromoVideo />
      <section id="categories">
        <CategoryCard />
      </section>
      <LatestProducts />
    </>
  );
}

export default Home;
