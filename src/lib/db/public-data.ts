import { getFullMenu, type MenuCategoryWithItems } from "./menu-importer";
import { withAppDatabase } from "./runtime";
import type { rooms } from "./schema";
import { getActiveRooms } from "./seed-rooms";

export type PublicRoom = typeof rooms.$inferSelect;

export interface PublicHotelData {
  menu: MenuCategoryWithItems[];
  rooms: PublicRoom[];
  dataSource: "postgres" | "pglite-fallback";
}

/**
 * Loads active menu categories/items and rooms for public server-rendered routes.
 */
export async function getPublicHotelData(): Promise<PublicHotelData> {
  const { result, dataSource } = await withAppDatabase(async (db) => {
    const [menu, activeRooms] = await Promise.all([getFullMenu(db), getActiveRooms(db)]);
    return { menu, rooms: activeRooms };
  });

  return {
    menu: result.menu,
    rooms: result.rooms,
    dataSource,
  };
}
