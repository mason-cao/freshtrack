import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";

export function LandingFooter() {
  return (
    <footer className="border-t border-warm-100 bg-cream">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex flex-col gap-1.5">
          <Wordmark className="h-4 w-auto self-start text-stone-900" />
          <p className="text-xs text-stone-500">A kitchen ledger.</p>
        </div>

        <nav className="flex items-center gap-6 text-sm text-stone-600">
          <Link href="/foods" className="transition-colors hover:text-stone-900">
            Food guides
          </Link>
          <Link href="/privacy" className="transition-colors hover:text-stone-900">
            Privacy
          </Link>
          <Link href="/terms" className="transition-colors hover:text-stone-900">
            Terms
          </Link>
          <Link href="/login" className="transition-colors hover:text-stone-900">
            Sign in
          </Link>
        </nav>

        <p className="text-xs text-stone-400">
          © {new Date().getFullYear()} FreshTrack
        </p>
      </div>
    </footer>
  );
}
