import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Public boutique hotel experience, security, WCAG 2.2 AA & CLS", () => {
  test("serves strict CSP and security headers on root route", async ({ page }) => {
    const response = await page.goto("/");
    expect(response).not.toBeNull();
    expect(response?.status()).toBe(200);

    const headers = response?.headers() ?? {};
    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["content-security-policy"]).toContain("font-src 'self'");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
  });

  test("renders DOM-first hero, filters menu courses, passes WCAG 2.2 AA & has zero CLS", async ({
    page,
  }) => {
    await page.goto("/");

    // Hero headline is immediately present in DOM
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Your Quiet Stay\s*in Owerri\./i,
      }),
    ).toBeVisible();

    // Filter menu by course tab
    await page.getByRole("tab", { name: "Soups and Swallow" }).click();
    await expect(page.getByText("Nsala Soup")).toBeVisible();
    await expect(page.getByText("Showing 9 dishes")).toBeVisible();

    // Clicking "Request Dates" on Deluxe (3rd room) selects it immediately in the enquiry form
    await page
      .getByRole("link", { name: /Request Dates/i })
      .nth(2)
      .click();
    await expect(page.locator("#enquiry-room")).toHaveValue("deluxe");

    // Run WCAG 2.2 AA axe audit
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);

    // Verify CLS = 0
    const cls = await page.evaluate(async () => {
      return await new Promise<number>((resolve) => {
        let cumulativeScore = 0;
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const shift = entry as PerformanceEntry & {
              hadRecentInput?: boolean;
              value?: number;
            };
            if (!shift.hadRecentInput && typeof shift.value === "number") {
              cumulativeScore += shift.value;
            }
          }
        });
        observer.observe({ type: "layout-shift", buffered: true });
        setTimeout(() => {
          observer.disconnect();
          resolve(cumulativeScore);
        }, 300);
      });
    });

    // Verify effectively zero layout shift (< 0.01, 10x stricter than CWV 0.1 gate)
    expect(cls).toBeLessThan(0.01);
  });

  test("renders dedicated /menu and /rooms SEO routes cleanly", async ({ page }) => {
    const menuRes = await page.goto("/menu");
    expect(menuRes?.status()).toBe(200);
    await page.getByRole("tab", { name: "Specials" }).click();
    await expect(page.getByText("Brown Sugar Platter (for 3–5)")).toBeVisible();

    const roomsRes = await page.goto("/rooms");
    expect(roomsRes?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "Prestige 3" })).toBeVisible();
  });

  test("submits a room stay enquiry, opens desktop WhatsApp QR modal, and displays confirmation reference", async ({
    page,
  }) => {
    await page.goto("/#contact");
    await page.getByLabel("Full Name").fill("Adaeze Nwosu");
    await page.getByLabel("Email Address").fill("adaeze@example.com");
    await page.getByLabel("Phone / WhatsApp").fill("+234 803 123 4567");

    // Respect anti-bot minimum dwell threshold (>= 1.8s)
    await page.waitForTimeout(2000);
    await page.getByRole("button", { name: /Continue to WhatsApp/i }).click();

    // Desktop browsers open the onsite QR code modal over the confirmation card
    const modal = page.getByRole("dialog", { name: /Scan to Send on WhatsApp/i });
    await expect(modal).toBeVisible();
    await expect(modal.getByRole("img", { name: /WhatsApp QR code/i })).toBeVisible();

    const waWebLink = modal.getByRole("link", { name: /Open WhatsApp Web/i });
    await expect(waWebLink).toHaveAttribute("href", /^https:\/\/wa\.me\/2348088853119\?text=/);

    // Dismiss modal to reveal the confirmation summary underneath
    await modal.getByRole("button", { name: /Close WhatsApp QR modal/i }).click();
    await expect(modal).not.toBeVisible();

    await expect(page.getByText(/Enquiry Recorded/i)).toBeVisible();
    await expect(page.getByText(/BSH-\d{8}-\d{4}/)).toBeVisible();
    await expect(page.getByRole("button", { name: /Show WhatsApp QR Code/i })).toBeVisible();
  });

  test("health endpoint reports healthy and /admin requires staff authentication", async ({
    page,
    request,
  }) => {
    const health = await request.get("/api/health");
    expect(health.status()).toBe(200);
    const healthJson = (await health.json()) as { ok: boolean; status: string };
    expect(healthJson.ok).toBe(true);
    expect(healthJson.status).toBe("healthy");

    const unauthApi = await request.get("/api/admin/enquiries");
    expect(unauthApi.status()).toBe(401);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);

    await page.getByLabel("Staff Email").fill("owner@brownsugarhotel.com");
    await page.getByLabel("Password").fill("BrownSugarDev#2026");
    await page.getByRole("button", { name: /Sign In/i }).click();

    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: "Brown Sugar Admin" })).toBeVisible();
  });
});
