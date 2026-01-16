import Link from "next/link";

type Props = {
  children?: React.ReactNode;
  className?: string;
};

export default function CreateNowButton({ children = "Create New Event", className = "" }: Props) {
  return (
    <Link
      href="/events/create"
      className={`inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-emerald-400 to-emerald-300 text-emerald-900 font-bold hover:shadow-lg hover:scale-105 transition-all duration-300 ${className}`}
    >
      <span className="text-xl">+</span>
      <span>{children}</span>
    </Link>
  );
}
