import type { Metadata } from "next";
import { ContactSection, RoomsSection } from "@/components/sections";
import { getPublicHotelData } from "@/lib/db/public-data";

export const metadata: Metadata = {
  title: "Rooms & Suites",
  description:
    "View boutique rooms and suites at Brown Sugar Hotels and Apartments, Egbu, Owerri North, Imo State, with nightly rates in Nigerian Naira (₦).",
  alternates: {
    canonical: "/rooms",
  },
};

export default async function RoomsPage() {
  const { rooms } = await getPublicHotelData();

  return (
    <main id="main-content" tabIndex={-1}>
      <RoomsSection rooms={rooms} />
      <ContactSection rooms={rooms} />
    </main>
  );
}
