export type SeasonalCategory = "all" | "feast" | "rice" | "bites";

export interface SeasonalMenuItem {
  number: string;
  slug: string;
  name: string;
  subtitle?: string;
  badge?: string;
  priceNaira: number;
  category: Exclude<SeasonalCategory, "all">;
  featured?: boolean;
}

export const SEASONAL_PROMO = {
  eyebrow: "Season's Greetings · Brown Sugar Views",
  greetingTitle: "Warm Wishes, Unhurried Evenings.",
  greetingBody:
    "Merry Christmas from all of us at Brown Sugar Hotel & Apartment, Owerri. Gather poolside at Brown Sugar Views for our limited holiday table—crafted for celebration, comfort, and sharing.",
  menuTitle: "Christmas Merry Booster",
  menuVenue: "Brown Sugar Views",
} as const;

export const SEASONAL_FILTERS: ReadonlyArray<{
  id: SeasonalCategory;
  label: string;
}> = [
  { id: "all", label: "All Specials" },
  { id: "feast", label: "Feast & Grills" },
  { id: "rice", label: "Rice Specials" },
  { id: "bites", label: "Starters & Bites" },
];

export const CHRISTMAS_MERRY_BOOSTER_MENU: readonly SeasonalMenuItem[] = [
  {
    number: "01",
    slug: "trio-of-chicken-wings",
    name: "Trio of Chicken Wings",
    subtitle: "3 Flavours in one",
    priceNaira: 10000,
    category: "bites",
  },
  {
    number: "02",
    slug: "goat-head-isi-ewu",
    name: "Goat Head (Isi-Ewu)",
    subtitle: "Traditional spiced Eastern delicacy",
    badge: "Festive Classic",
    priceNaira: 20000,
    category: "feast",
    featured: true,
  },
  {
    number: "03",
    slug: "filleted-chicken-strips-tender",
    name: "Filleted Chicken Strips Tender",
    subtitle: "Crisp golden tender strips",
    priceNaira: 10000,
    category: "bites",
  },
  {
    number: "04",
    slug: "brown-sugar-special-fried-rice",
    name: "Brown Sugar Special Fried Rice",
    subtitle: "Made with Chopped Beef",
    badge: "House Special",
    priceNaira: 13000,
    category: "rice",
  },
  {
    number: "05",
    slug: "mixed-platter-with-small-chops-whole-fish",
    name: "Mixed Platter with Small Chops (Whole Fish)",
    subtitle: "Meat Madly · Signature holiday sharing platter",
    badge: "Meat Madly",
    priceNaira: 90000,
    category: "feast",
    featured: true,
  },
  {
    number: "06",
    slug: "thai-chicken-fried-rice",
    name: "Thai Chicken Fried Rice",
    subtitle: "Aromatic wok-tossed festive rice",
    priceNaira: 15000,
    category: "rice",
  },
  {
    number: "07",
    slug: "grilled-chicken-breast",
    name: "Grilled Chicken Breast",
    subtitle: "Herb-marinated and flame-finished",
    priceNaira: 12000,
    category: "feast",
  },
  {
    number: "08",
    slug: "whole-grilled-chicken-with-smoked-rice",
    name: "Whole Grilled Chicken with Smoked Rice",
    subtitle: "Fire-roasted whole chicken paired with smoky holiday rice",
    badge: "Chef's Centerpiece",
    priceNaira: 40000,
    category: "feast",
    featured: true,
  },
  {
    number: "09",
    slug: "gizdodo-gizzard-and-plantain",
    name: "Gizdodo (Gizzard and Plantain)",
    subtitle: "Peppered gizzard tossed with sweet golden plantain",
    priceNaira: 12000,
    category: "bites",
  },
  {
    number: "10",
    slug: "classic-burger-and-beef-patty",
    name: "Classic Burger and Beef Patty",
    subtitle: "Freshly seared beef patty on a warm toasted bun",
    priceNaira: 12000,
    category: "bites",
  },
] as const;
