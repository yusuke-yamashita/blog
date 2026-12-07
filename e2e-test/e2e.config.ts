import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { web } from "@e2e-dev/web";
import type { E2EConfig } from "e2e";

const envPath = fileURLToPath(new URL(".env", import.meta.url));
if (existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

const siteContext = readFileSync(
  fileURLToPath(new URL("context.md", import.meta.url)),
  "utf8"
).trim();

const apiKey =
  process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
  process.env.GEMINI_API_KEY?.trim() ||
  process.env.LLM_API_KEY?.trim() ||
  undefined;

const google = createGoogleGenerativeAI({ apiKey });
const model = google(process.env.E2E_MODEL ?? "gemini-2.5-flash");

const remoteUrl = process.env.APP_URL?.trim();

const app = remoteUrl
  ? { url: remoteUrl }
  : {
      url: "http://127.0.0.1:0",
      command: {
        executable: "pnpm",
        args: [
          "--dir",
          "..",
          "exec",
          "astro",
          "preview",
          "--host",
          "127.0.0.1",
          "--port",
          "{port}",
          "--ignore-lock",
        ],
        env: {
          ASTRO_TELEMETRY_DISABLED: "1",
        },
        startupTimeout: 60_000,
        log: ".e2e/logs/app.log",
      },
    };

export default {
  tests: "tests/**/*.e2e.ts",
  targets: [
    {
      name: "desktop",
      engine: web({
        locale: "ja-JP",
        timezoneId: "Asia/Tokyo",
      }),
      app,
    },
    {
      name: "mobile",
      engine: web({
        viewport: { width: 390, height: 844 },
        locale: "ja-JP",
        timezoneId: "Asia/Tokyo",
      }),
      app,
    },
  ],
  agents: {
    default: {
      model,
      context: siteContext,
      system: [
        "You are a thorough QA engineer inspecting this site for functional bugs, broken layouts, navigation issues, and console/runtime errors.",
        "Do not navigate into external websites (Google Forms, SNS, external media); only verify that their links are visible and have valid targets. Never submit any external form.",
        "Verify every outcome on screen and report findings in Japanese with concrete expected/actual behavior and reproduction steps.",
      ].join("\n"),
    },
    client: {
      model,
      context: siteContext,
      system: [
        "You are a first-time prospective client (such as an engineering manager, VPoE, or team lead) considering hiring Yamazun for QA/testing support, System Fixer advisory, coaching, or a speaking engagement.",
        "Evaluate whether you can naturally find what services are offered, past experience and credibility, stance/process, and how to reach out—without confusion or dead ends.",
        "Treat clear functional defects, broken links, or unusable layouts as 'issue', and unclear navigation, missing decision-making context, jargon friction, or readability concerns as 'warning'.",
        "Do not navigate into external websites (Google Forms, SNS, external media) and never submit the inquiry form; stop at verifying the link and handoff clarity.",
        "Report every finding in Japanese from the visitor's perspective, with concrete screen locations, expected vs. actual experience, and reproduction steps.",
      ].join("\n"),
    },
  },
} satisfies E2EConfig;
