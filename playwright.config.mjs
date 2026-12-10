// Rota Cepte · © 2026 Mert Turanlıoğlu · Tarayıcı testleri. Çalıştır: npm test (ilk seferde: npx playwright install chromium)
import { defineConfig, devices } from "@playwright/test";

const PORT = 47911; // sık kullanılan portlarda başka bir site açık olabilir

export default defineConfig({
  testDir: "tests",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    ...devices["Pixel 7"],
    browserName: "chromium",
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    serviceWorkers: "block",
  },
  webServer: {
    command: `npx -y serve docs -l ${PORT} --no-clipboard`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
