import type { ReactNode } from "react";
import { Reveal } from "./reveal";
import { PreviewScan } from "./preview-scan";
import { PreviewDashboard } from "./preview-dashboard";
import { PreviewRecipes } from "./preview-recipes";
import { PreviewStats } from "./preview-stats";

interface FeatureBlockProps {
  eyebrow: string;
  title: string;
  body: string;
  bullets: string[];
  preview: ReactNode;
  imageSide: "left" | "right";
}

function FeatureBlock({
  eyebrow,
  title,
  body,
  bullets,
  preview,
  imageSide,
}: FeatureBlockProps) {
  const previewOrder = imageSide === "left" ? "lg:order-1" : "lg:order-2";
  const copyOrder = imageSide === "left" ? "lg:order-2" : "lg:order-1";

  return (
    <article className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <Reveal className={`max-w-xl ${copyOrder}`}>
        <p className="eyebrow text-sage-700">{eyebrow}</p>
        <h3 className="mt-3 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl lg:text-4xl">
          {title}
        </h3>
        <p className="mt-4 text-base leading-relaxed text-stone-600 sm:text-lg">{body}</p>
        <ul className="mt-6 space-y-3">
          {bullets.map((bullet) => (
            <li key={bullet} className="flex items-start gap-3 text-sm text-stone-700">
              <span
                className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-sage-500"
                aria-hidden
              />
              <span className="leading-relaxed">{bullet}</span>
            </li>
          ))}
        </ul>
      </Reveal>
      <Reveal delay={0.1} className={previewOrder}>
        {preview}
      </Reveal>
    </article>
  );
}

export function LandingFeatures() {
  return (
    <section id="features" className="relative bg-warm-white">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
        <Reveal>
          <div className="max-w-2xl">
            <p className="eyebrow text-sage-700">How it works</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl lg:text-5xl">
              Scan, check, cook, log.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-stone-600 sm:text-lg">
              Scan groceries as you unpack, check what&apos;s about to expire, cook with it,
              and log what you used or threw out.
            </p>
          </div>
        </Reveal>

        <div className="mt-16 space-y-24 lg:mt-20 lg:space-y-32">
          <FeatureBlock
            eyebrow="01 · Scan"
            title="Add groceries with your camera."
            body="Point your phone at a barcode. If the product is in the database, FreshTrack fills in its name and category and suggests a freshness date for you to review."
            bullets={[
              "Works across phones and browsers, with the camera or by typing the number.",
              "Looks up product details in Open Food Facts, with a name-only fallback.",
              "Manual entry stays available when a barcode is missing or unknown.",
              "Suggested dates are a starting point you can adjust before saving.",
            ]}
            preview={<PreviewScan />}
            imageSide="left"
          />

          <FeatureBlock
            eyebrow="02 · See"
            title="See what expires first."
            body="The dashboard lists the items closest to expiring, like the spinach you need to use today or the salmon you forgot about. Everything else is on the Pantry page."
            bullets={[
              "Per-item freshness pills: use today, two days left, three days left.",
              "Add items in seconds while unpacking groceries.",
              "Works on phone and desktop. Installs as a home-screen app, no app store.",
            ]}
            preview={<PreviewDashboard />}
            imageSide="right"
          />

          <FeatureBlock
            eyebrow="03 · Cook"
            title="Find a recipe for what's about to expire."
            body="FreshTrack suggests recipes that use items expiring within five days. In Recipe Dive you can search the whole catalog and filter by cuisine, category, or cook time. Results are still ranked by how many of your expiring ingredients each recipe uses."
            bullets={[
              "Use-it-up matching across produce, dairy, proteins, and pantry staples.",
              "Recipe Dive: search and filter the full catalog, sorted by best match.",
              "Photos, prep and cook times, and serving counts.",
            ]}
            preview={<PreviewRecipes />}
            imageSide="left"
          />

          <FeatureBlock
            eyebrow="04 · Save"
            title="See how much you've saved."
            body="Mark each item used or wasted. FreshTrack keeps a running estimate of the money you saved and the share of food you threw out."
            bullets={[
              "Money saved this month, plus the monthly trend.",
              "Monthly used-versus-wasted outcomes and estimated value.",
              "Use rate, waste rate, and month-over-month comparisons.",
            ]}
            preview={<PreviewStats />}
            imageSide="right"
          />
        </div>
      </div>
    </section>
  );
}
