const primaryColorScheme = ""; // "light" | "dark"
const VALID_THEMES = new Set(["light", "dark"]);

function getStoredTheme() {
  try {
    const stored = localStorage.getItem("theme");
    return stored && VALID_THEMES.has(stored) ? stored : null;
  } catch {
    return null;
  }
}

const currentTheme = getStoredTheme();

function getPreferTheme() {
  if (currentTheme) return currentTheme;
  if (primaryColorScheme) return primaryColorScheme;

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

let themeValue = getPreferTheme();

function setPreference() {
  try {
    localStorage.setItem("theme", themeValue);
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
  reflectPreference();
}

function reflectPreference() {
  document.firstElementChild.setAttribute("data-theme", themeValue);
  document.querySelector("#theme-btn")?.setAttribute("aria-label", themeValue);

  const body = document.body;
  if (body) {
    const bgColor = window.getComputedStyle(body).backgroundColor;
    document
      .querySelector("meta[name='theme-color']")
      ?.setAttribute("content", bgColor);
  }
}

// set early so no page flashes / CSS is made aware
reflectPreference();

window.addEventListener("DOMContentLoaded", () => {
  reflectPreference();

  document.querySelector("#theme-btn")?.addEventListener("click", () => {
    themeValue = themeValue === "light" ? "dark" : "light";
    setPreference();
  });
});

// sync with system changes
window
  .matchMedia("(prefers-color-scheme: dark)")
  .addEventListener("change", ({ matches: isDark }) => {
    themeValue = isDark ? "dark" : "light";
    setPreference();
  });
