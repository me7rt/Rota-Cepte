// Rota Cepte · © 2026 Mert Turanlıoğlu · Uygulamayı telefon boyutunda açıp ana ekranları gezen testler
import { test, expect } from "@playwright/test";

// Açılış animasyonu, tanıtım, konum sorusu ve "yeni neler var" kartı her testte araya girmesin
const hazirla = async (page, dil = "tr", acilis = false) => {
  await page.addInitScript(([d, a]) => {
    const k = { "gezi-tanitim": "1", "gezi-konum-kapali": "1", "gezi-yenilik": "6.6.1", "gezi-dil": d };
    if (!a) k["gezi-acilis-gordu"] = "1";
    if (sessionStorage.getItem("test-hazir")) return; // dil değişince yapılan yeniden yükleme ayarları ezmesin
    sessionStorage.setItem("test-hazir", "1");
    for (const [x, v] of Object.entries(k)) localStorage.setItem(x, v);
    if (!a) sessionStorage.setItem("gezi-acilis-atla", "1");
  }, [dil, acilis]);
  // Harita karoları, fotoğraflar, hava durumu gibi dış istekler test dışı: hızlı ve internetsiz çalışsın, harita kotası harcanmasın
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.abort());
};

const hatalar = (page) => {
  const h = [];
  page.on("pageerror", (e) => h.push(e.message));
  return h;
};

const ilAc = async (page, il = "nevsehir") => {
  await page.goto(`#/il/${il}`);
  await expect(page.locator("#city")).toBeVisible();
  await expect(page.locator("#list > li").first()).toBeVisible();
};

test("açılış ekranı görünür ve kendiliğinden kapanır", async ({ page }) => {
  const h = hatalar(page);
  await hazirla(page, "tr", true);
  await page.goto("./");
  await expect(page.locator("#splash")).toBeVisible();
  await expect(page.locator("#splash")).toContainText("Mert Turanlıoğlu");
  await expect(page.locator("#splash")).toHaveCount(0, { timeout: 20_000 });
  await expect(page.locator("#tabbar")).toBeVisible();
  expect(h).toEqual([]);
});

test("Keşfet: arama ve iller listesi", async ({ page }) => {
  const h = hatalar(page);
  await hazirla(page);
  await page.goto("./");
  await expect(page.locator("#home")).toBeVisible();
  await expect(page.locator('#tabbar a[data-nav="home"]')).toContainText("Keşfet");
  await page.locator("#search").fill("Efes");
  await expect(page.locator("#results")).toBeVisible();
  await expect(page.locator("#results li").first()).toContainText(/Efes/i);
  expect(h).toEqual([]);
});

test("il sayfası: başlık, yer listesi ve ilçeler", async ({ page }) => {
  const h = hatalar(page);
  await hazirla(page);
  await ilAc(page);
  await expect(page.locator("#heroFacts")).not.toBeEmpty();
  expect(await page.locator("#list > li").count()).toBeGreaterThan(3);
  await page.locator("#tabBtnIlce").click();
  await expect(page.locator("#ilceList > li").first()).toBeVisible();
  expect(h).toEqual([]);
});

test("yer kartı: açılır, bilgi ve yol tarifi var, kapanır", async ({ page }) => {
  const h = hatalar(page);
  await hazirla(page);
  await page.goto("#/il/nevsehir/yer/Q217265");
  const kart = page.locator("#sheet");
  await expect(kart).toBeVisible();
  await expect(page.locator("#dTitle")).not.toBeEmpty();
  await expect(page.locator("#dDir")).toHaveAttribute("href", /google\.com\/maps/);
  await page.locator("#dClose").click();
  await expect(kart).toBeHidden();
  expect(h).toEqual([]);
});

test("harita: il haritası kurulur ve yerler işaretlenir", async ({ page }) => {
  const h = hatalar(page);
  await hazirla(page);
  await ilAc(page);
  await page.locator("#map").scrollIntoViewIfNeeded();
  await expect(page.locator("#map.leaflet-container")).toBeVisible();
  await expect(page.locator("#map .leaflet-marker-icon, #map .leaflet-interactive").first()).toBeVisible();
  expect(h).toEqual([]);
});

test("Ayarlar sekmesi açılır", async ({ page }) => {
  const h = hatalar(page);
  await hazirla(page);
  await page.goto("./");
  await page.locator('#tabbar a[data-nav="ayar"]').click();
  await expect(page).toHaveURL(/#\/ayarlar$/);
  await expect(page.locator("#ayarlar")).toBeVisible();
  await expect(page.locator("#dilBtn")).toBeVisible();
  await expect(page.locator("#temaBtn")).toBeVisible();
  expect(h).toEqual([]);
});

test("dil geçişi: Türkçe → İngilizce → Türkçe", async ({ page }) => {
  const h = hatalar(page);
  await hazirla(page);
  await page.goto("./");
  const kesfet = page.locator('#tabbar a[data-nav="home"]');
  await expect(kesfet).toContainText("Keşfet");
  await page.locator("#dilHizli").click();
  await page.locator('.tanit [data-dil="en"]').click();
  await expect(kesfet).toContainText("Explore");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.locator("#dilHizli").click();
  await page.locator('.tanit [data-dil="tr"]').click();
  await expect(kesfet).toContainText("Keşfet");
  expect(h).toEqual([]);
});

for (const [ad, en, boy] of [["küçük telefon", 360, 640], ["büyük telefon", 412, 915]]) {
  test(`telefon boyutu (${ad} ${en}px): yatay taşma yok, alt menü ekranda`, async ({ page }) => {
    await hazirla(page);
    await page.setViewportSize({ width: en, height: boy });
    for (const yol of ["./", "#/il/nevsehir", "#/ayarlar"]) {
      await page.goto(yol);
      await page.waitForLoadState("networkidle");
      const genislik = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(genislik, `${yol} yatay taşma`).toBeLessThanOrEqual(en);
      const alt = await page.locator("#tabbar").boundingBox();
      expect(alt && alt.y + alt.height, `${yol} alt menü`).toBeLessThanOrEqual(boy + 1);
    }
  });
}
