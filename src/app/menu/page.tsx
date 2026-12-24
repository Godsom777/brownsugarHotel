import type { Metadata } from "next";
import { MenuSection, SeasonalSection } from "@/components/sections";
import { getPublicHotelData } from "@/lib/db/public-data";

export const metadata: Metadata = {
  title: "The Kitchen Menu",
  description:
    "Explore the all-day menu at Brown Sugar Hotels and Apartments in Owerri — traditional soups & swallow, rice dishes, house specials, proteins, fresh breads, drinks, wines, and spirits in ₦.",
  alternates: {
    canonical: "/menu",
  },
};

export default async function MenuPage() {
  const { menu } = await getPublicHotelData();

  return (
    <main id="main-content" tabIndex={-1}>
      <SeasonalSection allDayMenuHref="#kitchen" />
      <MenuSection categories={menu} />
    </main>
  );
}
