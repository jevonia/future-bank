/** Branding drafts only. This model grants no membership or moderation rights. */
export const CIRCLE_COLORS = {
  cobalt: { name: "Union blue", ink: "#2340d9", soft: "#edf1ff", accent: "#ffc93c" },
  leaf: { name: "Garden green", ink: "#0b7350", soft: "#e9f5ee", accent: "#ffc93c" },
  clay: { name: "Brick red", ink: "#a93824", soft: "#fff0e9", accent: "#ffd174" },
  plum: { name: "Gathering purple", ink: "#70408b", soft: "#f4edfa", accent: "#ffd174" },
} as const;

export const CIRCLE_MARKS = ["doorstep", "bloom", "sunrise"] as const;
export const CIRCLE_KINDS = ["Neighborhood", "Faith community", "Community center"] as const;
export const BRAND_STORAGE_KEY = "new-future-bank:circle-brand:v1";
export const MAX_BRAND_PAYLOAD = 48000;

export type CircleBrand = {
  version: 1;
  name: string;
  kind: (typeof CIRCLE_KINDS)[number];
  area: string;
  welcome: string;
  host: string;
  gathering: string;
  place: string;
  color: keyof typeof CIRCLE_COLORS;
  mark: (typeof CIRCLE_MARKS)[number];
  logo: string | null;
};

export const CIRCLE_PRESETS: { id: string; label: string; brand: CircleBrand }[] = [
  {
    id: "neighbors", label: "A neighborhood",
    brand: {
      version: 1, name: "Newark Neighbors", kind: "Neighborhood", area: "Rooted in Newark. Here for each other.",
      welcome: "A little help. A familiar face. A neighborhood where we look out for each other. Share what you know, ask for what you need, and start close to home.",
      host: "Your Newark neighbors", gathering: "A Saturday to get to know each other", place: "A neighborhood gathering place in Newark",
      color: "cobalt", mark: "doorstep", logo: null,
    },
  },
  {
    id: "faith", label: "A faith community",
    brand: {
      version: 1, name: "Grace Neighbor Circle", kind: "Faith community", area: "Open doors. Helping hands.",
      welcome: "The care we share can reach beyond Sunday. Bring a skill, bring a question, and meet neighbors who have something to give. Everyone is welcome at the table.",
      host: "Your community hosts", gathering: "An afternoon of introductions and shared food", place: "The community hall",
      color: "plum", mark: "sunrise", logo: null,
    },
  },
  {
    id: "center", label: "A community center",
    brand: {
      version: 1, name: "Common Ground Circle", kind: "Community center", area: "Many talents. One gathering place.",
      welcome: "Good things happen when neighbors meet. From a little phone help to a new garden bed, there is something each of us can share. Let’s find out what we can do together.",
      host: "Your center’s welcome team", gathering: "A monthly skills and neighbor-help afternoon", place: "Your local community center",
      color: "leaf", mark: "bloom", logo: null,
    },
  },
];

export const BRAND_TEXT_LIMITS = { name: 60, area: 80, welcome: 320, host: 80, gathering: 100, place: 120 } as const;

export const MAX_LOGO_LENGTH = 24000;

/** Pasted text can carry invisible control characters that saved drafts reject. */
export function cleanBrandText(text: string): string {
  return text.replace(/\r\n?/g, "\n").replace(/[\u000b\u000c]/g, " ").replace(/[\u0000-\u0008\u000e-\u001f\u007f]/g, "");
}

/**
 * Safari cannot export WebP and silently returns a PNG, so try each supported
 * format and keep the first one that was really produced and is small enough.
 */
export function chooseLogoEncoding(encode: (type: string) => string): string | null {
  for (const type of ["image/webp", "image/png", "image/jpeg"]) {
    const logo = encode(type);
    if (logo.startsWith(`data:${type};base64,`) && logo.length <= MAX_LOGO_LENGTH) return logo;
  }
  return null;
}

