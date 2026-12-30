import { expect, test, type Locator } from "@playwright/test";
import { LOCALES, LOCALE_NAMES, localeDirection, localePath } from "../../src/lib/content/locale";
import { marketingCopy } from "../../src/lib/content/marketing";
import { COUNTRY_CODES } from "../../src/lib/domain/countries";

const pickerCases = {
  en: { width: 1440, query: "Egypt", name: "Egypt", code: "+20" },
  ar: { width: 360, query: "السعودية", name: "المملكة العربية السعودية", code: "+966" },
  es: { width: 390, query: "espana", name: "España", code: "+34" },
  de: { width: 820, query: "Deutschland", name: "Deutschland", code: "+49" }
};

async function expectPublishedPair(section: Locator, caseNumber: number, labels: { before: string; after: string }) {
  await expect(section.locator("img")).toHaveCount(2);
  for (const side of ["before", "after"] as const) {
    const image = section.getByAltText(labels[side], { exact: true });
    await expect(image).toBeVisible();
    await expect.poll(() => image.evaluate((element) => {
      const { currentSrc, naturalWidth } = element as HTMLImageElement;
      const url = currentSrc && new URL(currentSrc);
      return naturalWidth > 0 && url && url.pathname === "/_next/image" ? url.searchParams.get("url") : null;
    })).toBe(`/images/marketing/case-${caseNumber}-${side}.webp`);
  }
}

test("serves approved comparison WebPs but not private source assets", async ({ request }) => {
  for (let caseNumber = 1; caseNumber <= 6; caseNumber += 1) {
    for (const side of ["before", "after"]) {
      const response = await request.head(`/images/marketing/case-${caseNumber}-${side}.webp`);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toBe("image/webp");
    }
  }
  expect((await request.head("/api/marketing-preview/case-6-before.webp")).status()).toBe(404);
  expect((await request.head("/images/marketing/ouein%202%20.jpeg")).status()).toBe(404);
});

