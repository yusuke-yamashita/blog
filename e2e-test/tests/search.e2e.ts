import { describe, test } from "@e2e-dev/web";
import { expect } from "e2e";

describe("search", { tags: ["search"] }, () => {
  const targetQuery = "WACATE";
  const targetTitle = "WACATE2025年夏のポジションペーパー";
  const nonBlogQuery = "無料ヒアリング";

  test("finds a published blog post and syncs the q query parameter", async ({
    app,
    agent,
    screen,
    browser,
  }) => {
    await app.open("/search");
    await screen.getByRole("textbox", "Search").waitFor();

    await agent.act("検索欄に {query} と入力して検索結果を表示する", {
      params: { query: targetQuery },
    });

    await expect(browser).toHaveURL(/\/search\/?\?q=WACATE$/);
    await expect(screen.getByRole("link", targetTitle)).toBeVisible();
  });

  test("shows zero results when searching text from a non-blog page", async ({
    app,
    agent,
    screen,
    browser,
  }) => {
    await app.open("/search");
    await screen.getByRole("textbox", "Search").waitFor();

    await agent.act("検索欄に {query} と入力する", {
      params: { query: nonBlogQuery },
    });

    await expect(browser).toHaveURL(
      new RegExp(`/search/?\\?q=${encodeURIComponent(nonBlogQuery)}$`)
    );
    await expect(
      screen.getByText(`No results for ${nonBlogQuery}`)
    ).toBeVisible();
  });

  test("clears the q query parameter when the clear button is clicked", async ({
    app,
    agent,
    screen,
    browser,
  }) => {
    await app.open(`/search?q=${targetQuery}`);
    await screen.getByRole("link", targetTitle).waitFor();

    await agent.act("検索欄の「クリア」ボタンを押して検索条件を消去する");

    await expect(browser).toHaveURL(/\/search\/?$/);
    await expect(screen.getByRole("textbox", "Search")).toHaveValue("");
  });

  test("restores the search query via Go back after opening a result", async ({
    app,
    agent,
    screen,
    browser,
  }) => {
    await app.open(`/search?q=${targetQuery}`);
    await screen.getByRole("link", targetTitle).waitFor();

    // Split at the route transition so the replay cache binds each screen separately.
    await agent.act("検索結果から {title} のリンクを開く", {
      params: { title: targetTitle },
    });
    await browser.waitForURL(/\/posts\/wacate-positionpaper\/?$/);
    await agent.act("Go back リンクを押して検索結果ページに戻る");

    await expect(browser).toHaveURL(/\/search\/?\?q=WACATE$/);
    await expect(screen.getByRole("textbox", "Search")).toHaveValue(
      targetQuery
    );
    await expect(screen.getByRole("link", targetTitle)).toBeVisible();
  });
});
