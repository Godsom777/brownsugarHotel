import { describe, expect, it } from "vitest";
import { getPublicHotelData } from "@/lib/db/public-data";
import { buildHotelJsonLd } from "@/lib/seo/jsonld";

describe("Phase 3 public hotel data hydration & Schema.org JSON-LD", () => {
  it("loads seeded menu categories and rooms via public data helper", async () => {
    const data = await getPublicHotelData();

    expect(data.menu).toHaveLength(9);
    expect(data.rooms).toHaveLength(8);
    expect(data.rooms[0]?.slug).toBe("exclusive");
  });

  it("builds valid Hotel + Restaurant Schema.org graph for Owerri", async () => {
    const { menu, rooms } = await getPublicHotelData();
    const graph = buildHotelJsonLd({
      siteUrl: "https://brownsugarhotel.com/",
      rooms,
      menu,
    });

    expect(graph["@context"]).toBe("https://schema.org");
    expect(graph["@graph"]).toHaveLength(2);

    const hotel = graph["@graph"][0];
    const restaurant = graph["@graph"][1];

    expect(hotel?.["@type"]).toBe("Hotel");
    expect(hotel?.address.streetAddress).toBe(
      "Plot 4 Sam Okoli Drive, Along Egbu-Naze, Ogbo-osisi Road",
    );
    expect(hotel?.address.addressLocality).toBe("Owerri");
    expect(hotel?.address.addressRegion).toBe("Imo State");
    expect(hotel?.telephone).toBe("+2348133238280");
    expect(hotel?.currenciesAccepted).toBe("NGN");
    expect(hotel?.geo).toEqual({
      "@type": "GeoCoordinates",
      latitude: 5.467677,
      longitude: 6.9736294,
    });
    expect(hotel?.hasMap).toBe("https://maps.app.goo.gl/C7kB1DHLYeYrxUxu7");
    expect(hotel?.containsPlace).toHaveLength(8);

    expect(restaurant?.["@type"]).toBe("Restaurant");
    expect(restaurant?.hasMenu?.url).toBe("https://brownsugarhotel.com/menu");
  });
});