for (const locale of LOCALES) {
  test(`renders ${locale} across desktop, tablet and phone without console errors`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    const copy = marketingCopy(locale);
    await page.goto(localePath(locale));
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.locator("html")).toHaveAttribute("dir", localeDirection(locale));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(copy.hero.title);
    await expect(page).toHaveTitle(copy.seo.title);
    await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveAttribute("href", "https://ouein.com/ar");
    await expect(page.locator("main section")).toHaveCount(9);
    await expect(page.locator("#evidence article")).toHaveCount(3);

    for (const width of [1440, 820, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await expect(page.locator("#hero-compare")).toBeVisible();
      await expectPublishedPair(page.locator("#hero"), 6, copy.examples.images[5]);
      if (locale === "en" || locale === "ar") await page.screenshot({ path: testInfo.outputPath(`${locale}-${width}.png`) });
    }
    expect(errors).toEqual([]);
    const heroRange = page.locator("#hero-compare");
    const heroBox = await heroRange.boundingBox();
    if (!heroBox) throw new Error("Hero comparison is not visible");
    await heroRange.click({ position: { x: heroBox.width * 0.75, y: heroBox.height / 2 } });
    const value = Number(await heroRange.inputValue());
    expect(value).toBeGreaterThan(locale === "ar" ? 20 : 69);
    expect(value).toBeLessThan(locale === "ar" ? 31 : 81);

    const menu = page.getByRole("button", { name: copy.nav.openMenu });
    await menu.click();
    const mobileNav = page.locator("#ou-mobile-menu");
    await expect(mobileNav).toBeVisible();
    await mobileNav.getByRole("link", { name: copy.nav.example }).click();
    await expect(page).toHaveURL(/#example$/);
    await expect(mobileNav).toBeHidden();
    await expect(page.locator("#example")).toBeInViewport();
    await page.locator("#example-title").evaluate((heading) => heading.scrollIntoView({ block: "start", behavior: "instant" }));
    await expect.poll(() => page.locator("#hero").evaluate((hero) => hero.getBoundingClientRect().bottom)).toBeLessThan(60);
    await expect(page.locator(".ou-sticky-apply")).toBeVisible();
    const examples = page.locator("#example");
    const numbers = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2 });
    await expect(examples.getByRole("group", { name: copy.examples.choose }).getByRole("button")).toHaveCount(6);
    for (const caseNumber of locale === "en" ? [1, 2, 3, 5, 6, 4] : [4]) {
      await examples.getByRole("button", { name: `${copy.examples.caseLabel} ${numbers.format(caseNumber)}` }).click();
      await expectPublishedPair(examples, caseNumber, copy.examples.images[caseNumber - 1]);
    }
    const slider = page.locator("#case-compare");
    await slider.focus();
    await page.keyboard.press(locale === "ar" ? "ArrowLeft" : "ArrowRight");
    await expect(slider).toHaveValue("51");
    await expect(slider).toHaveCSS("direction", localeDirection(locale));
    const divider = page.locator("#example .ou-comparison-divider");
    const stage = page.locator("#example .ou-comparison-stage");
    const stageBox = await stage.boundingBox();
    const dividerBox = await divider.boundingBox();
    expect(stageBox && dividerBox).toBeTruthy();
    if (stageBox && dividerBox) {
      const ratio = (dividerBox.x + dividerBox.width / 2 - stageBox.x) / stageBox.width;
      expect(ratio).toBeCloseTo(locale === "ar" ? 0.49 : 0.51, 2);
    }
    await page.keyboard.press("End");
    await expect(slider).toHaveValue("100");

    await page.getByRole("button", { name: copy.how.pause }).click();
    await expect(page.locator("#ou-mg .ou-prog")).toHaveCSS("animation-play-state", "paused");
    await page.getByRole("button", { name: copy.how.play }).click();
    await expect(page.locator("#ou-mg .ou-prog")).toHaveCSS("animation-play-state", "running");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.getByRole("button", { name: copy.how.pause })).toBeHidden();
    await expect(page.locator("#ou-mg .ou-prog")).toHaveCSS("animation-name", "none");

    await page.getByRole("link", { name: copy.nav.policy }).first().click();
    await page.waitForLoadState("load");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(copy.policy.title);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    const language = page.getByRole("button", { name: `${copy.nav.language}: ${LOCALE_NAMES[locale]}` });
    await language.press("ArrowDown");
    await expect(language).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("link", { name: LOCALE_NAMES[locale], exact: true })).toBeFocused();
    const nextLocale = locale === "en" ? "ar" : "en";
    await page.keyboard.press(locale === "en" ? "ArrowDown" : "Home");
    await expect(page.getByRole("link", { name: LOCALE_NAMES[nextLocale], exact: true })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(marketingCopy(nextLocale).policy.title);
    expect(errors).toEqual([]);
  });

  test.describe(`${locale} form pickers`, () => {
    const { width, query, name, code } = pickerCases[locale];
    const touch = width < 500;
    test.use({ viewport: { width, height: 760 }, hasTouch: touch, isMobile: touch });

    test("searches localized countries and keeps both popup types in the viewport", async ({ page }, testInfo) => {
      const { form } = marketingCopy(locale);
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
      await page.goto(`${localePath(locale)}#apply`);
      const country = page.locator("#f-country");
      await expect(country).toHaveText(form.selectCountry);
      await expect(country).toHaveCSS("height", "50px");
      await expect(country).toHaveCSS("border-radius", "12px");
      if (touch) await country.tap();
      else await country.press("ArrowDown");

      const popup = page.getByRole("dialog", { name: form.labels.country });
      const list = popup.getByRole("listbox");
      const search = popup.getByRole("combobox", { name: form.picker.searchCountry });
      await expect(search).toBeFocused();
      await expect(popup).toHaveCSS("direction", localeDirection(locale));
      await expect(list.getByRole("option")).toHaveCount(COUNTRY_CODES.length);
      await search.fill("zzzzzz");
      await expect(popup.getByRole("status")).toHaveText(form.picker.empty);
      await search.fill(query);
      const result = list.getByRole("option", { name, exact: true });
      await expect(result).toBeVisible();
      await expect.poll(async () => {
        const box = await popup.boundingBox();
        return Boolean(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= width + 1 && box.y + box.height <= 761);
      }).toBe(true);
      if (locale === "en" || locale === "ar") await page.screenshot({ path: testInfo.outputPath(`${locale}-country-picker.png`), animations: "disabled" });
      if (touch) await result.tap();
      else { await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); }
      await expect(country).toHaveText(name);
      await expect(page.locator("#f-phone-code")).toHaveText(code);
      await expect(country).toBeFocused();

      await country.press("ArrowDown");
      await expect(result).toHaveAttribute("aria-selected", "true");
      await page.keyboard.press("Escape");
      await expect(popup).toBeHidden();
      await expect(country).toBeFocused();
      await country.click();
      await expect(search).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(popup).toBeHidden();
      await expect(page.locator("#f-city")).toBeFocused();
      await country.click();
      await expect(search).toBeFocused();
      await page.locator("#f-city").click();
      await expect(popup).toBeHidden();

      const role = page.locator("#f-role");
      await role.press("ArrowDown");
      const roleList = page.getByRole("listbox");
      await expect(roleList.getByRole("option", { name: form.roles.owner })).toBeFocused();
      const roleBox = await roleList.boundingBox();
      expect(roleBox && roleBox.x >= 0 && roleBox.x + roleBox.width <= width + 1).toBeTruthy();
      await page.keyboard.press("ArrowDown");
      await expect(roleList.getByRole("option", { name: form.roles.associate })).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(role).toHaveText(form.roles.associate);
      await expect(role).toBeFocused();
      expect(errors).toEqual([]);
    });
  });
}