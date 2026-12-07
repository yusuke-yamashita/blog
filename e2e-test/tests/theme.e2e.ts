import { describe, test } from "@e2e-dev/web";
import { expect } from "e2e";

describe("theme", { tags: ["theme"] }, () => {
  const switchToDark =
    "Open Menu ボタンが表示されている場合は先にそれを押してメニューを開き、次に light ボタンを押してダークテーマに切り替える";
  const switchToLight =
    "ヘッダーのテーマ切替ボタンを押してライトテーマに切り替える（モバイル幅でメニューが閉じている場合は先に Open Menu を開く）";

  test("switches from light to dark theme", async ({
    app,
    agent,
    browser,
  }) => {
    await browser.emulateMedia({ colorScheme: "light" });
    await app.open("/");
    await browser
      .locator('#theme-btn[aria-label="light"]')
      .waitFor({ state: "attached" });

    await agent.act(switchToDark);

    await expect(browser.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(browser.locator("#theme-btn")).toHaveAttribute(
      "aria-label",
      "dark"
    );
    await expect
      .poll(() => browser.evaluate(() => localStorage.getItem("theme")))
      .toBe("dark");
  });

  test("persists the dark theme after navigating to another page", async ({
    app,
    agent,
    browser,
  }) => {
    await browser.emulateMedia({ colorScheme: "light" });
    await app.open("/");
    await browser
      .locator('#theme-btn[aria-label="light"]')
      .waitFor({ state: "attached" });
    await agent.act(switchToDark);
    await browser
      .locator('html[data-theme="dark"]')
      .waitFor({ state: "attached" });

    await app.open("/posts");

    await expect(browser.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect
      .poll(() => browser.evaluate(() => localStorage.getItem("theme")))
      .toBe("dark");
  });

  test("switches back from system dark preference to light theme", async ({
    app,
    agent,
    browser,
  }) => {
    await browser.emulateMedia({ colorScheme: "dark" });
    await app.open("/");
    await browser
      .locator('#theme-btn[aria-label="dark"]')
      .waitFor({ state: "attached" });

    await agent.act(switchToLight);

    await expect(browser.locator("html")).toHaveAttribute(
      "data-theme",
      "light"
    );
    await expect(browser.locator("#theme-btn")).toHaveAttribute(
      "aria-label",
      "light"
    );
    await expect
      .poll(() => browser.evaluate(() => localStorage.getItem("theme")))
      .toBe("light");
  });
});
