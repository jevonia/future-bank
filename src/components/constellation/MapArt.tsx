import {
  CarArt,
  CircleArt,
  GardenArt,
  KidsArt,
  MugsArt,
  OfferCardArt,
  PhoneArt,
  palette as p,
} from "@/components/illustrations";

function Sewing({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 160 160" aria-hidden="true" className={className}>
      <circle cx="80" cy="80" r="73" fill={p.blush} />
      <path
        d="M49 98c65 0 32 47 74 28 30-14-12-43-16-10"
        stroke={p.tomato}
        strokeWidth="5"
        fill="none"
      />
      <g transform="rotate(-12 60 84)">
        <rect x="34" y="53" width="53" height="63" rx="8" fill={p.tomato} />
        <path
          d="M39 70l43-7M39 80l43-7M39 90l43-7M39 100l43-7"
          stroke={p.tomatoLight}
          strokeWidth="5"
        />
        <rect x="27" y="41" width="67" height="15" rx="6" fill={p.ink} />
        <rect x="27" y="111" width="67" height="15" rx="6" fill={p.ink} />
      </g>
      <path d="M88 120l28-84q5-13 12-9t0 16Z" fill={p.cobalt} />
      <path
        d="M122 34l-5 12"
        stroke={p.paper}
        strokeLinecap="round"
        strokeWidth="4"
      />
      <circle
        cx="110"
        cy="105"
        r="23"
        fill={p.sun}
        stroke={p.ink}
        strokeWidth="3"
      />
      <path
        d="M104 98l12 14m-12 0 12-14"
        stroke={p.ink}
        strokeLinecap="round"
        strokeWidth="5"
      />
    </svg>
  );
}

function Soup({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 160 160" aria-hidden="true" className={className}>
      <circle cx="80" cy="80" r="73" fill={p.mint} />
      <path
        d="M51 61c15-12-14-14 0-30M79 60c17-12-15-21 0-37M105 61c12-15-13-18 0-30"
        stroke={p.leafDeep}
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M25 79q55-24 110 0" fill={p.sun} />
      <path d="M25 79a55 49 0 0 0 110 0Z" fill={p.tomato} />
      <path d="M29 91h102" stroke={p.paper} strokeWidth="6" />
      <rect x="52" y="122" width="56" height="9" rx="4" fill={p.cobalt} />
    </svg>
  );
}

const pictures: Record<string, typeof Sewing> = {
  Rides: CarArt,
  Mending: Sewing,
  "Tech help": PhoneArt,
  Conversation: MugsArt,
  Meals: Soup,
  Gardening: GardenArt,
  Tech: PhoneArt,
  Repair: CarArt,
  Language: MugsArt,
  Care: KidsArt,
  Creative: Sewing,
  Lifestyle: GardenArt,
  Skills: OfferCardArt,
};

// Decorative star drawings, never individual member locations or links.
const outlines: Record<string, string[]> = {
  Rides: [
    "10,55 10,40 24,35 38,18 64,18 80,35 92,40 92,55 82,55",
    "24,35 51,35 80,35",
    "51,35 51,18",
    "10,55 18,55 24,47 32,47 38,55 32,64 24,64 18,55",
    "38,55 62,55 68,47 76,47 82,55 76,64 68,64 62,55",
  ],
  Gardening: [
    "50,68 50,44 32,24 10,24 19,42 34,48 50,44",
    "50,43 59,24 75,13 91,12 82,30 66,42 50,43",
  ],
  "Tech help": [
    "17,52 17,14 83,14 83,52 17,52 7,62 93,62 83,52",
    "40,26 30,33 40,40",
    "60,26 70,33 60,40",
  ],
  Meals: [
    "10,35 20,52 37,62 63,62 80,52 90,35 10,35",
    "30,26 26,17 30,9",
    "50,26 46,15 50,5",
    "70,26 66,17 70,9",
  ],
  Conversation: [
    "12,22 26,12 58,12 71,24 71,39 56,50 37,50 22,62 23,48 12,39 12,22",
    "71,27 87,36 89,50 78,57 80,69 64,59 48,59 40,50",
    "28,31 40,31 52,31",
  ],
  Mending: [
    "31,62 82,8 89,8 90,15 31,62",
    "83,13 76,20 83,13 59,7 36,13 17,33 8,52 17,64 29,62 37,48 55,51 70,65 90,55",
  ],
};

const categoryStars: Record<string, string> = {
  Tech: "Tech help",
  Language: "Conversation",
  Repair: "Mending",
  Lifestyle: "Gardening",
};

export function MapArt({
  name,
  stars = false,
}: {
  name: string;
  stars?: boolean;
}) {
  const Art = pictures[name] ?? CircleArt;
  if (!stars) return <Art className="h-full w-full" />;
  const lines = outlines[categoryStars[name] ?? name] ?? [
    "50,65 10,30 15,15 34,10 50,25 66,10 85,15 90,30 50,65",
  ];
  const points = new Set(lines.flatMap((line) => line.split(" ")));
  return (
    <svg aria-hidden="true" viewBox="0 0 100 76" className="h-full w-full">
      {lines.map((line) => (
        <polyline
          key={line}
          points={line}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
      ))}
      {[...points].map((point, index) => (
        <g key={point} transform={`translate(${point})`}>
          {index % 4 === 0 ? (
            <path d="M0-6 2-2 6 0 2 2 0 6-2 2-6 0-2-2Z" fill="currentColor" />
          ) : (
            <circle r="2.4" fill={p.paper} />
          )}
        </g>
      ))}
    </svg>
  );
}
