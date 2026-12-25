"use client";

import { useState } from "react";
import {
  balanceLabel,
  difference,
  examples,
  previewArea,
  type Area,
} from "@/lib/constellation";
import { StarGlyph } from "@/components/illustrations";
import { MapArt } from "./MapArt";
import styles from "./HelpMap.module.css";

type Browse = (category: string, tab: "offers" | "wants") => void;
const views = ["Heat map", "Stars", "Compare"] as const;

function tone(area: Area) {
  const gap = difference(area);
  return gap > 0 ? styles.cool : gap < 0 ? styles.warm : styles.even;
}

function Counts({ area, max }: { area: Area; max: number }) {
  return (
    <span className={styles.counts}>
      {(["requests", "offers"] as const).map((kind) => (
        <span key={kind}>
          {kind === "offers" ? "Offers" : "Requests"}
          <span aria-hidden="true" className={styles.track}>
            <span style={{ width: `${(area[kind] / max) * 100}%` }} />
          </span>
          <b>{area[kind]}</b>
        </span>
      ))}
    </span>
  );
}

function MapBody({ areas, onBrowse }: { areas: Area[]; onBrowse?: Browse }) {
  const [view, setView] = useState<(typeof views)[number]>("Heat map");
  const [selection, select] = useState(areas[0].name);
  const [extra, preview] = useState<0 | 1 | 3>(0);
  const original = areas.find((area) => area.name === selection) ?? areas[0];
  const sample = onBrowse
    ? undefined
    : examples.find((area) => area.name === original.name);
  const current = previewArea(original, sample ? extra : 0);
  const max = Math.max(
    ...areas.flatMap((a) => [a.offers + (sample ? 3 : 0), a.requests]),
  );
  const compare = view === "Compare";
  const stars = view === "Stars";

  return (
    <>
      <div className={styles.toolbar}>
        <div className={styles.switcher} role="group" aria-label="Map view">
          {views.map((mode) => (
            <button
              key={mode}
              aria-pressed={view === mode}
              onClick={() => setView(mode)}
            >
              {mode}
            </button>
          ))}
        </div>
        <p className={styles.key}>
          {sample ? "Sample week" : "Active listings"}
          {extra > 0 ? " · Preview" : ""} · Choose an activity
        </p>
      </div>
      {!compare && (
        <ul className={styles.legend} aria-label="Map colors">
          <li className={styles.cool}>More requests</li>
          <li className={styles.even}>Even</li>
          <li className={styles.warm}>More offers</li>
        </ul>
      )}
      <div className={styles.layout}>
        <div
          className={
            compare ? styles.compare : stars ? styles.stars : styles.heat
          }
          role="group"
          aria-label="Offers and requests by activity"
        >
          {areas.map((item) => {
            const chosen = item.name === current.name;
            const area = chosen ? current : item;
            return (
              <button
                key={area.name}
                aria-pressed={chosen}
                className={tone(area)}
                onClick={() => {
                  if (!chosen) {
                    select(area.name);
                    preview(0);
                  }
                }}
              >
                {chosen && !compare && (
                  <span className={styles.check} aria-hidden="true">
                    ✓
                  </span>
                )}
                {!compare && (
                  <span className={styles.picture}>
                    <MapArt name={area.name} stars={stars} />
                  </span>
                )}
                <span className={styles.caption}>
                  <b>{area.name}</b>
                  <span>{balanceLabel(area)}</span>
                </span>
                {compare && <Counts area={area} max={max} />}
              </button>
            );
          })}
        </div>
        <div className={styles.details}>
          <div aria-live="polite" aria-atomic="true">
            <h3 className="text-3xl font-bold">{current.name}</h3>
            <Counts area={current} max={max} />
            {sample ? (
              <p>
                {extra === 0 ? (
                  sample.why
                ) : (
                  <>
                    {extra === 3
                      ? sample.outcome
                      : "Imagine you offered to help once."}{" "}
                    Offers would go from {original.offers} to {current.offers}.{" "}
                    {difference(current) === 0
                      ? "That’s one offer for every request."
                      : `There would be ${balanceLabel(current).toLowerCase()} than ${difference(current) > 0 ? "offers" : "requests"}.`}
                  </>
                )}
              </p>
            ) : (
              <p>
                {difference(current) > 0
                  ? "Could you help with one of these requests? See what neighbors are looking for."
                  : "Could you use a hand? See what neighbors have offered."}{" "}
                Counts include your posts. You’ll see other neighbors’ listings
                below.
              </p>
            )}
          </div>
          {sample && (
            <div className={styles.actions}>
              <strong>Try it here. Nothing gets posted.</strong>
              {([1, 3] as const).map((count) => (
                <button
                  key={count}
                  className={
                    count === 1 ? "button-primary" : "button-secondary"
                  }
                  aria-pressed={extra === count}
                  onClick={() => preview(extra === count ? 0 : count)}
                >
                  {extra === count
                    ? "Undo preview"
                    : count === 1
                      ? sample.offer
                      : sample.group}
                </button>
              ))}
            </div>
          )}
          {onBrowse && (
            <div className={styles.actions}>
              {current.requests > 0 && (
                <button
                  className="button-primary"
                  onClick={() => onBrowse(current.name, "wants")}
                >
                  See requests
                </button>
              )}
              {current.offers > 0 && (
                <button
                  className="button-secondary"
                  onClick={() => onBrowse(current.name, "offers")}
                >
                  See offers
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      <p className={styles.note}>
        {sample
          ? "In this example, each offer could cover one request. Neighbors still need to agree on the time and the task."
          : "The map counts active posts across the bank. It can’t tell who’s available or whether a request has been met. Small groups and custom categories stay off the map."}
      </p>
    </>
  );
}

export function SampleMap() {
  return <MapBody areas={examples} />;
}

export function CommunityMap({
  areas,
  onBrowse,
}: {
  areas?: Area[] | null;
  onBrowse: Browse;
}) {
  const [sample, setSample] = useState(false);
  return (
    <section
      className="panel scroll-mt-28 p-4 sm:p-6"
      id="help-map"
      aria-labelledby="map-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 font-bold text-cobalt">
            <StarGlyph /> Contribution Constellation
          </p>
          <h2 id="map-title" className="mt-1 text-3xl font-bold">
            Where could I be useful?
          </h2>
        </div>
        <button className="button-secondary" onClick={() => setSample(!sample)}>
          {sample ? "Back to our community" : "Try the sample map"}
        </button>
      </div>
      {sample ? (
        <>
          <p className="mt-4 font-bold text-cobalt">
            Sample community · These numbers are made up.
          </p>
          <SampleMap />
        </>
      ) : areas?.length ? (
        <MapBody areas={areas} onBrowse={onBrowse} />
      ) : (
        <p className="mt-4 max-w-3xl text-slate-700">
          {areas == null
            ? "We can’t show a complete count of active listings right now."
            : "We’ll show a category once enough neighbors have posted. We leave out groups of just one or two people."}{" "}
          You can still{" "}
          <a
            href="#find-a-neighbor"
            className="font-bold text-cobalt underline"
          >
            browse listings
          </a>{" "}
          or try the sample.
        </p>
      )}
    </section>
  );
}
