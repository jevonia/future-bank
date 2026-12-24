import type { CSSProperties } from "react";
import { CIRCLE_COLORS, type CircleBrand } from "@/lib/circle-brand";

export function circleStyle(brand: CircleBrand): CSSProperties {
  const color = CIRCLE_COLORS[brand.color];
  return { "--circle-ink": color.ink, "--circle-soft": color.soft, "--circle-accent": color.accent } as CSSProperties;
}

export function CircleMark({ brand, className = "" }: { brand: CircleBrand; className?: string }) {
  if (brand.logo) {
    // Local raster uploads are normalized and validated before this component receives them.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={brand.logo} alt="" width="64" height="64" className={`circle-mark circle-uploaded-mark ${className}`} />;
  }
  return <svg viewBox="0 0 64 64" aria-hidden="true" className={`circle-mark ${className}`}>
    <rect width="64" height="64" rx="19" fill="var(--circle-ink)" />
    <g fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      {brand.mark === "doorstep" && <><path d="m12 29 20-16 20 16M18 26v25h28V26M27 51V34h10v17" /><circle cx="33" cy="42" r="1.5" fill="white" stroke="none" /></>}
      {brand.mark === "bloom" && <><path d="M32 49V29M32 39C17 40 14 29 14 25c12-1 18 5 18 14Zm0-9c0-13 7-18 17-17 0 11-5 17-17 17ZM21 50h23" /></>}
      {brand.mark === "sunrise" && <path d="M12 43h40M19 42a13 13 0 0 1 26 0M32 12v7M12 25l5 4M52 25l-5 4M21 52h22" />}
    </g>
  </svg>;
}

/** Code-native artwork follows the established flat neighborhood illustrations. */
export function CircleScene({ className = "" }: { className?: string }) {
  return <svg viewBox="0 0 480 320" className={className} aria-hidden="true">
    <circle cx="380" cy="72" r="38" fill="var(--circle-accent)" />
    <path d="M10 278c80-25 136-5 219-15s155-8 241 11v40H10Z" fill="var(--circle-ink)" opacity=".1" />
    <path d="M38 110h119v161H38Z" fill="var(--circle-ink)" opacity=".16" />
    <path d="m27 111 71-48 70 48Z" fill="var(--circle-ink)" />
    <path d="M79 210h37v61H79Z" fill="var(--circle-ink)" />
    <path d="M58 135h24v32H58Zm55 0h24v32h-24Z" fill="white" />
    <path d="M323 135h113v136H323Z" fill="var(--circle-accent)" />
    <path d="M313 125h132v17H313Z" fill="var(--circle-ink)" />
    <path d="M343 163h27v28h-27Zm45 0h27v28h-27Zm-26 62h33v46h-33Z" fill="white" />
    <path d="M169 205h142v14H169Zm13 14v56m116-56v56" fill="none" stroke="var(--circle-ink)" strokeWidth="8" strokeLinecap="round" />
    <path d="M218 188h42v17h-42Z" fill="#ffc93c" />
    <path d="M229 188c-11-15-7-24 5-29 4 14 6 20 3 29m4 0c-1-18 9-26 22-24-1 14-8 21-22 24" fill="#0b7350" />
    <g transform="translate(159 134)"><path d="M-21 60V23c0-23 43-23 43 0v37" fill="var(--circle-ink)" /><circle cy="-1" r="18" fill="#c98e64" /><path d="M-18-5c0-28 37-24 36 0-13-4-22-13-23-13-1 9-7 13-13 13Z" fill="#121633" /><path d="m19 32 28 20" stroke="#c98e64" strokeWidth="11" strokeLinecap="round" /><path d="M-10 65v65m24-65v65" stroke="#121633" strokeWidth="13" strokeLinecap="round" /></g>
    <g transform="translate(304 134)"><circle cy="-1" r="18" fill="#8d5a3b" /><path d="M-18-6c-2-24 36-24 36 0" fill="#121633" /><path d="M-21 62V26c0-25 42-25 42 0v36" fill="#ef4f2b" /><path d="m-18 31-27 20" stroke="#8d5a3b" strokeWidth="11" strokeLinecap="round" /><path d="M-10 65v65m24-65v65" stroke="#121633" strokeWidth="13" strokeLinecap="round" /></g>
    <path d="M437 264v-46m0 18c-22 2-25-16-25-20 19 0 25 9 25 20m0-4c0-20 12-26 27-23 0 14-9 23-27 23" fill="#0b7350" stroke="#0b7350" strokeWidth="3" />
    <path d="M423 260h29l-4 22h-21Z" fill="var(--circle-ink)" />
  </svg>;
}
