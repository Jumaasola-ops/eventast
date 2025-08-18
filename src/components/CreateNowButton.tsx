import Link from "next/link";

type Props = {
  children?: React.ReactNode;
  className?: string;
};

export default function CreateNowButton({ children = "Create New Event", className = "" }: Props) {
  return (
    <Link
      href="/events/create"
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:opacity-95 ${className}`}
    >
      <span className="text-xl font-bold">+</span>
      <span>{children}</span>
    </Link>
  );
}
