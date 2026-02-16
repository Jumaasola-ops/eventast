"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Globe2,
  HeartHandshake,
  Search,
  Filter,
} from "lucide-react";

type Category =
  | "All"
  | "Health & Medical"
  | "Education"
  | "Community"
  | "Personal Causes"
  | "Charity";

type Fundraiser = {
  id: string;
  title: string;
  organizer: string;
  category: Category;
  raised: number;
  goal: number;
  supporters: number;
  daysLeft: number;
  badge?: string;
};

// This array will be populated from real data once fundraising campaigns are live.
// For now we keep it empty so the page only shows the systematic empty state.
const fundraisers: Fundraiser[] = [];

const CATEGORIES: Category[] = [
  "All",
  "Health & Medical",
  "Education",
  "Community",
  "Personal Causes",
  "Charity",
];

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

function ProgressBar({ value }: { value: number }) {
  const safeValue = Math.min(100, Math.max(0, value));
  return (
    <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
      <div
        className="h-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-lime-400 transition-all duration-500"
        style={{ width: `${safeValue}%` }}
      />
    </div>
  );
}

function FundraiserCard({ fundraiser }: { fundraiser: Fundraiser }) {
  const progress = (fundraiser.raised / fundraiser.goal) * 100;

  return (
    <div className="group flex flex-col rounded-2xl border border-gray-100 bg-white/80 p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-emerald-100 hover:shadow-xl">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-600">
            {fundraiser.category}
          </p>
          <h3 className="text-base font-semibold text-gray-900 line-clamp-2">
            {fundraiser.title}
          </h3>
        </div>
        {fundraiser.badge && (
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
            <Sparkles className="mr-1 h-3 w-3" />
            {fundraiser.badge}
          </span>
        )}
      </div>

      <p className="mb-4 text-xs text-gray-500">
        by <span className="font-medium text-gray-700">{fundraiser.organizer}</span>
      </p>

      <div className="mb-3 space-y-2">
        <div className="flex items-center justify-between text-xs text-gray-600">
          <span className="font-semibold text-gray-900">
            {formatCurrency(fundraiser.raised)}
          </span>
          <span>of {formatCurrency(fundraiser.goal)} goal</span>
        </div>
        <ProgressBar value={progress} />
        <div className="flex items-center justify-between text-[11px] text-gray-500">
          <span>{Math.round(progress)}% funded</span>
          <span>
            {fundraiser.supporters.toLocaleString()} supporter
            {fundraiser.supporters === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between pt-3 text-[11px] text-gray-500">
        <span className="inline-flex items-center rounded-full bg-gray-50 px-2 py-0.5">
          {fundraiser.daysLeft} days left
        </span>
        <button className="inline-flex items-center gap-1 text-emerald-600 hover:text-emerald-700">
          View details
          <ArrowRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

// Lightweight typewriter animation for short, static phrases
function Typewriter({
  text,
  speed = 35,
  className = "",
}: {
  text: string;
  speed?: number;
  className?: string;
}) {
  const [displayed, setDisplayed] = useState("");

  useEffect(() => {
    setDisplayed("");
    if (!text) return;

    let index = 0;
    const interval = window.setInterval(() => {
      index += 1;
      setDisplayed(text.slice(0, index));
      if (index >= text.length) {
        window.clearInterval(interval);
      }
    }, speed);

    return () => window.clearInterval(interval);
  }, [text, speed]);

  return (
    <span className={className}>
      {displayed}
      <span className="inline-block w-[1px] -mb-[2px] animate-pulse bg-emerald-500 align-middle" />
    </span>
  );
}

export default function FundraisePage() {
  const [selectedCategory, setSelectedCategory] = useState<Category>("All");
  const [query, setQuery] = useState("");
  const [goalAmount, setGoalAmount] = useState(0);

  // Platform fee configuration (can be updated once your pricing is final)
  const platformFeePercent = 2.9;
  const platformFeeRate = platformFeePercent / 100;
  const showHighTierQuote = goalAmount >= 2000000;

  const hasFundraisers = fundraisers.length > 0;

  const filteredFundraisers = useMemo(() => {
    return fundraisers.filter((f) => {
      const matchesCategory =
        selectedCategory === "All" || f.category === selectedCategory;
      const matchesQuery =
        !query.trim() ||
        f.title.toLowerCase().includes(query.toLowerCase()) ||
        f.organizer.toLowerCase().includes(query.toLowerCase());
      return matchesCategory && matchesQuery;
    });
  }, [selectedCategory, query]);

  const totalRaised = hasFundraisers
    ? fundraisers.reduce((sum, f) => sum + f.raised, 0)
    : 0;
  const totalSupporters = hasFundraisers
    ? fundraisers.reduce((sum, f) => sum + f.supporters, 0)
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 via-lime-25 to-white">
      {/* Hero Section */}
      <section className="pt-24 pb-16 px-4">
        <div className="mx-auto flex max-w-6xl flex-col gap-12 md:flex-row md:items-center">
          {/* Left content */}
          <div className="flex-1 space-y-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              Built for modern, borderless giving
            </div>

            <div>
              <h1 className="text-balance text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
                Raise funds with{" "}
                <span className="bg-gradient-to-r from-emerald-500 via-emerald-600 to-lime-500 bg-clip-text text-transparent">
                  zero chaos
                </span>
                , just impact.
              </h1>
              <p className="mt-5 max-w-xl text-lg text-gray-700">
                You bring the story, we handle the heavy lifting—secure payments,
                global reach, and tools that actually feel human. Create a
                fundraiser that looks as serious as your mission.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/fundraise/create"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-7 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/30 transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-xl"
              >
                Start a fundraiser
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-emerald-700">
                See how it works
              </button>
            </div>

            <div className="flex flex-wrap gap-6 text-sm text-gray-600">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Funds raised on EventAST
                </p>
                {hasFundraisers ? (
                  <p className="text-lg font-semibold text-gray-900">
                    {formatCurrency(totalRaised)}+
                  </p>
                ) : (
                  <p className="text-xs text-gray-600">
                    Once campaigns are live, total funds raised will appear here.
                  </p>
                )}
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Global supporters
                </p>
                {hasFundraisers ? (
                  <p className="text-lg font-semibold text-gray-900">
                    {totalSupporters.toLocaleString()}+
                  </p>
                ) : (
                  <p className="text-xs text-gray-600">
                    Supporter counts will update automatically as donations come in.
                  </p>
                )}
              </div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs text-gray-600 shadow-sm">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Bank‑grade security & fraud checks
              </div>
            </div>
          </div>

          {/* Right: “Why host on EventAST?” card */}
          <div className="flex-1">
            <div className="relative rounded-3xl border border-emerald-100 bg-white/80 p-6 shadow-xl backdrop-blur">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-700">
                <Globe2 className="h-3.5 w-3.5" />
                From local communities to global campaigns
              </div>

              <ul className="space-y-4 text-sm text-gray-700">
                <li className="flex gap-3">
                  <div className="mt-1 h-5 w-5 flex-shrink-0 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold">
                    1
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">
                      Share your story like a human, not a form field.
                    </p>
                    <p className="mt-1 text-gray-600">
                      Craft a page with photos, milestones, and updates that help
                      people feel exactly who they’re supporting.
                    </p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <div className="mt-1 h-5 w-5 flex-shrink-0 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold">
                    2
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">
                      Accept donations from anywhere.
                    </p>
                    <p className="mt-1 text-gray-600">
                      Friends, alumni, and strangers across borders can support
                      you in a few clicks—no weird detours or clunky flows.
                    </p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <div className="mt-1 h-5 w-5 flex-shrink-0 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold">
                    3
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">
                      See progress in real time.
                    </p>
                    <p className="mt-1 text-gray-600">
                      Live progress bars, supporter counts, and activity logs
                      keep your community excited and engaged.
                    </p>
                  </div>
                </li>
              </ul>

              <div className="mt-6 flex items-center gap-3 rounded-2xl bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
                <HeartHandshake className="h-4 w-4" />
                <p>
                  You focus on people and storytelling. We quietly handle fraud
                  checks, receipts, and compliance in the background.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filters + Featured Fundraisers */}
      <section className="bg-white/70 py-12 px-4">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 lg:flex-row">
          {/* Filters */}
          <aside className="w-full max-w-xs space-y-6 rounded-2xl border border-gray-100 bg-white/90 p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-900">
                Explore live fundraisers
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-gray-50 px-2 py-0.5 text-[11px] text-gray-500">
                <Filter className="h-3 w-3" />
                Smart filters
              </span>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Category
                </p>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                        selectedCategory === cat
                          ? "bg-emerald-600 text-white shadow-sm"
                          : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Search
                </p>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search by name or organizer"
                    className="w-full rounded-full border border-gray-200 bg-white py-2.5 pl-9 pr-3 text-xs text-gray-900 outline-none ring-0 transition-colors placeholder:text-gray-400 focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4 text-[11px] text-gray-500">
              <p>
                Once you start fundraising, your live campaigns will appear here
                with photos, updates, and real-time activity for donors.
              </p>
            </div>
          </aside>

          {/* Fundraisers grid */}
          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Featured fundraisers
                </h2>
                <p className="text-xs text-gray-500">
                  Curated campaigns that show what’s possible on EventAST.
                </p>
              </div>
              <span className="text-xs text-gray-500">
                Showing{" "}
                <span className="font-medium text-gray-900">
                  {filteredFundraisers.length}
                </span>{" "}
                of {fundraisers.length}
              </span>
            </div>

            {filteredFundraisers.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50/60 px-6 py-10 text-center">
                <p className="text-sm font-medium text-gray-800">
                  No fundraisers match that search… yet.
                </p>
                <p className="mt-1 text-xs text-gray-500 max-w-sm">
                  Try a different keyword, or be the first to create a fundraiser
                  in this category.
                </p>
                <Link
                  href="/fundraise/create"
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Create your first fundraiser
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredFundraisers.map((fundraiser) => (
                  <FundraiserCard key={fundraiser.id} fundraiser={fundraiser} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Pricing & Earnings section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-emerald-50/40 to-emerald-100/40 px-4 py-16">
        {/* Subtle floating orbs for depth */}
        <div className="pointer-events-none absolute -left-24 top-10 h-56 w-56 rounded-full bg-emerald-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -right-32 bottom-0 h-72 w-72 rounded-full bg-lime-200/40 blur-3xl" />

        <div className="mx-auto flex max-w-6xl flex-col gap-8 relative">
          <div className="text-center space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600">
              Simple, transparent pricing
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              No setup fees. No monthly subscriptions. Just a small platform fee.
            </h2>
            <p className="text-sm text-gray-600 max-w-2xl mx-auto">
              You always see exactly how much goes to your cause and how much covers
              processing and platform costs.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* How our fees work */}
            <div className="group relative rounded-[26px] bg-gradient-to-br from-emerald-500/20 via-white to-lime-400/20 p-[1px] shadow-[0_22px_60px_rgba(16,185,129,0.25)] transition-transform duration-300 hover:-translate-y-1">
              <div className="relative h-full rounded-[24px] border border-white/60 bg-white/90 p-6 shadow-sm backdrop-blur">
                <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-emerald-100/70 blur-xl transition-all duration-500 group-hover:translate-y-1 group-hover:translate-x-1" />
              <h3 className="text-sm font-semibold text-gray-900 mb-2">
                How our fees work
              </h3>
              <p className="text-xs text-gray-600 mb-6">
                For every successful donation, a small fee helps us run the platform,
                provide support, and process payments securely. The rest goes straight
                to your cause.
              </p>

              <div className="mb-4">
                <div className="flex justify-between text-[11px] font-medium text-gray-600 mb-1">
                  <span>You keep</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      Real-time breakdown
                    </span>
                </div>
                <div className="relative h-3 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                      className="absolute left-0 top-0 h-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-lime-400 animate-[pulse_3s_ease-in-out_infinite]"
                    style={{ width: `${(1 - platformFeeRate) * 100}%` }}
                  />
                  <div
                      className="absolute right-0 top-0 h-full bg-gradient-to-r from-lime-400 to-emerald-300"
                    style={{ width: `${platformFeePercent}%` }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-[11px] text-gray-600">
                  <span className="font-semibold text-emerald-700">
                    {(100 - platformFeePercent).toFixed(1)}% to your fundraiser
                  </span>
                  <span className="font-semibold text-gray-700">
                    {platformFeePercent.toFixed(1)}% platform fee
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-gray-500">
                Exact payment processing rates can vary slightly by bank or card
                network. You’ll always see the final amount before you withdraw.
              </p>
              </div>
            </div>

            {/* Estimate your earnings */}
            <div className="group relative rounded-[26px] bg-gradient-to-br from-emerald-500/15 via-white to-lime-400/25 p-[1px] shadow-[0_18px_45px_rgba(34,197,94,0.18)] transition-transform duration-300 hover:-translate-y-1">
              <div className="relative h-full rounded-[24px] border border-white/60 bg-white/95 p-6 shadow-sm backdrop-blur">
                <div className="pointer-events-none absolute -left-10 bottom-0 h-28 w-28 rounded-full bg-lime-100/80 blur-xl transition-all duration-500 group-hover:translate-y-1 group-hover:-translate-x-1" />
              <h3 className="text-sm font-semibold text-gray-900 mb-1">
                Estimate your earnings
              </h3>
              <p className="text-xs text-gray-600 mb-5">
                Drag the slider to see how much you keep after fees. This is only a
                helper—your real totals update live in your dashboard.
              </p>

              <div className="mb-6">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-gray-500">
                    Your fundraising goal
                  </span>
                  <span className="text-xs text-gray-500">
                    Max Ksh 5,000,000
                  </span>
                </div>
                <div className="mt-2">
                  <input
                    type="range"
                    min={0}
                    max={5000000}
                    step={1000}
                    value={goalAmount}
                    onChange={(e) => setGoalAmount(Number(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-emerald-500 [&::-webkit-slider-thumb]:shadow-[0_0_0_4px_rgba(16,185,129,0.25)] [&::-webkit-slider-thumb]:transition-all hover:[&::-webkit-slider-thumb]:shadow-[0_0_0_6px_rgba(16,185,129,0.35)]"
                  />
                  <div className="mt-2 flex justify-between text-[11px] text-gray-500">
                    <span>Ksh 0</span>
                    <span>Ksh 5,000,000</span>
                  </div>
                </div>
              </div>

              <div className="mb-4 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-emerald-50 to-lime-400/10 px-4 py-3 text-sm font-semibold text-emerald-900 text-center shadow-inner">
                Ksh{" "}
                {Math.round(goalAmount * (1 - platformFeeRate)).toLocaleString()}
                <span className="ml-1 text-xs font-normal text-emerald-800">
                  estimated to your fundraiser after fees
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-[11px] text-gray-600">
                <div className="rounded-xl bg-gray-50 px-3 py-2">
                  <p className="text-xs font-medium text-gray-700 mb-1">
                    Total donations
                  </p>
                  <p className="font-semibold text-gray-900">
                    Ksh {goalAmount.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl bg-gray-50 px-3 py-2">
                  <p className="text-xs font-medium text-gray-700 mb-1">
                    Estimated fees
                  </p>
                  <p className="font-semibold text-gray-900">
                    Ksh{" "}
                      {Math.round(goalAmount * platformFeeRate).toLocaleString()}
                  </p>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/fundraise/create"
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-2.5 text-xs font-semibold text-white shadow-md shadow-emerald-500/30 transition-all hover:-translate-y-0.5 hover:bg-emerald-700"
                >
                  Get started with EventAST
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {showHighTierQuote && (
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-6 py-2.5 text-xs font-semibold text-emerald-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:bg-emerald-50"
                  >
                    Call to get a quote
                  </Link>
                )}
              </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & FAQ-ish strip */}
      <section className="border-t border-gray-100 bg-white/90 px-4 py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1 text-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
              <Typewriter text="Built for the humans behind every fundraiser" />
            </p>
            <p className="max-w-xl text-sm text-gray-600 leading-relaxed">
              <Typewriter
                text="EventAST is designed for organizers who are already juggling a lot. Clear flows, honest language, and a dashboard that doesn’t fight you back."
                speed={20}
              />
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-gray-600">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>
                <Typewriter text="Secure payments & fraud monitoring" speed={25} />
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Globe2 className="h-4 w-4 text-emerald-600" />
              <span>
                <Typewriter text="Cross‑border donations" speed={25} />
              </span>
            </div>
            <div className="flex items-center gap-2">
              <HeartHandshake className="h-4 w-4 text-emerald-600" />
              <span>
                <Typewriter text="Real support from real humans" speed={25} />
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