/** Strict at every import boundary, including local storage and shared fragments. */
export function parseCircleBrand(value: unknown): CircleBrand | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  if (data.version !== 1 || !CIRCLE_KINDS.includes(data.kind as CircleBrand["kind"]) ||
    typeof data.color !== "string" || !Object.hasOwn(CIRCLE_COLORS, data.color) ||
    !CIRCLE_MARKS.includes(data.mark as CircleBrand["mark"])) return null;
  const text: Record<string, string> = {};
  for (const [key, limit] of Object.entries(BRAND_TEXT_LIMITS)) {
    const entry = data[key];
    if (typeof entry !== "string" || entry.length > limit || /[\u0000-\u0008\u000b-\u001f\u007f]/.test(entry)) return null;
    text[key] = entry;
  }
  // Only re-encoded raster logos, never SVG, remote URLs, or arbitrary data URLs.
  const logo = data.logo ?? null;
  if (logo !== null && (typeof logo !== "string" || logo.length > MAX_LOGO_LENGTH ||
    !/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(logo))) return null;
  return {
    version: 1, name: text.name, area: text.area, welcome: text.welcome, host: text.host,
    gathering: text.gathering, place: text.place, kind: data.kind as CircleBrand["kind"],
    color: data.color as CircleBrand["color"], mark: data.mark as CircleBrand["mark"], logo,
  };
}

export function sameBrand(left: CircleBrand, right: CircleBrand): boolean {
  return JSON.stringify(parseCircleBrand(left)) === JSON.stringify(parseCircleBrand(right));
}

/** An untouched example holds no work that could be lost. */
export function isExampleBrand(brand: CircleBrand): boolean {
  return CIRCLE_PRESETS.some(preset => sameBrand(preset.brand, brand));
}

/** Fragments keep draft text and logos out of request URLs and server logs. */
export function encodeCircleBrand(brand: CircleBrand): string {
  const checked = parseCircleBrand(brand);
  if (!checked) throw new Error("This circle draft could not be shared. Check its fields and logo.");
  const bytes = new TextEncoder().encode(JSON.stringify(checked));
  return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(""))
    .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function decodeCircleBrand(payload: string): CircleBrand | null {
  if (!payload || payload.length > MAX_BRAND_PAYLOAD || !/^[A-Za-z0-9_-]+$/.test(payload)) return null;
  try {
    const bytes = Uint8Array.from(atob(payload.replaceAll("-", "+").replaceAll("_", "/")), char => char.charCodeAt(0));
    return parseCircleBrand(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)));
  } catch { return null; }
}

const FALLBACK_SLUG = "your-circle";

export function circleSlug(name: string): string {
  return name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60).replace(/-$/, "") || FALLBACK_SLUG;
}

/**
 * Names in Chinese, Cyrillic, Arabic, and other scripts leave little or nothing
 * for a web address. Return what is usable, or null when it needs an added code.
 */
export function circleNameSlug(name: string): string | null {
  const slug = circleSlug(name);
  return slug === FALLBACK_SLUG || slug.length < 3 ? null : slug;
}

export function circleDraftPath(brand: CircleBrand): string {
  return `/c/${circleSlug(brand.name)}#brand=${encodeCircleBrand(brand)}`;
}

export function escapeBrandText(text: string): string {
  return text.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}

export function circleMarkPaths(mark: CircleBrand["mark"]): string {
  if (mark === "bloom") return '<path d="M32 49V29M32 39C17 40 14 29 14 25c12-1 18 5 18 14Zm0-9c0-13 7-18 17-17 0 11-5 17-17 17Z" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 50h23" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>';
  if (mark === "sunrise") return '<path d="M12 43h40M19 42a13 13 0 0 1 26 0M32 12v7M12 25l5 4M52 25l-5 4M21 52h22" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>';
  return '<path d="m12 29 20-16 20 16M18 26v25h28V26M27 51V34h10v17" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="33" cy="42" r="1.5" fill="currentColor"/>';
}

export function circleLogoSvg(brand: CircleBrand): string {
  const color = CIRCLE_COLORS[brand.color];
  const name = escapeBrandText(brand.name.trim() || "Your circle");
  const mark = brand.logo
    ? `<image href="${brand.logo}" x="0" y="0" width="64" height="64" preserveAspectRatio="xMidYMid meet"/>`
    : `<rect width="64" height="64" rx="19" fill="${color.ink}"/><g color="white">${circleMarkPaths(brand.mark)}</g>`;
  const estimatedWidth = Array.from(brand.name).reduce((width, char) => width + (/[^\u0000-\u024f]/.test(char) ? 34 : 22), 0);
  const fit = estimatedWidth > 940 ? ' textLength="940" lengthAdjust="spacingAndGlyphs"' : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="160" viewBox="0 0 1120 160" role="img" aria-label="${name}, part of New Future Bank"><title>${name}</title><g transform="translate(20 34) scale(1.4)">${mark}</g><text x="132" y="76" font-family="Georgia, serif" font-size="34" font-weight="bold" fill="${color.ink}"${fit}>${name}</text><text x="134" y="111" font-family="Verdana, sans-serif" font-size="20" fill="#4b5563">Part of New Future Bank</text></svg>`;
}
