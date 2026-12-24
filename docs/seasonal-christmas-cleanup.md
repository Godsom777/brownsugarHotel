# Seasonal Christmas UI — Cleanup & Restore Prompt

Use the prompt below after the holiday season to remove all Christmas / Season's Special UI elements and restore the standard Brown Sugar Hotel interface while **preserving** the `Uha Soup` → `Oha Soup` spelling fix and database migration.

## Copy-Paste Agent Prompt

```text
Remove all Christmas / Season's Special UI elements from this repository and restore the standard Brown Sugar Hotel interface. Keep the "Uha Soup" -> "Oha Soup" spelling normalization and SQL migration intact.

1. Delete seasonal-only files:
   - src/lib/seasonal/christmas-menu.ts
   - src/components/seasonal/FestiveOrnament.tsx
   - src/components/seasonal/FestiveSnowCanvas.tsx
   - src/components/seasonal/index.ts
   - src/components/sections/SeasonalSection.tsx
   - docs/seasonal-christmas-cleanup.md (and remove its link from README.md)

2. Restore layout, pages, and section components to their non-seasonal state:
   - src/app/layout.tsx: Remove `FestiveSnowCanvas` import and JSX mount.
   - src/app/page.tsx: Remove `SeasonalSection` import and JSX mount.
   - src/app/menu/page.tsx: Remove `SeasonalSection` import and JSX mount (render only `<MenuSection categories={menu} />`).
   - src/components/sections/index.ts: Remove `SeasonalSection` export.
   - src/components/layout/SiteHeader.tsx: Remove `FestiveStar` import, remove the `"Season's Special"` link from `NAV_LINKS` (leave Rooms, Kitchen, Gallery, Contact), remove the top festive gradient hairline, and restore container max-width to `max-w-[56rem]`.
   - src/components/layout/SiteFooter.tsx: Remove `FestiveHollyAccent` / `FestiveStar` imports, remove the festive top gradient hairline, remove the Season's Greetings pill under the logo, and remove the `"Season's Special"` link from the Explore list.
   - src/components/sections/HeroSection.tsx: Remove `FestiveStar`, `SectionLink`, and `Icon` imports (if unused), remove the "Season's Greetings · Christmas at Brown Sugar" pill above the H1, and remove the "Explore Christmas Merry Booster" CTA button below the subcopy.
   - src/components/sections/RoomsSection.tsx: Remove `FestiveStar` import, change the overline back to `Rooms`, and restore standard rooms intro copy ("Eight room tiers for work trips, weekends, and long stays. 24-hour power and fast Wi-Fi come standard, with complimentary breakfast on all room tiers.").
   - src/components/sections/MenuSection.tsx: Remove `FestiveStar` and `SectionLink` imports, remove the star beside `The Kitchen` overline, and remove the "Christmas Merry Booster · 10 Seasonal Specials" callout link.
   - src/components/sections/GallerySection.tsx: Remove `FestiveHollyAccent` import and change the overline back to `Gallery`.
   - src/components/sections/ContactSection.tsx: Remove `FestiveHollyAccent` / `FestiveStar` imports, change the overline back to `Visit or Call`, restore standard subcopy ("Minutes from central Owerri and an easy drive from Sam Mbakwe Airport. Call or send a note for rooms, airport pickups, or a table."), and remove the Season's Greetings notice box.

3. Remove festive CSS tokens & test assertions:
   - src/styles/tokens.css: Remove the `--color-festive-*` CSS custom properties block.
   - src/styles/globals.css: Remove the `--color-festive-*` mappings from `@theme inline`.
   - tests/unit/design-system.test.ts: Remove the `CHRISTMAS_MERRY_BOOSTER_MENU` import/assertions and `--color-festive-*` contrast assertions, while KEEPING the `normalizeMenuItemName` ("Uha Soup" -> "Oha Soup") assertions.

4. DO NOT touch or revert any Oha Soup spelling files:
   - Keep src/lib/db/menu-name-normalizer.ts
   - Keep drizzle/0005_rename_uha_to_oha_soup.sql
   - Keep normalizer calls in src/lib/db/csv-parser.ts, src/lib/db/menu-importer.ts, src/lib/integrations/sharptable.ts, src/app/api/admin/menu/route.ts, and src/app/api/admin/menu/[id]/route.ts
   - Keep Oha Soup tests in tests/unit/menu-importer.test.ts and tests/unit/sharptable-sync.test.ts

5. Run full verification after cleanup:
   - npm run format
   - npm run validate
   - npm run build
   - npm run check:budgets
```
