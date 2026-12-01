import type { Metadata } from "next";
import { MenuSection } from "@/components/sections";
import { getPublicHotelData } from "@/lib/db/public-data";

export const metadata: Metadata = {
  title: "The Kitchen Menu",
  description:
    "Explore the all-day menu at Brown Sugar Hotel in Egbu, Owerri North — morning pap & brioche, Ofe Owerri classics, suya grills, desserts, and cocktails in ₦.",
  alternates: {
    canonical: "/menu",
  },
};

export default async function MenuPage() {
  const { menu } = await getPublicHotelData();

  return (
    <main id="main-content" tabIndex={-1}>
      <MenuSection categories={menu} />
    </main>
  );
}
