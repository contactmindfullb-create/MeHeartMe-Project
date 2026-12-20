/* MeHeartMe | Scheduled media. Independent of the seasonal color engine. */
(function () {
  "use strict";
  const config = window.MeHeartMeMediaSchedule;
  if (!config || config.timezone !== "America/New_York") return;

  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: config.timezone, year: "numeric", month: "2-digit", day: "2-digit"
  });
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const monthDayPattern = /^\d{2}-\d{2}$/;
  function validDate(value) {
    if (typeof value !== "string" || !datePattern.test(value)) return false;
    const test = new Date(value + "T00:00:00Z");
    return !Number.isNaN(test.getTime()) && test.toISOString().slice(0, 10) === value;
  }
  function validMonthDay(value) {
    return typeof value === "string" && monthDayPattern.test(value) &&
      validDate("2028-" + value);
  }
  function today() {
    const parts = Object.fromEntries(formatter.formatToParts(new Date()).map(p => [p.type, p.value]));
    return parts.year + "-" + parts.month + "-" + parts.day;
  }
  function activePreview(item, day) {
    const rule = item.annual;
    if (item.enabled !== true || !rule ||
        !Number.isInteger(rule.fromYear) || !Number.isInteger(rule.throughYear) ||
        !validMonthDay(rule.start) || !validMonthDay(rule.end) || rule.start >= rule.end) return false;
    const year = Number(day.slice(0, 4));
    return year >= rule.fromYear && year <= rule.throughYear &&
      day.slice(5) >= rule.start && day.slice(5) < rule.end;
  }
  // On child-facing pages, date visibility must never initiate a third-party request.
  function preparePreview(player, item) {
    const button=player.querySelector("button");
    const holder=player.querySelector(".christmas-video");
    const id=player.dataset.videoId, title=player.dataset.videoTitle;
    if (!button || !holder || !/^[A-Za-z0-9_-]{11}$/.test(id || "")) return false;
    let frame=null;
    function close() {
      if (frame) frame.remove();
      frame=null;
      holder.hidden=true;
      button.textContent="Load Christmas video";
      button.setAttribute("aria-expanded","false");
    }
    button.addEventListener("click",function(){
      if (frame) { close(); return; }
      if (!activePreview(item,today())) return;
      frame=document.createElement("iframe");
      frame.src="https://www.youtube-nocookie.com/embed/"+encodeURIComponent(id)+"?autoplay=0";
      frame.title=title;
      frame.loading="lazy";
      frame.referrerPolicy="strict-origin-when-cross-origin";
      frame.allow="encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen=true;
      holder.append(frame);
      holder.hidden=false;
      button.textContent="Close video player";
      button.setAttribute("aria-expanded","true");
    });
    return true;
  }
  const previews = new Map();
  function refreshPreviews(day) {
    for (const item of config.previews || []) {
      const section = document.getElementById(item.id);
      if (!section) continue;
      const active = activePreview(item, day);
      let player = previews.get(item.id);
      if (active && !player) {
        const template = section.querySelector("template");
        const fragment = template?.content.cloneNode(true);
        player = fragment?.firstElementChild;
        if (player && preparePreview(player,item)) {
          template.after(fragment);
          previews.set(item.id, player);
        } else {
          player=null;
        }
      }
      if (!active && player) {
        player.remove();
        previews.delete(item.id);
        player = null;
      }
      section.hidden = !(active && player);
    }
  }
  const watch = document.getElementById("scheduled-watch-releases");
  const list = watch?.querySelector("[data-release-list]");
  const cards = new Map();
  function validWatch(item, day) {
    if (!item || item.enabled !== true || typeof item.id !== "string" ||
        !/^[a-z0-9-]{1,80}$/.test(item.id) ||
        typeof item.title !== "string" || !item.title.trim() ||
        !validDate(item.releaseOn) || day < item.releaseOn) return false;
    if (item.hideOn && (!validDate(item.hideOn) || item.hideOn <= item.releaseOn || day >= item.hideOn)) return false;
    if (typeof item.youtubeId !== "string") return false;
    return item.kind === "video" ? /^[A-Za-z0-9_-]{11}$/.test(item.youtubeId) :
      item.kind === "playlist" && /^[A-Za-z0-9_-]{10,100}$/.test(item.youtubeId);
  }
  function makeCard(item) {
    const card = document.createElement("article");
    card.className = "coming-card scheduled-episode";
    if (typeof item.series === "string" && item.series.trim()) {
      const series = document.createElement("small");
      series.className = "mono";
      series.textContent = item.series;
      card.append(series);
    }
    const title = document.createElement("h3");
    title.textContent = item.title;
    const notice = document.createElement("p");
    notice.className = "scheduled-video-notice";
    notice.textContent = "External YouTube player. YouTube may process data and show recommendations or ads.";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "watch-button primary";
    button.textContent = "Load video player";
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "Load video player: " + item.title);
    const holder = document.createElement("div");
    holder.id = "scheduled-player-" + item.id;
    holder.className = "video-frame-wide";
    holder.hidden = true;
    button.setAttribute("aria-controls", holder.id);
    let frame = null;
    button.addEventListener("click", function () {
      if (frame) {
        frame.remove();
        frame = null;
        holder.hidden = true;
        button.textContent = "Load video player";
        button.setAttribute("aria-expanded", "false");
        button.setAttribute("aria-label", "Load video player: " + item.title);
        return;
      }
      // No iframe, external thumbnail, or autoplay before deliberate interaction.
      if (!validWatch(item, today())) return;
      frame = document.createElement("iframe");
      frame.title = item.title;
      frame.src = item.kind === "playlist"
        ? "https://www.youtube-nocookie.com/embed/videoseries?list=" + encodeURIComponent(item.youtubeId)
        : "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(item.youtubeId);
      frame.loading = "lazy";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.allow = "encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      holder.append(frame);
      holder.hidden = false;
      button.textContent = "Close video player";
      button.setAttribute("aria-expanded", "true");
      button.setAttribute("aria-label", "Close video player: " + item.title);
    });
    card.append(title, notice, button, holder);
    return card;
  }
  function refreshWatch(day) {
    if (!watch || !list) return;
    const active = new Map();
    for (const item of config.watch || []) {
      if (validWatch(item, day) && !active.has(item.id)) active.set(item.id, item);
    }
    for (const [id, card] of cards) {
      if (!active.has(id)) {
        card.remove();
        cards.delete(id);
      }
    }
    // Keep existing playing cards mounted; newly released shows are inserted at the top.
    const ordered = [...active.values()].sort((a, b) => b.releaseOn.localeCompare(a.releaseOn));
    for (const item of ordered.reverse()) {
      if (cards.has(item.id)) continue;
      const card = makeCard(item);
      cards.set(item.id, card);
      list.prepend(card);
    }
    watch.hidden = cards.size === 0;
  }
  let previousDay = "";
  function refresh() {
    const day = today();
    if (day === previousDay) return;
    refreshPreviews(day);
    refreshWatch(day);
    previousDay = day;
  }
  refresh();
  setInterval(refresh, 1000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) refresh();
  });
  window.addEventListener("pageshow", refresh);
})();
