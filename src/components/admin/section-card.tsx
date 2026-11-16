import type { LucideIcon } from "lucide-react";

export function SectionCard({
  id,
  icon: Icon,
  title,
  description,
  children,
  className = "",
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-labelledby={id}
      className={`rounded-2xl border border-warm-100 bg-warm-white p-5 shadow-warm-sm sm:p-6 ${className}`}
    >
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-sage-600" aria-hidden="true" />
        <h2 id={id} className="text-lg font-semibold text-stone-900">
          {title}
        </h2>
      </div>
      <p className="mt-1 max-w-[65ch] text-sm leading-6 text-stone-500">{description}</p>
      {children}
    </section>
  );
}

export function EmptyNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-5 rounded-xl bg-warm-50 p-4 text-sm leading-6 text-stone-500">{children}</p>
  );
}
