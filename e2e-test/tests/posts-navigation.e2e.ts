import { describe, test } from "@e2e-dev/web";
import { expect } from "e2e";

describe("posts navigation", { tags: ["posts", "navigation"] }, () => {
  const firstQaPostTitle =
    "1人目QAの自己投影-誰かの”品質保証”が独立したソースへ変容してしまうとき";
  const secondQaPostTitle = "WACATE2025年夏のポジションペーパー";
  const featuredPostTitle = "System Fixerについて";

  test("opens page 2 of posts via the Next pagination link", async ({
    app,
    agent,
    screen,
    browser,
  }) => {
    await app.open("/posts");

    await agent.act("ページネーションの Next リンクを押して2ページ目を開く");

    await expect(browser).toHaveURL(/\/posts\/2\/?$/);
    await expect(screen.getByRole("navigation", "Pagination")).toContainText(
      "2 /"
    );
  });

  test("opens the qa tag archive from Posts with Posts marked active", async ({
    app,
    agent,
    screen,
    browser,
  }) => {
    await app.open("/posts");

    await agent.act(
      "Tags（タグ一覧から探す）リンクを開き、タグ一覧から {tag} を選択する",
      { params: { tag: "qa" } }
    );

    await expect(browser).toHaveURL(/\/tags\/qa\/?$/);
    await expect(screen.getByRole("link", secondQaPostTitle)).toBeVisible();
    await expect(browser).toHaveClass(
      browser.locator('header a[href="/posts"]'),
      /\bactive-nav\b/
    );
  });

  test("restores /tags/qa via Go back from the second tagged post on initial load", async ({
    app,
    agent,
    screen,
    browser,
  }) => {
    await app.open("/tags/qa");

    // Pick the second item in the tag listing, and split across the route transition for replay caching.
    await agent.act("タグ一覧から {title} のリンクを開く", {
      params: { title: secondQaPostTitle },
    });
    await browser.waitForURL(/\/posts\/wacate-positionpaper\/?$/);
    await agent.act("Go back リンクを押して元のタグ一覧に戻る");

    await expect(browser).toHaveURL(/\/tags\/qa\/?$/);
    await expect(screen.getByRole("link", firstQaPostTitle)).toBeVisible();
    await expect(screen.getByRole("link", secondQaPostTitle)).toBeVisible();
  });

  test("restores the home page via Go back from the Featured post on initial load", async ({
    app,
    agent,
    screen,
    browser,
  }) => {
    await app.open("/");

    // Split across the route transition so each page's action replays from its own cache entry.
    await agent.act("Featured セクションの {title} のリンクを開く", {
      params: { title: featuredPostTitle },
    });
    await browser.waitForURL(/\/posts\/system-fixer\/?$/);
    await agent.act("Go back リンクを押してトップページに戻る");

    await expect(browser).toHaveURL(/\/$/);
    await expect(screen.getByRole("heading", "I am Yamazun.")).toBeVisible();
  });

  test("scrolls back to the top when Back To Top is clicked on a long article", async ({
    app,
    screen,
    browser,
  }) => {
    await app.open("/posts/system-fixer");
    await browser.evaluate(() => {
      const total =
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight;
      window.scrollTo({ top: Math.ceil(total * 0.6), behavior: "instant" });
      return window.scrollY;
    });
    await browser.locator("#btt-btn-container.opacity-100").waitFor();

    // Exact scroll-button interaction; no model step needed.
    await screen.getByRole("button", "Back To Top").tap();

    await expect
      .poll(() => browser.evaluate(() => window.scrollY))
      .toBe(0);
  });
});
