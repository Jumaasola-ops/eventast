import Hero from "../components/Hero";
import Categories from "../components/Categories";
import UpcomingCarousel from "../components/UpcomingCarousel";
import Footer from "../components/Footer";

export default function Home() {
  return (
    <div className="font-sans min-h-screen bg-[--background] text-[--foreground]">
      <main className="mx-auto flex flex-col gap-8 sm:gap-12 lg:gap-16">
        <Hero />

        <UpcomingCarousel />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <Categories />
        </div>
      </main>

      <Footer />
    </div>
  );
}
