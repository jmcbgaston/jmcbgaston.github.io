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
    root.dataset.mood = mood;
    root.dataset.moodMode = manual ? "preview" : "auto";
    const next = nextPreview(actual);
    const current = names[mood] + (manual ? " (preview)" : " (automatic)");
    const label = "Time of day: " + current + ". Next: "
      + (next ? names[next] : "automatic") + ". Cycle time of day.";
    document.querySelectorAll("[data-mood-cycle]").forEach(button => {
      button.hidden = false;
      setAttributeIfChanged(button, "aria-label", label);
      setAttributeIfChanged(button, "title", current + " · Next: " + (next ? names[next] : "Auto"));
    });
    document.querySelectorAll("[data-local-clock]").forEach(node => {
      const text = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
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
    // Respond at local boundaries, and notice clock/timezone changes within a minute.
    const nextMinute = 60000 - (now.getTime() % 60000);
    const delay = Math.min(nextMinute, Math.min(...upcoming) - now.getTime());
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
