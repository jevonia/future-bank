import type { Metadata } from "next";
import Link from "next/link";
import { SampleMap } from "@/components/constellation/HelpMap";
import { LogoMark, StarGlyph } from "@/components/illustrations";

export const metadata: Metadata = {
  title: "Explore the sample help map | New Future Bank",
  description:
    "Try offering a ride or teaching a workshop. See how one neighbor can help meet a shared need.",
};

export default function ConstellationPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-14 text-ink sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 py-5">
        <Link
          href="/"
          className="flex items-center gap-3 font-display text-xl font-bold sm:text-2xl"
        >
          <LogoMark /> New Future Bank
        </Link>
        <Link className="font-bold text-cobalt hover:underline" href="/">
          Back to the bank <span aria-hidden="true">→</span>
        </Link>
      </header>
      <main className="pt-7 sm:pt-10">
        <p className="flex items-center gap-2 font-bold text-cobalt">
          <StarGlyph /> Contribution Constellation
        </p>
        <h1 className="mt-2 text-4xl font-bold sm:text-5xl">
          Where could I be useful?
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8">
          See where neighbors could use a hand and where there’s help to spare.
          This sample uses made-up listings. Try offering a ride or teaching a
          skill.
        </p>
        <SampleMap />
        <section className="mt-9 border-t border-slate-200 pt-7">
          <h2 className="text-3xl font-bold">
            Why show the whole neighborhood?
          </h2>
          <p className="mt-3 max-w-3xl text-lg leading-8">
            When several people need the same thing, neighbors can work on it
            together. A mending workshop could help with this week’s repairs and
            give more people the skills to help next time. The map leaves names
            and personal stories out.
          </p>
        </section>
      </main>
    </div>
  );
}
