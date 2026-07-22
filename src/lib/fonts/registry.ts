const createFont = (variable: string) => ({
  variable,
});

export const fontRegistry = {
  geist: {
    label: "Geist",
    font: createFont("--font-geist"),
  },
  inter: {
    label: "Inter",
    font: createFont("--font-inter"),
  },
  notoSans: {
    label: "Noto Sans",
    font: createFont("--font-noto-sans"),
  },
  nunitoSans: {
    label: "Nunito Sans",
    font: createFont("--font-nunito-sans"),
  },
  figtree: {
    label: "Figtree",
    font: createFont("--font-figtree"),
  },
  roboto: {
    label: "Roboto",
    font: createFont("--font-roboto"),
  },
  raleway: {
    label: "Raleway",
    font: createFont("--font-raleway"),
  },
  dmSans: {
    label: "DM Sans",
    font: createFont("--font-dm-sans"),
  },
  publicSans: {
    label: "Public Sans",
    font: createFont("--font-public-sans"),
  },
  outfit: {
    label: "Outfit",
    font: createFont("--font-outfit"),
  },
  geistMono: {
    label: "Geist Mono",
    font: createFont("--font-geist-mono"),
  },
  geistPixelSquare: {
    label: "Geist Pixel Square",
    font: createFont("--font-geist-pixel-square"),
  },
  jetBrainsMono: {
    label: "JetBrains Mono",
    font: createFont("--font-jetbrains-mono"),
  },
  notoSerif: {
    label: "Noto Serif",
    font: createFont("--font-noto-serif"),
  },
  robotoSlab: {
    label: "Roboto Slab",
    font: createFont("--font-roboto-slab"),
  },
  merriweather: {
    label: "Merriweather",
    font: createFont("--font-merriweather"),
  },
  lora: {
    label: "Lora",
    font: createFont("--font-lora"),
  },
  playfairDisplay: {
    label: "Playfair Display",
    font: createFont("--font-playfair-display"),
  },
} as const;

export type FontKey = keyof typeof fontRegistry;

export const fontVars = "";

export const fontOptions = (Object.entries(fontRegistry) as Array<[FontKey, (typeof fontRegistry)[FontKey]]>).map(
  ([key, f]) => ({
    key,
    label: f.label,
    variable: f.font.variable,
  }),
);
