const { test, expect } = require("@playwright/test");
const { closeSettings, openCategory } = require("./drawer_helpers.cjs");

const PREVIEW_URL = "http://127.0.0.1:8172/";
// The Shelf layout brings each lower row to this height on screen.
const ALIGNED_ROW_TOP_PX = 200;

test("Shelf follows the focused app and gives way to lower rows", async ({ page }) => {
  const home = page.locator("[data-home]");
  const shelf = page.locator("[data-shelf]");
  const title = page.locator("[data-shelf-details] h1");
  const apps = page.locator("#grid > [data-id]");
  const wallpaperShift = () =>
    page.evaluate(() => new DOMMatrixReadOnly(getComputedStyle(document.getElementById("bg")).transform).m41);

  let firstTitle = "";
  await page.goto(PREVIEW_URL);

  await test.step("Save the Shelf layout and start on the first app", async () => {
    await page.locator("#gear").click();
    await openCategory(page, "appearance");
    await page.locator('[data-key="home-layout:shelf"]').click();
    await closeSettings(page);
    await page.reload();
    await expect(home).toHaveAttribute("data-layout", "shelf");
    await expect(apps.first()).toBeFocused();
    firstTitle = (await apps.first().getAttribute("aria-label")) || "";
    await expect(title).toHaveText(firstTitle);
    await expect(shelf).toHaveAttribute("data-collapsed", "false");
  });

  await test.step("Move along the first row: the shelf and wallpaper follow the focus", async () => {
    await expect.poll(wallpaperShift).toBeGreaterThan(0);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(apps.nth(4)).toBeFocused();
    // Apps with a programme in Continue Watching show it; the first app shows its own name.
    await expect(title).not.toHaveText(firstTitle);
    await expect(title).not.toBeEmpty();
    await expect.poll(wallpaperShift).toBeLessThan(0);
  });

  await test.step("Go down: the shelf recedes and the next row moves up", async () => {
    await page.keyboard.press("ArrowDown");
    await expect(shelf).toHaveAttribute("data-collapsed", "true");
    await expect
      .poll(() =>
        page.evaluate(() => {
          const focused = document.activeElement;
          const top = focused.offsetParent.getBoundingClientRect().top + focused.offsetTop;
          return Math.round(top);
        }),
      )
      .toBe(ALIGNED_ROW_TOP_PX);
    await page.keyboard.press("ArrowUp");
    await expect(shelf).toHaveAttribute("data-collapsed", "false");
  });
});
