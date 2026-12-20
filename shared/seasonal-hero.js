
/* MeHeartMe Seasonal Hero — Recurring Color Engine v2.0 */

(function () {
  "use strict";

  const config = window.MeHeartMeSeasonConfig;
  if (!config || !Array.isArray(config.stages)) return;

  const root = document.documentElement;
  
/* Seasonal background and overlay renderer */

const heroImage = document.querySelector(".event-banner");
let heroOverlay = null;
let imageVersion = 0;

if (heroImage) {
  const heroWrapper = document.createElement("div");
  heroWrapper.className = "seasonal-visual";

  heroImage.parentNode.insertBefore(heroWrapper, heroImage);
  heroWrapper.appendChild(heroImage);

  heroOverlay = document.createElement("img");
  heroOverlay.className = "seasonal-overlay";
  heroOverlay.alt = "";
  heroOverlay.setAttribute("aria-hidden", "true");
  heroOverlay.hidden = true;

  heroWrapper.appendChild(heroOverlay);
}

const defaultHeroImage = heroImage
  ? heroImage.getAttribute("src")
  : "";

function loadSeasonalImages(stage, art) {
  if (!heroImage) return;

  const version = ++imageVersion;
  const normalBackground = stage?.image || defaultHeroImage;
  const background = art?.hero || normalBackground;
  const overlayPath = stage?.overlay;

  // Apply background only after successful loading.
  const backgroundTest = new Image();

  backgroundTest.onload = function () {
    if (version === imageVersion) {
      heroImage.src = background;
    }
  };

  backgroundTest.onerror = function () {
    if (version !== imageVersion) return;
    if (background !== normalBackground) {
      const fallback = new Image();
      fallback.onload = function () { if (version === imageVersion) heroImage.src = normalBackground; };
      fallback.onerror = function () { if (version === imageVersion) heroImage.src = defaultHeroImage; };
      fallback.src = normalBackground;
    } else {
      heroImage.src = defaultHeroImage;
    }
  };

  backgroundTest.src = background;

  // Reset the previous overlay.
  heroOverlay.hidden = true;
  heroOverlay.removeAttribute("src");

  if (!overlayPath) return;

  // Show decoration only after successful loading.
  const overlayTest = new Image();

  overlayTest.onload = function () {
    if (version === imageVersion) {
      heroOverlay.src = overlayPath;
      heroOverlay.hidden = false;
    }
  };

  overlayTest.src = overlayPath;
}


/* Seasonal countdown image overlay */

const countdownBox =
  document.getElementById("countdown-container");

let countdownArt = null;
let currentCountdownPath = null;
let countdownImageVersion = 0;

if (countdownBox) {
  countdownArt = document.createElement("img");
  countdownArt.className = "countdown-art";
  countdownArt.alt = "";
  countdownArt.setAttribute("aria-hidden", "true");
  countdownArt.hidden = true;
  countdownBox.prepend(countdownArt);
}

function updateCountdownOverlay(stage, art) {
  if (!countdownBox || !countdownArt) return;

  // Use the confirmed override; preserve the existing seasonal frame if it cannot load.
  const candidates = [...new Set([art?.countdownOverlay, stage?.countdownOverlay].filter(Boolean))];
  const pathKey = candidates.join("|");
  if (pathKey === currentCountdownPath) return;
  currentCountdownPath = pathKey;

  const version = ++countdownImageVersion;

  countdownArt.hidden = true;
  countdownBox.classList.remove("has-countdown-image");

  function tryPath(index) {
    if (version !== countdownImageVersion || index >= candidates.length) return;
    const path = candidates[index];
    const testImage = new Image();
    testImage.onload = function () {
      if (version !== countdownImageVersion) return;
      countdownArt.src = path;
      countdownArt.hidden = false;
      countdownBox.classList.add("has-countdown-image");
    };
    testImage.onerror = function () { tryPath(index + 1); };
    testImage.src = path;
  }
  tryPath(0);
}

  const cssVariables = {
    night: "--event-night",
    panel: "--event-purple",
    gold: "--event-gold",
    button: "--event-orange",
    buttonText: "--season-button-text",
    text: "--season-text"
  };

  const defaults = {};

  Object.values(cssVariables).forEach(function (variable) {
    defaults[variable] = root.style.getPropertyValue(variable);
  });

  function getDate() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: config.timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(new Date());

    const values = {};

    parts.forEach(function (part) {
      values[part.type] = part.value;
    });

    return (
      values.year + "-" +
      values.month + "-" +
      values.day
    );
  }

  function applySeason() {
    const today = getDate();
    
const countdown =
  document.getElementById("countdown-container");

function updateCountdownDecoration(stage) {
  if (!countdown) return;

  // The independent announcement calendar controls visibility.
  if (!stage || !stage.decoration) {
    countdown.removeAttribute("data-decoration");
    return;
  }

  countdown.setAttribute(
    "data-decoration",
    stage.decoration
  );
}

    // Recurring visual schedule (MM-DD); keep support for older dated
    // configurations during a cached or staggered update.
    const monthDay = today.slice(5);
    const stage = config.stages.find(function (item) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(item.start) &&
          /^\d{4}-\d{2}-\d{2}$/.test(item.end)) {
        return today >= item.start && today < item.end;
      }
      if (!/^\d{2}-\d{2}$/.test(item.start) ||
          !/^\d{2}-\d{2}$/.test(item.end) ||
          item.start === item.end) return false;
      return item.start < item.end
        ? monthDay >= item.start && monthDay < item.end
        : monthDay >= item.start || monthDay < item.end;
    });

    Object.values(cssVariables).forEach(function (variable) {
      root.style.removeProperty(variable);
    });

    let art = {};
    try {
      art = window.MeHeartMeAnnouncementCalendar?.artworkAt(
        Date.now(), window.MeHeartMeAnnouncementContent?.artwork
      ) || {};
    } catch (error) { /* Keep the existing seasonal artwork if override data is unavailable. */ }
    updateCountdownDecoration(stage);
    updateCountdownOverlay(stage, art);
    loadSeasonalImages(stage, art);

if (!stage) {
  root.removeAttribute("data-me-season");
  return;
}


    Object.entries(cssVariables).forEach(function (entry) {
      const color = stage.colors[entry[0]];

      if (color) {
        root.style.setProperty(entry[1], color);
      }
    });

    root.setAttribute("data-me-season", stage.name);
  }

  applySeason();

  // The homepage announcement calendar signals the Eastern date rollover.
  document.addEventListener("meheartme-announcement-day", applySeason);

  // Recheck periodically if a visitor leaves the page open.
  setInterval(applySeason, 60 * 60 * 1000);

  document.addEventListener(
    "visibilitychange",
    function () {
      if (!document.hidden) applySeason();
    }
  );
})();
