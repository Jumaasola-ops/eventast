"use client";
import { useState } from "react";

type Props = {
  variant?: "default" | "hero";
};

export default function SearchBar({ variant = "default" }: Props) {
  const [location, setLocation] = useState("");
  const [date, setDate] = useState("");
  const [type, setType] = useState("");

  const isHero = variant === "hero";

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      className={`w-full max-w-5xl ${isHero ? "bg-transparent" : "bg-white/95 dark:bg-neutral-900/70"} backdrop-blur-xl rounded-2xl shadow-lg p-4 sm:p-5 flex flex-col sm:flex-row gap-3 items-center`}
      aria-label="Event search form"
    >
      <label className="sr-only">Location</label>
      <input
        value={location}
        onChange={(e) => setLocation(e.target.value)}
        placeholder="Location"
        className={`flex-1 px-4 py-3 rounded-lg placeholder:opacity-70 ${isHero ? "bg-transparent border border-white/40 text-white placeholder:text-white/70" : "border border-gray-200 dark:border-neutral-700"}`}
        aria-label="Location"
      />

      <label className="sr-only">Date</label>
      <input
        value={date}
        onChange={(e) => setDate(e.target.value)}
        placeholder="Date"
        type="date"
        className={`w-44 px-4 py-3 rounded-lg ${isHero ? "bg-transparent border border-white/40 text-white" : "border border-gray-200 dark:border-neutral-700"}`}
        aria-label="Date"
      />

      <label className="sr-only">Event type</label>
      <select
        value={type}
        onChange={(e) => setType(e.target.value)}
        className={`w-44 px-4 py-3 rounded-lg ${isHero ? "bg-transparent border border-white/40 text-white" : "border border-gray-200 dark:border-neutral-700"}`}
        aria-label="Event type"
      >
        <option value="">All types</option>
        <option value="concert">Concerts</option>
        <option value="conference">Conferences</option>
        <option value="meetup">Meetups</option>
        <option value="sports">Sports</option>
        <option value="religious">Religious</option>
        <option value="online">Online</option>
      </select>

      <button
        type="submit"
        className={`whitespace-nowrap px-5 py-3 rounded-lg font-semibold shadow-md ${isHero ? "bg-white text-emerald-700" : "bg-gradient-to-r from-emerald-600 to-green-700 text-white"}`}
      >
        Search
      </button>
    </form>
  );
}
