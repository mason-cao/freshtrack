import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="flex min-h-screen items-center justify-center bg-cream px-4 py-12"
    >
      <div className="w-full max-w-md rounded-2xl border border-warm-100 bg-warm-white p-7 text-center shadow-warm">
        <LogoMark className="mx-auto h-12 w-12" />
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-sage-700">
          404 · Not found
        </p>
        <h1 className="mt-2 text-2xl font-bold text-stone-900">
          This page is not in the pantry
        </h1>
        <p className="mt-3 text-sm leading-6 text-stone-600">
          The address may be outdated or the page may have moved.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-sage-500 px-4 text-sm font-semibold text-warm-white hover:bg-sage-600"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to FreshTrack
        </Link>
      </div>
    </main>
  );
}
