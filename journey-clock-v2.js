/* Time is local to the visitor. No geolocation, analytics or server requests. */
(() => {
  "use strict";
  const moods = ["dawn", "day", "dusk", "night"];
  const names = { dawn: "Dawn", day: "Day", dusk: "Dusk", night: "Night" };
  const titles = { dawn: "Before the Light", day: "Winterlight", dusk: "The Violet Hour", night: "After the Storm" };
  const sceneDescriptions = { dawn: "The dark-armored wanderer kneels beside a small cooking fire on a mountain ridge.", day: "The dark-armored wanderer stands with a broad sword above a valley of distant ruins.", dusk: "The wanderer sits beside a small campfire in the twilight.", night: "The wanderer sleeps beneath a cloak beside the cold campfire." };
  const boundaries = [5, 8, 17, 20];
  const storageKey = "jg-mood-preview";
  const root = document.documentElement;
  let manual = null;
  function restorePreview() {
    try {
      const saved = sessionStorage.getItem(storageKey);
      manual = moods.includes(saved) ? saved : null;
    } catch { /* Storage may be disabled. The clock still works. */ }
  }
  restorePreview();

  function clockMood(date = new Date()) {
    const hour = date.getHours();
    return hour >= 5 && hour < 8 ? "dawn"
      : hour >= 8 && hour < 17 ? "day"
      : hour >= 17 && hour < 20 ? "dusk" : "night";
  }
  function nextPreview(actual) {
    const current = manual || actual;
    const next = moods[(moods.indexOf(current) + 1) % moods.length];
    // After the three other moods, return to the current local clock.
    return manual !== null && next === actual ? null : next;
  }
  function setAttributeIfChanged(node, name, value) {
    if (node.getAttribute(name) !== value) node.setAttribute(name, value);
  }
  function apply() {
    const now = new Date();
    const actual = clockMood(now);
    const mood = manual || actual;
    if (root.dataset.mood !== mood) root.dataset.mood = mood;
    const mode = manual ? "preview" : "auto";
    if (root.dataset.moodMode !== mode) root.dataset.moodMode = mode;
    const next = nextPreview(actual);
    const current = names[mood] + (manual ? " (preview)" : " (automatic)");
    const label = "Time of day: " + current + ". Next: "
      + (next ? names[next] : "automatic") + ". Cycle time of day.";
    document.querySelectorAll("[data-mood-cycle]").forEach(button => {
      button.hidden = false;
      setAttributeIfChanged(button, "aria-label", label);
      setAttributeIfChanged(button, "title", current + " · Next: " + (next ? names[next] : "Auto"));
    });
    document.querySelectorAll("[data-mood-reset]").forEach(button => {
      button.hidden = mood === actual;
    });
    document.querySelectorAll("[data-local-clock]").forEach(node => {
      const text = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit", timeZoneName: "short" });
      if (node.textContent !== text) node.textContent = text;
      setAttributeIfChanged(node, "datetime", now.toISOString());
    });
    document.querySelectorAll("[data-mood-title], #horizon-title").forEach(node => {
      if (node.textContent !== titles[mood]) node.textContent = titles[mood];
    });
    document.querySelectorAll("#horizon-desc").forEach(node => {
      if (node.textContent !== sceneDescriptions[mood]) node.textContent = sceneDescriptions[mood];
    });
    document.querySelectorAll("[data-mood-label]").forEach(node => {
      const text = current;
      if (node.textContent !== text) node.textContent = text;
    });
  }
  let timer;
  function update() {
    apply();
    clearTimeout(timer);
    const now = new Date();
    const upcoming = [];
    for (const offset of [0, 1]) {
      for (const hour of boundaries) {
        const boundary = new Date(now);
        boundary.setDate(boundary.getDate() + offset);
        boundary.setHours(hour, 0, 0, 0);
        if (boundary > now) upcoming.push(boundary.getTime());
      }
    }
    // Align the displayed clock to the local second and respond at mood boundaries.
    const nextSecond = 1000 - (now.getTime() % 1000);
    const delay = Math.min(nextSecond, Math.min(...upcoming) - now.getTime());
    timer = setTimeout(update, Math.max(20, delay));
  }
  // Executed synchronously in the head, before the first paint.
  apply();
  function ready() {
    document.querySelectorAll("[data-mood-cycle]").forEach(button => {
      button.addEventListener("click", () => {
        manual = nextPreview(clockMood());
        try {
          if (manual) sessionStorage.setItem(storageKey, manual);
          else sessionStorage.removeItem(storageKey);
        } catch { /* The preview does not require storage. */ }
        update();
      });
    });
    document.querySelectorAll("[data-mood-reset]").forEach(button => {
      button.addEventListener("click", () => {
        manual = null;
        try { sessionStorage.removeItem(storageKey); } catch { /* Storage may be disabled. */ }
        // Restore keyboard focus without scrolling the artwork back into view.
        document.querySelectorAll("[data-mood-cycle]")[0]?.focus?.({ preventScroll: true });
        update();
      });
    });
    update();
    root.classList.add("theme-ready");
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") update();
    });
    window.addEventListener("pageshow", () => { restorePreview(); update(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready, { once: true });
  else ready();
})();

