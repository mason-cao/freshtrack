import type { ReactNode } from "react";
import { Leaf } from "lucide-react";
import { Reveal } from "@/components/landing/reveal";
import { SignInLink } from "@/components/shared/sign-in-link";

interface GuideCtaProps {
  eyebrow: string;
  title: string;
  children: ReactNode;
}

/** Closing sign-in section shared by the food guide index and each guide. */
export function GuideCta({ eyebrow, title, children }: GuideCtaProps) {
  return (
    <section className="relative isolate overflow-hidden bg-sage-500 text-warm-white">
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(80% 60% at 20% 0%, rgba(255, 247, 222, 0.20) 0%, rgba(255, 247, 222, 0) 60%)",
        }}
        aria-hidden
      />

      <div className="relative mx-auto max-w-4xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
        <Reveal>
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-warm-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-warm-white ring-1 ring-warm-white/20">
              <Leaf className="h-3.5 w-3.5" />
              {eyebrow}
            </p>
            <h2 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-warm-white sm:text-4xl">
              {title}
            </h2>
            <p className="mt-5 text-base leading-relaxed text-warm-white sm:text-lg">{children}</p>
            <SignInLink className="mt-8" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
