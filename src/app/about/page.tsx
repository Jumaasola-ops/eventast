"use client";

import { useEffect, useRef } from "react";

function useRevealOnScroll() {
  useEffect(() => {
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>("[data-reveal]")
    );
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("opacity-100", "translate-y-0");
            entry.target.classList.remove("opacity-0", "translate-y-6");
          }
        });
      },
      { threshold: 0.12 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
}

type TicketTier = "Regular" | "VIP" | "VVIP";

function MovingTicket({ tier, index }: { tier: TicketTier; index: number }) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    const handleMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const rx = ((y - rect.height / 2) / rect.height) * -10; // rotateX
      const ry = ((x - rect.width / 2) / rect.width) * 10; // rotateY
      el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(0)`;
    };

    const reset = () => {
      el.style.transform = "perspective(900px) rotateX(0) rotateY(0)";
    };

    el.addEventListener("mousemove", handleMove);
    el.addEventListener("mouseleave", reset);
    return () => {
      el.removeEventListener("mousemove", handleMove);
      el.removeEventListener("mouseleave", reset);
    };
  }, []);

  const tierStyles: Record<TicketTier, { gradient: string; accent: string; text: string }> = {
    Regular: {
      gradient: "from-slate-600 to-indigo-500",
      accent: "bg-indigo-200/30",
      text: "text-indigo-50",
    },
    VIP: {
      gradient: "from-fuchsia-600 to-rose-500",
      accent: "bg-rose-200/30",
      text: "text-rose-50",
    },
    VVIP: {
      gradient: "from-emerald-600 to-amber-400",
      accent: "bg-amber-200/40",
      text: "text-emerald-50",
    },
  };

  const { gradient, accent, text } = tierStyles[tier];

  return (
    <div
      ref={cardRef}
      className={`group relative w-72 h-40 rounded-2xl bg-gradient-to-br ${gradient} text-white shadow-2xl transition-transform duration-200 will-change-transform select-none overflow-hidden`}
    >
      <div className="pointer-events-none absolute -inset-1 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
        <div className="absolute -left-1/2 -top-1/2 h-[200%] w-[200%] rotate-12 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.25),transparent_60%)] animate-pulse" />
      </div>
      <div className="p-4 flex flex-col h-full">
        <div className="flex items-center justify-between">
          <div className="text-xs uppercase tracking-widest opacity-95">EventAST</div>
          <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${text} ${accent} backdrop-blur-sm`}>{tier}</span>
        </div>
        <div className="mt-auto">
          <div className="text-lg font-extrabold leading-none">E‑Ticket</div>
          <div className="text-[10px] opacity-95">Admit One • {tier}</div>
        </div>
      </div>
      <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 border-t border-dashed border-white/40" />
      <div className="absolute -left-3 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-white/25" />
      <div className="absolute -right-3 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full bg-white/25" />
      <div className="absolute right-4 top-1/2 -translate-y-1/2 h-28 w-7 bg-white/25 backdrop-blur-sm rounded-sm overflow-hidden">
        <div className="absolute inset-0 bg-[conic-gradient(from_0deg,rgba(255,255,255,0.2),transparent_40%,rgba(255,255,255,0.2))] animate-pulse" />
      </div>
      <div className="absolute bottom-3 right-4 flex gap-0.5 opacity-80">
        {Array.from({ length: 18 }).map((_, i) => (
          <div key={i} className={`h-8 ${i % 5 === 0 ? "w-1.5" : i % 3 === 0 ? "w-1" : "w-0.5"} bg-black/60`} />
        ))}
      </div>
    </div>
  );
}

