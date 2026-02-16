"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const FUNDRAISER_CATEGORIES = [
  "Health & Medical",
  "Education",
  "Community",
  "Personal Causes",
  "Charity",
] as const;

type FundraiserCategory = (typeof FUNDRAISER_CATEGORIES)[number] | "";

export default function CreateFundraiserPage() {
  const router = useRouter();
  const { user, loading, isAuthenticated } = useAuth("/auth");

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<FundraiserCategory>("");
  const [goal, setGoal] = useState<string>("");
  const [coverImage, setCoverImage] = useState<string>("");
  const [coverPreview, _setCoverPreview] = useState<string | null>(null);
  const [_dragging, _setDragging] = useState(false);
  const [story, setStory] = useState("");
  const [saving, setSaving] = useState<"idle" | "saving" | "saved">("idle");
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Derived
  const canPublish = useMemo(
    () => title.trim() && goal && Number(goal) > 0,
    [title, goal]
  );

  // Auto-save indicator similar to event create page
  useEffect(() => {
    const timer = setTimeout(() => setSaving("saved"), 800);
    setSaving("saving");
    return () => clearTimeout(timer);
  }, [title, category, goal, story, coverImage]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canPublish || publishing) return;

    setError(null);

    const numericGoal = Number(goal);
    if (!numericGoal || numericGoal <= 0) {
      setError("Please set a goal amount greater than zero.");
      return;
    }

    try {
      setPublishing(true);

      const finalCoverUrl = coverImage;
      // If you later support base64 upload, you can mirror the event banner upload logic here.

      const res = await fetch("/api/fundraise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: title.trim(),
          story: story.trim(),
          category: category || null,
          goalAmount: numericGoal,
          currency: "KES",
          coverImageUrl: finalCoverUrl || null,
          status: "live",
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to create fundraiser.");
        return;
      }

      const slug = data?.fundraiser?.slug ?? data?.fundraiser?.id;
      if (slug) {
        router.push(`/fundraise/${slug}`);
      } else {
        router.push("/fundraise");
      }
    } catch (err) {
      console.error("[CreateFundraiserPage] submit error", err);
      setError("Something went wrong while saving your fundraiser.");
    } finally {
      setPublishing(false);
    }
  }

  // Loading state aligned with event create page
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-green-50">
        <div className="text-center">
          <div className="inline-block">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600" />
          </div>
          <p className="mt-4 text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  // Simple cover image preview (URL only for now)
  const coverToShow = coverPreview || coverImage || null;

  return (
    <div className="min-h-screen bg-[--background] text-[--foreground]">
      {/* Top Hero header to match event create */}
      <header className="w-full bg-gradient-to-b from-emerald-700 to-emerald-600 text-white">
        <div className="max-w-6xl mx-auto px-6 py-10 sm:py-14">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                Create a New Fundraiser
              </h1>
              <p className="mt-2 opacity-90 text-sm sm:text-base">
                Design a donation page with a strong story, clear goal, and a live preview.
              </p>
            </div>
            <Link
              href="/fundraise"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-emerald-700 font-semibold shadow hover:opacity-95"
            >
              <span>←</span>
              <span>Back</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Saving indicator */}
      <div className="sticky top-0 z-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-emerald-900/10 bg-white/90 backdrop-blur px-3 py-1 text-sm shadow-sm">
            {saving === "saving" ? (
              <>
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Saving draft…</span>
              </>
            ) : (
              <>
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                <span>Saved</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main content layout mirrors event create */}
      <div className="max-w-6xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Form */}
        <form className="lg:col-span-2 space-y-8" onSubmit={handleSubmit}>
          {/* Card: Cover image + hero */}
          <section className="rounded-2xl border border-emerald-900/10 bg-white/95 backdrop-blur shadow-sm">
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Fundraiser header</h2>
                  <p className="text-sm text-emerald-700/80 mt-1">
                    Add a strong title and image. This is what donors will see first.
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Live preview on the right
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium">
                      Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Help rebuild the community center"
                      className="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white/95"
                    />
                    {!title.trim() && (
                      <p className="mt-1 text-xs text-red-600">Title is required.</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as FundraiserCategory)}
                      className="mt-1 w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white/95"
                    >
                      <option value="">Select category</option>
                      {FUNDRAISER_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium">
                      Goal amount (KES) <span className="text-rose-500">*</span>
                    </label>
                    <div className="mt-1 relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-emerald-700/80">
                        KES
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={goal}
                        onChange={(e) => setGoal(e.target.value)}
                        placeholder="250000"
                        className="pl-10 w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white/95"
                      />
                    </div>
                    {(!goal || Number(goal) <= 0) && (
                      <p className="mt-1 text-xs text-red-600">Goal amount is required.</p>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="block text-sm font-medium">Cover image URL</label>
                  <input
                    value={coverImage}
                    onChange={(e) => setCoverImage(e.target.value)}
                    placeholder="https://…"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white/95"
                  />
                  <p className="text-xs text-emerald-700/80">
                    You can upload and manage images from your dashboard later. For now, paste a
                    secure image URL if you have one.
                  </p>
                  <div className="rounded-xl overflow-hidden border border-emerald-900/10 bg-emerald-50/40 h-32 relative">
                    {coverToShow ? (
                      <Image
                        src={coverToShow}
                        alt="Fundraiser cover"
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-emerald-700/60 text-sm">
                        Cover preview
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Card: Story */}
          <section className="rounded-2xl border border-emerald-900/10 bg-white/95 backdrop-blur shadow-sm">
            <div className="p-6 space-y-4">
              <h2 className="text-lg font-semibold">Your story</h2>
              <p className="text-sm text-emerald-700/80">
                Explain who this fundraiser is for, why it matters, and how the funds will be used.
                Honest, specific details build trust.
              </p>
              <textarea
                value={story}
                onChange={(e) => setStory(e.target.value)}
                rows={6}
                placeholder="Share context, milestones, and what success looks like…"
                className="w-full px-3 py-2.5 rounded-2xl border border-gray-200 bg-white/95 text-sm"
              />
            </div>
          </section>

          {/* Security note + actions */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-start gap-2 text-xs text-gray-600 max-w-sm">
              <ShieldCheck className="h-4 w-4 text-emerald-600 mt-0.5" />
              <span>
                We validate every request on the server and store donations in a secure, audited
                database. You can update or unpublish campaigns later.
              </span>
            </div>
            <button
              type="submit"
              disabled={!canPublish || publishing}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-semibold text-white shadow ${
                canPublish && !publishing
                  ? "bg-gradient-to-r from-emerald-600 to-green-700 hover:opacity-95"
                  : "bg-emerald-600/40 cursor-not-allowed"
              }`}
            >
              {publishing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Publishing…
                </>
              ) : (
                <>
                  Publish fundraiser
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
            {error && <span className="text-sm text-red-600">{error}</span>}
          </div>
        </form>

        {/* Right: Live preview */}
        <aside className="space-y-6 lg:sticky lg:top-24 h-fit">
          <section className="rounded-2xl overflow-hidden border border-emerald-900/10 bg-white/95 backdrop-blur shadow-sm">
            {/* Cover */}
            <div className="relative h-40 bg-emerald-50/40">
              {coverToShow ? (
                <Image
                  src={coverToShow}
                  alt="Fundraiser cover"
                  fill
                  className="object-cover"
                  unoptimized
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-emerald-700/60 text-sm">
                  No cover image
                </div>
              )}
            </div>

            <div className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-lg font-semibold leading-tight">
                    {title || "Untitled fundraiser"}
                  </div>
                  <div className="mt-1 text-xs text-gray-500">
                    by {user?.userName || "Organizer name"}
                  </div>
                </div>
                {category && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                    {category}
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-gray-600">
                  <span className="font-semibold text-gray-900">
                    KES 0
                  </span>
                  <span>
                    of KES {goal || "0"} goal
                  </span>
                </div>
                <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-lime-400 w-[6%]" />
                </div>
                <div className="flex items-center justify-between text-[11px] text-gray-500">
                  <span>0% funded</span>
                  <span>0 supporters</span>
                </div>
              </div>

              <p className="text-xs text-gray-600 line-clamp-4">
                {story || "Your story preview will appear here once you start typing."}
              </p>

              <button className="mt-2 w-full rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white">
                Donate now
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-emerald-900/10 bg-white/95 backdrop-blur shadow-sm">
            <div className="p-4">
              <h4 className="font-semibold mb-2">Summary</h4>
              <ul className="text-sm space-y-1 text-emerald-800/90">
                <li>
                  <span className="font-medium">Title:</span> {title || "—"}
                </li>
                <li>
                  <span className="font-medium">Category:</span> {category || "—"}
                </li>
                <li>
                  <span className="font-medium">Goal (KES):</span> {goal || "—"}
                </li>
                <li>
                  <span className="font-medium">Organizer:</span>{" "}
                  {user?.userName || user?.userEmail || "—"}
                </li>
              </ul>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

