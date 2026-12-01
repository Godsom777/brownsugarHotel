import { describe, expect, it } from "vitest";
import { getPublicHotelData } from "@/lib/db/public-data";
import { buildHotelJsonLd } from "@/lib/seo/jsonld";

describe("Phase 3 public hotel data hydration & Schema.org JSON-LD", () => {
  it("loads seeded menu categories and rooms via public data helper", async () => {
    const data = await getPublicHotelData();

    expect(data.menu.length).toBeGreaterThanOrEqual(6);
    expect(data.rooms).toHaveLength(4);
    expect(data.rooms[0]?.slug).toBe("courtyard-classic");
  });

  it("builds valid Hotel + Restaurant Schema.org graph for Egbu, Owerri North", async () => {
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
    expect(hotel?.address.addressLocality).toBe("Owerri North");
    expect(hotel?.address.addressRegion).toBe("Imo State");
    expect(hotel?.currenciesAccepted).toBe("NGN");
    expect(hotel?.containsPlace).toHaveLength(4);

    expect(restaurant?.["@type"]).toBe("Restaurant");
    expect(restaurant?.hasMenu?.url).toBe("https://brownsugarhotel.com/menu");
  });
});