export default function AboutPage() {
  useRevealOnScroll();

  return (
    <div className="min-h-screen bg-[--background] text-[--foreground]">
      <section className="bg-gradient-to-b from-emerald-700 to-emerald-600 text-white">
        <div className="max-w-6xl mx-auto px-6 py-24 text-center">
          <h1 className="text-4xl sm:text-5xl font-extrabold">About Us</h1>
          <p className="mt-4 max-w-3xl mx-auto text-emerald-50/90">
            At EventAST, we believe life is best lived through experiences. That is why we have built your
            go-to platform for discovering, booking, and sharing amazing events around the world. From
            electrifying concerts and cultural festivals to transformative workshops, conferences, and
            intimate local gatherings, we make it simple to find and attend the events that matter most to you.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-6 perspective-[1200px]">
            {([
              { tier: "Regular" as TicketTier },
              { tier: "VIP" as TicketTier },
              { tier: "VVIP" as TicketTier },
            ] as const).map((item, i) => (
              <MovingTicket key={item.tier} index={i} tier={item.tier} />
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 py-16 space-y-14">
        <div data-reveal className="opacity-0 translate-y-6 transition-all duration-700">
          <h2 className="text-2xl sm:text-3xl font-bold">Our Story</h2>
          <p className="mt-3 text-foreground/80">
            The idea for EventAST was born from a simple observation: while the world is full of incredible
            events, discovering them and booking seamlessly often feels overwhelming. Scattered information,
            unreliable ticketing, and limited global access inspired us to create one central hub where event
            seekers and organizers can connect effortlessly.
          </p>
          <p className="mt-3 text-foreground/80">
            Today, we are more than just an event marketplace. We are a community that bridges cultures,
            passions, and people, turning ordinary days into extraordinary memories.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-10">
          <div data-reveal className="opacity-0 translate-y-6 transition-all duration-700">
            <h3 className="text-xl font-semibold">Our Mission</h3>
            <p className="mt-3 text-foreground/80">
              To empower people everywhere to discover, book, and enjoy unforgettable experiences, while
              helping organizers connect with audiences and grow their events globally.
            </p>
          </div>
          <div data-reveal className="opacity-0 translate-y-6 transition-all duration-700">
            <h3 className="text-xl font-semibold">Our Vision</h3>
            <p className="mt-3 text-foreground/80">
              A world where every event is accessible, every organizer has a platform, and every attendee has
              the chance to live their passion no matter where they are.
            </p>
          </div>
        </div>

        <div data-reveal className="opacity-0 translate-y-6 transition-all duration-700">
          <h3 className="text-xl font-semibold">What We Offer</h3>
          <ul className="mt-4 grid sm:grid-cols-2 gap-3 text-foreground/85">
            <li className="p-4 rounded-xl bg-white/5 ring-1 ring-emerald-200/30">
              <span className="font-medium">Global Event Discovery:</span> Explore events happening across continents or right in your neighborhood.
            </li>
            <li className="p-4 rounded-xl bg-white/5 ring-1 ring-emerald-200/30">
              <span className="font-medium">Smart Recommendations:</span> Personalized suggestions tailored to your interests, past bookings, and location.
            </li>
            <li className="p-4 rounded-xl bg-white/5 ring-1 ring-emerald-200/30">
              <span className="font-medium">Seamless Booking:</span> Secure and fast ticket purchasing with multiple safe payment options.
            </li>
            <li className="p-4 rounded-xl bg-white/5 ring-1 ring-emerald-200/30">
              <span className="font-medium">Organizer Tools:</span> End-to-end solutions for event creators, including ticketing, promotion, analytics, and attendee management.
            </li>
            <li className="p-4 rounded-xl bg-white/5 ring-1 ring-emerald-200/30">
              <span className="font-medium">All Event Types:</span> Concerts, sports, conferences, art shows, religious gatherings, food festivals, nightlife, charity events, and more.
            </li>
            <li className="p-4 rounded-xl bg-white/5 ring-1 ring-emerald-200/30">
              <span className="font-medium">Mobile and Web Access:</span> Discover and book events anytime, anywhere, across devices.
            </li>
          </ul>
        </div>

        <div className="grid md:grid-cols-2 gap-10">
          <div data-reveal className="opacity-0 translate-y-6 transition-all duration-700">
            <h3 className="text-xl font-semibold">Why Choose Us?</h3>
            <ul className="mt-3 space-y-2 text-foreground/85 list-disc pl-5">
              <li><span className="font-medium">Trust and Security:</span> Verified events and protected payments give you peace of mind.</li>
              <li><span className="font-medium">Diversity and Inclusion:</span> From global headliners to hidden gems, every event has a place here.</li>
              <li><span className="font-medium">Community First:</span> We connect people through shared passions and unforgettable experiences.</li>
              <li><span className="font-medium">Innovation:</span> Constantly evolving with cutting-edge features to improve discovery, booking, and engagement.</li>
            </ul>
          </div>
          <div data-reveal className="opacity-0 translate-y-6 transition-all duration-700">
            <h3 className="text-xl font-semibold">For Event Seekers</h3>
            <p className="mt-3 text-foreground/80">
              Whether you are planning a night out, attending a global summit, or exploring new hobbies, EventAST
              ensures you never miss out on experiences that bring joy, learning, and connection.
            </p>
            <h3 className="mt-8 text-xl font-semibold">For Organizers</h3>
            <p className="mt-3 text-foreground/80">
              We provide a powerful platform to reach wider audiences, streamline ticket sales, and manage events
              effectively, so you can focus on creating remarkable experiences while we handle the rest.
            </p>
          </div>
        </div>

        <div data-reveal className="opacity-0 translate-y-6 transition-all duration-700">
          <h3 className="text-xl font-semibold">Our Promise</h3>
          <p className="mt-3 text-foreground/80">
            At EventAST, we do not just list events. We create connections, fuel passions, and open doors to
            experiences that shape lives. With us, every click is a step closer to your next great memory.
          </p>
          <p className="mt-3 text-foreground/80">
            Because here, it is not just about booking events. It is about living them.
          </p>
        </div>
      </section>
    </div>
  );
}


