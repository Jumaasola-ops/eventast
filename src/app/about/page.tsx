"use client";

import { useEffect } from "react";
import {
  Globe2,
  Sparkles,
  Shield,
  Users,
  Zap,
  Heart,
  Lightbulb,
  TrendingUp,
  CheckCircle,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";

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
            entry.target.classList.remove("opacity-0", "translate-y-10");
          }
        });
      },
      { threshold: 0.1 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
}

export default function AboutPage() {
  useRevealOnScroll();

  const offerings = [
    {
      icon: Globe2,
      title: "Global Discovery",
      description: "Explore events across continents or right in your neighborhood.",
    },
    {
      icon: Sparkles,
      title: "Smart Recommendations",
      description: "Personalized suggestions tailored to your interests and history.",
    },
    {
      icon: Shield,
      title: "Secure Booking",
      description: "Fast, safe ticket purchasing with multiple payment options.",
    },
    {
      icon: Users,
      title: "Organizer Tools",
      description: "Complete solutions for ticketing, promotion, analytics & management.",
    },
    {
      icon: TrendingUp,
      title: "All Event Types",
      description: "Concerts, sports, conferences, festivals, nightlife & more.",
    },
    {
      icon: Zap,
      title: "Multi-Platform",
      description: "Discover and book anytime, anywhere across devices.",
    },
  ];

  const values = [
    {
      icon: Heart,
      title: "Community First",
      description: "We connect people through shared passions and unforgettable memories.",
    },
    {
      icon: Lightbulb,
      title: "Innovation",
      description: "Constantly evolving with cutting-edge features and improvements.",
    },
    {
      icon: Shield,
      title: "Trust & Security",
      description: "Bank-grade security with verified events and protected payments.",
    },
    {
      icon: Users,
      title: "Inclusivity",
      description: "Every event, organizer, and attendee has a place here.",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-emerald-50/30 to-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        {/* Decorative elements */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-20 left-10 w-72 h-72 bg-emerald-200/40 rounded-full blur-3xl opacity-40" />
          <div className="absolute bottom-0 right-20 w-96 h-96 bg-lime-200/40 rounded-full blur-3xl opacity-30" />
        </div>

        <div className="max-w-4xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 border border-emerald-200/50">
            <Sparkles className="h-4 w-4" />
            Our Story
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-gray-900">
            Events Connect <span className="bg-gradient-to-r from-emerald-600 to-lime-600 bg-clip-text text-transparent">
              Lives
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-gray-700 leading-relaxed max-w-2xl mx-auto">
            EventAST was built on a simple belief: everyone deserves access to extraordinary experiences, and every organizer deserves a platform to share their passion with the world.
          </p>
        </div>
      </section>

      {/* Our Journey Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          <div
            data-reveal
            className="opacity-0 translate-y-10 transition-all duration-700"
          >
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-6">How It Started</h2>
                <p className="text-gray-700 leading-relaxed mb-4">
                  The idea for EventAST was born from observing a fundamental disconnect: while the world is full of incredible events, discovering them and booking seamlessly felt overwhelming. Scattered information, unreliable ticketing systems, and limited global access frustrated both event seekers and organizers.
                </p>
                <p className="text-gray-700 leading-relaxed">
                  We realized there was an opportunity to build something different&mdash;a platform that treats events not just as transactions, but as connections between people and their passions. Today, we&apos;re not just an event marketplace. We&apos;re a community that bridges cultures, creates memories, and opens doors to extraordinary experiences.
                </p>
              </div>
              <div className="relative rounded-3xl overflow-hidden h-96 bg-gradient-to-br from-emerald-500 to-lime-400">
                <div className="absolute inset-0 opacity-20 mix-blend-overlay">
                  <div className="w-full h-full bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><circle cx=%2220%22 cy=%2220%22 r=%225%22 fill=%22white%22/><circle cx=%2260%22 cy=%2240%22 r=%224%22 fill=%22white%22/><circle cx=%2280%22 cy=%2270%22 r=%226%22 fill=%22white%22/><circle cx=%2235%22 cy=%2280%22 r=%223%22 fill=%22white%22/></svg>')]" />
                </div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center text-white">
                    <div className="text-6xl font-bold mb-2">∞</div>
                    <p className="text-lg font-semibold">Limitless Possibilities</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Vision Cards */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white/50">
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-2 gap-8">
            <div
              data-reveal
              className="opacity-0 translate-y-10 transition-all duration-700 group"
            >
              <div className="relative rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50/80 to-emerald-50/40 p-8 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                <div className="absolute top-6 right-6 h-12 w-12 rounded-full bg-emerald-200/50 flex items-center justify-center">
                  <Lightbulb className="h-6 w-6 text-emerald-700" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">Our Mission</h3>
                <p className="text-gray-700 leading-relaxed">
                  To empower people everywhere to discover, book, and enjoy unforgettable experiences, while helping organizers connect with audiences and grow their events globally.
                </p>
              </div>
            </div>

            <div
              data-reveal
              className="opacity-0 translate-y-10 transition-all duration-700"
            >
              <div className="relative rounded-3xl border border-lime-100 bg-gradient-to-br from-lime-50/80 to-lime-50/40 p-8 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                <div className="absolute top-6 right-6 h-12 w-12 rounded-full bg-lime-200/50 flex items-center justify-center">
                  <Globe2 className="h-6 w-6 text-lime-700" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">Our Vision</h3>
                <p className="text-gray-700 leading-relaxed">
                  A world where every event is accessible, every organizer has a platform, and every attendee has the chance to live their passion—no matter where they are in the world.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What We Offer */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              What We Offer
            </h2>
            <p className="text-lg text-gray-600">
              Everything you need to discover, create, and experience amazing events
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {offerings.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  data-reveal
                  className="opacity-0 translate-y-10 transition-all duration-700"
                >
                  <div className="group h-full rounded-2xl border border-gray-200 bg-white/60 p-6 shadow-sm hover:shadow-lg hover:border-emerald-200 transition-all duration-300 hover:-translate-y-1">
                    <Icon className="h-8 w-8 text-emerald-600 mb-4 group-hover:scale-110 transition-transform stroke-[1.5]" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {item.title}
                    </h3>
                    <p className="text-gray-600 text-sm leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why Choose Us - Values */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-emerald-50/50 to-lime-50/30">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Why Choose EventAST?
            </h2>
            <p className="text-lg text-gray-600">
              We&apos;re different because we care about every detail
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {values.map((value, idx) => {
              const Icon = value.icon;
              return (
                <div
                  key={idx}
                  data-reveal
                  className="opacity-0 translate-y-10 transition-all duration-700"
                >
                  <div className="rounded-2xl border border-emerald-100 bg-white/70 p-8 shadow-sm hover:shadow-md transition-all duration-300">
                    <div className="flex items-start gap-4">
                      <Icon className="h-6 w-6 text-emerald-600 flex-shrink-0 mt-1 stroke-[1.5]" />
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          {value.title}
                        </h3>
                        <p className="text-gray-600 leading-relaxed">
                          {value.description}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Who This Is For */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12">
            <div
              data-reveal
              className="opacity-0 translate-y-10 transition-all duration-700"
            >
              <div className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-white to-emerald-50/30 p-8">
                <Sparkles className="h-8 w-8 text-emerald-600 mb-6 stroke-[1.5]" />
                <h3 className="text-2xl font-bold text-gray-900 mb-4">
                  For Event Seekers
                </h3>
                <p className="text-gray-700 leading-relaxed mb-6">
                  Whether you&apos;re planning a night out, attending a global summit, or exploring new passions, EventAST ensures you never miss the experiences that bring joy, learning, and connection into your life.
                </p>
                <ul className="space-y-3">
                  {[
                    "Discover events tailored to your interests",
                    "Book securely with just a few clicks",
                    "Get personalized recommendations",
                    "Access events worldwide",
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-center gap-3 text-sm text-gray-700">
                      <CheckCircle className="h-5 w-5 text-emerald-500 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div
              data-reveal
              className="opacity-0 translate-y-10 transition-all duration-700"
            >
              <div className="rounded-3xl border border-lime-100 bg-gradient-to-br from-white to-lime-50/30 p-8">
                <TrendingUp className="h-8 w-8 text-emerald-600 mb-6 stroke-[1.5]" />
                <h3 className="text-2xl font-bold text-gray-900 mb-4">
                  For Organizers
                </h3>
                <p className="text-gray-700 leading-relaxed mb-6">
                  We provide a powerful, intuitive platform to reach wider audiences, streamline ticket sales, and manage events effectively—so you focus on creating remarkable experiences while we handle the rest.
                </p>
                <ul className="space-y-3">
                  {[
                    "Reach a global audience instantly",
                    "Easy-to-use ticketing system",
                    "Real-time analytics dashboard",
                    "Marketing & promotion tools",
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-center gap-3 text-sm text-gray-700">
                      <CheckCircle className="h-5 w-5 text-emerald-500 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Promise */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-emerald-50 via-lime-50 to-emerald-50">
        <div className="max-w-4xl mx-auto text-center">
          <div
            data-reveal
            className="opacity-0 translate-y-10 transition-all duration-700"
          >
            <Heart className="h-12 w-12 text-emerald-600 mx-auto mb-6 stroke-[1.5]" />
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-6">
              Our Promise to You
            </h2>
            <p className="text-lg text-gray-700 leading-relaxed mb-4">
              At EventAST, we don&apos; t just list events. We create connections, fuel passions, and open doors to experiences that shape lives. We quietly handle the complex stuff—fraud checks, compliance, secure payments—so you can focus on what matters: the human experience.
            </p>
            <p className="text-lg text-gray-700 leading-relaxed font-semibold">
              Because here, it&apos; s not just about booking events. It&apos; s about living them.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center">
          <div
            data-reveal
            className="opacity-0 translate-y-10 transition-all duration-700"
          >
            <h2 className="text-3xl font-bold text-gray-900 mb-6">
              Ready to Create Your Next Memory?
            </h2>
            <p className="text-lg text-gray-600 mb-8">
              Join thousands of event seekers and organizers who trust EventAST
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/events"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-lime-500 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-emerald-500/30 transition-all hover:-translate-y-1 hover:shadow-xl"
              >
                Explore Events
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                href="/fundraise/create"
                className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-emerald-600 bg-white px-8 py-4 text-base font-semibold text-emerald-600 hover:bg-emerald-50 transition-all"
              >
                Create an Event
                <ArrowRight className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}


