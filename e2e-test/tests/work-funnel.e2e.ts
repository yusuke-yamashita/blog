import { describe, test } from "@e2e-dev/web";
import { expect } from "e2e";

describe("work funnel and recovery", { tags: ["work", "smoke"] }, () => {
  const inquiryCtaName = "お問い合わせ・無料ヒアリングのご相談 →";
  const inquiryFormUrl =
    /^https:\/\/docs\.google\.com\/forms\/d\/e\/[^/]+\/viewform$/;

  test("reaches the external inquiry CTA on /work from the home hero CTA", async ({
    app,
    agent,
    screen,
    browser,
  }) => {
    await app.open("/");

    await agent.act(
      "ヒーローの Work / ご依頼 リンクを押して仕事依頼ページを開く"
    );

    const inquiryCta = screen.getByRole("link", inquiryCtaName);
    await expect(browser).toHaveURL(/\/work\/?$/);
    await expect(screen.getByRole("heading", "お仕事のご依頼")).toBeVisible();
    await expect(inquiryCta).toBeVisible();
    await expect(inquiryCta).toHaveAttribute("href", inquiryFormUrl);
    await expect(inquiryCta).toHaveAttribute("target", "_blank");
    await expect(inquiryCta).toHaveAttribute("rel", /\bnoopener\b/);
  });

  test("opens speaking engagements from /work with Profile marked active", async ({
    app,
    agent,
    screen,
    browser,
  }) => {
    await app.open("/work");

    await agent.act("登壇実績一覧 のリンクを開く");

    await expect(browser).toHaveURL(/\/me\/speaking_engagements\/?$/);
    await expect(screen.getByRole("heading", "登壇実績")).toBeVisible();
    await expect(browser).toHaveClass(
      browser.locator('header a[href="/profile"]'),
      /\bactive-nav\b/
    );
  });

  test("returns to the home page from a 404 page", async ({
    app,
    agent,
    screen,
    browser,
  }) => {
    await app.open("/nonexistent-page-for-e2e");

    await agent.act("トップページに戻る (Fix) リンクを押してトップページに戻る");

    await expect(browser).toHaveURL(/\/$/);
    await expect(screen.getByRole("heading", "I am Yamazun.")).toBeVisible();
  });
});
