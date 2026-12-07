import fs from "node:fs";
import path from "node:path";

const DUMMY_ORIGIN = "https://dist.invalid";
const SKIP_LINK_RELS = new Set(["canonical", "preconnect", "dns-prefetch"]);
const REQUIRED_FILES = ["pagefind/pagefind-entry.json", "pagefind/pagefind.js"];

const TAG_URL_ATTRS = new Map([
  ["a", ["href"]],
  ["area", ["href"]],
  ["link", ["href"]],
  ["script", ["src"]],
  ["img", ["src"]],
  ["source", ["src"]],
  ["video", ["src", "poster"]],
  ["audio", ["src"]],
  ["iframe", ["src"]],
  ["embed", ["src"]],
  ["object", ["data"]],
]);

const META_IMAGE_KEYS = new Set(["og:image", "twitter:image"]);

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&#38;/g, "&")
    .replace(/&#x26;/gi, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function collectFiles(rootDir) {
  const files = new Set();
  const stack = [rootDir];

  while (stack.length > 0) {
    const dir = stack.pop();
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else if (entry.isFile()) {
        const rel = path.relative(rootDir, fullPath).split(path.sep).join("/");
        files.add(rel);
      }
    }
  }

  return files;
}

function parseAttributes(attrText) {
  const attrs = new Map();
  const attrRe =
    /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match;
  while ((match = attrRe.exec(attrText)) !== null) {
    const name = match[1].toLowerCase();
    const rawValue = match[2] ?? match[3] ?? match[4] ?? "";
    attrs.set(name, decodeHtmlEntities(rawValue));
  }
  return attrs;
}

function parseSrcset(value) {
  const urls = [];
  let rest = value.trim();
  while (rest.length > 0) {
    if (rest.startsWith("data:")) {
      const end = rest.search(/\s/);
      rest = end === -1 ? "" : rest.slice(end).replace(/^[^,]*,?\s*/, "");
      continue;
    }
    const commaIdx = rest.indexOf(",");
    const candidate = (commaIdx === -1 ? rest : rest.slice(0, commaIdx)).trim();
    if (candidate) {
      const url = candidate.split(/\s+/)[0];
      if (url) urls.push(url);
    }
    rest = commaIdx === -1 ? "" : rest.slice(commaIdx + 1).trim();
  }
  return urls;
}

function stripNonHtmlBodies(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(
      /<script\b((?:[^>"']|"[^"]*"|'[^']*')*)>[\s\S]*?<\/script>/gi,
      "<script$1></script>"
    )
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<textarea\b[^>]*>[\s\S]*?<\/textarea>/gi, "");
}

function extractHtmlInfo(html) {
  const cleaned = stripNonHtmlBodies(html);
  const ids = new Set();
  const refs = [];
  const tagRe = /<([a-zA-Z][a-zA-Z0-9-]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)\/?>/g;
  let match;

  while ((match = tagRe.exec(cleaned)) !== null) {
    const tag = match[1].toLowerCase();
    const attrs = parseAttributes(match[2]);

    const id = attrs.get("id");
    if (id) ids.add(id);
    if (tag === "a") {
      const name = attrs.get("name");
      if (name) ids.add(name);
    }

    if (tag === "link") {
      const relTokens = (attrs.get("rel") ?? "")
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean);
      if (relTokens.some(token => SKIP_LINK_RELS.has(token))) continue;
    }

    const urlAttrs = TAG_URL_ATTRS.get(tag);
    if (urlAttrs) {
      for (const attr of urlAttrs) {
        const value = attrs.get(attr);
        if (value !== undefined) {
          refs.push({ attr: `<${tag} ${attr}>`, value });
        }
      }
    }

    if (tag === "img" || tag === "source") {
      const srcset = attrs.get("srcset");
      if (srcset) {
        for (const url of parseSrcset(srcset)) {
          refs.push({ attr: `<${tag} srcset>`, value: url });
        }
      }
    }

    if (tag === "meta") {
      const key = (
        attrs.get("property") ??
        attrs.get("name") ??
        ""
      ).toLowerCase();
      const content = attrs.get("content");
      if (META_IMAGE_KEYS.has(key) && content) {
        refs.push({ attr: `<meta ${key}>`, value: content });
      }
    }
  }

  return { ids, refs };
}

function detectSiteOrigin(distDir, files) {
  if (!files.has("index.html")) return null;
  const html = fs.readFileSync(path.join(distDir, "index.html"), "utf8");
  const match = html.match(
    /<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i
  );
  if (!match) return null;
  try {
    return new URL(match[1]).origin;
  } catch {
    return null;
  }
}

function toUrlPath(relFile) {
  if (relFile === "index.html") return "/";
  if (relFile.endsWith("/index.html")) {
    return "/" + relFile.slice(0, -"index.html".length);
  }
  return "/" + relFile;
}

function resolveFileInDist(pathname, files) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return { error: "invalid percent-encoding" };
  }

  const trimmed = decoded.replace(/^\/+/, "");
  const candidates = decoded.endsWith("/")
    ? [`${trimmed}index.html`]
    : [trimmed, `${trimmed}/index.html`, `${trimmed}.html`];

  for (const candidate of candidates) {
    if (files.has(candidate)) {
      return { file: candidate };
    }
  }

  return { error: "target not found in dist/" };
}

function parseInternalRef(rawValue, baseUrlPath, siteOrigin) {
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("//")
  ) {
    if (!siteOrigin) return null;
    try {
      const parsed = new URL(trimmed, siteOrigin);
      if (parsed.origin !== siteOrigin) return null;
      return parsed;
    } catch {
      return { error: "invalid URL" };
    }
  }

  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return null;
  }

  try {
    return new URL(trimmed, `${DUMMY_ORIGIN}${baseUrlPath}`);
  } catch {
    return { error: "invalid relative URL" };
  }
}

function main() {
  const distDir = path.resolve(process.argv[2] ?? "dist");
  if (!fs.existsSync(distDir) || !fs.statSync(distDir).isDirectory()) {
    process.stderr.write(
      `Error: ${distDir} not found. Run "pnpm run build" first.\n`
    );
    process.exit(1);
  }

  const files = collectFiles(distDir);
  const siteOrigin = detectSiteOrigin(distDir, files);
  const errors = [];

  for (const required of REQUIRED_FILES) {
    if (!files.has(required)) {
      errors.push({
        source: "dist/",
        attr: "required",
        value: required,
        reason: "missing build artifact",
      });
    }
  }

  const htmlFiles = [...files].filter(f => f.endsWith(".html")).sort();
  const cssFiles = [...files].filter(f => f.endsWith(".css")).sort();
  const htmlInfoByFile = new Map();

  for (const relFile of htmlFiles) {
    const content = fs.readFileSync(path.join(distDir, relFile), "utf8");
    htmlInfoByFile.set(relFile, extractHtmlInfo(content));
  }

  let checkedRefs = 0;

  for (const relFile of htmlFiles) {
    const baseUrlPath = toUrlPath(relFile);
    const { refs } = htmlInfoByFile.get(relFile);

    for (const { attr, value } of refs) {
      const parsed = parseInternalRef(value, baseUrlPath, siteOrigin);
      if (!parsed) continue;
      checkedRefs += 1;

      if ("error" in parsed) {
        errors.push({ source: relFile, attr, value, reason: parsed.error });
        continue;
      }

      const resolved = resolveFileInDist(parsed.pathname, files);
      if (resolved.error) {
        errors.push({ source: relFile, attr, value, reason: resolved.error });
        continue;
      }

      if (parsed.hash.length > 1 && resolved.file.endsWith(".html")) {
        const rawFragment = parsed.hash.slice(1);
        if (rawFragment.toLowerCase() === "top") continue;

        let decodedFragment = rawFragment;
        try {
          decodedFragment = decodeURIComponent(rawFragment);
        } catch {
          errors.push({
            source: relFile,
            attr,
            value,
            reason: "invalid fragment percent-encoding",
          });
          continue;
        }

        const targetInfo = htmlInfoByFile.get(resolved.file);
        if (
          !targetInfo.ids.has(rawFragment) &&
          !targetInfo.ids.has(decodedFragment)
        ) {
          errors.push({
            source: relFile,
            attr,
            value,
            reason: `missing anchor "#${decodedFragment}" in ${resolved.file}`,
          });
        }
      }
    }
  }

  const cssUrlRe = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]+))\s*\)/gi;
  for (const relFile of cssFiles) {
    const css = fs
      .readFileSync(path.join(distDir, relFile), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "");
    const baseUrlPath = "/" + relFile;
    let match;

    while ((match = cssUrlRe.exec(css)) !== null) {
      const rawUrl = (match[1] ?? match[2] ?? match[3] ?? "").trim();
      if (!rawUrl || rawUrl.startsWith("#")) continue;

      const parsed = parseInternalRef(rawUrl, baseUrlPath, siteOrigin);
      if (!parsed) continue;
      checkedRefs += 1;

      if ("error" in parsed) {
        errors.push({
          source: relFile,
          attr: "css url()",
          value: rawUrl,
          reason: parsed.error,
        });
        continue;
      }

      const resolved = resolveFileInDist(parsed.pathname, files);
      if (resolved.error) {
        errors.push({
          source: relFile,
          attr: "css url()",
          value: rawUrl,
          reason: resolved.error,
        });
      }
    }
  }

  if (errors.length > 0) {
    process.stderr.write(
      `Found ${errors.length} broken internal link(s)/asset(s):\n`
    );
    for (const err of errors) {
      process.stderr.write(
        `  - ${err.source} ${err.attr} "${err.value}": ${err.reason}\n`
      );
    }
    process.exit(1);
  }

  process.stdout.write(
    `OK: checked ${checkedRefs} internal references across ${htmlFiles.length} HTML and ${cssFiles.length} CSS files.\n`
  );
}

main();
