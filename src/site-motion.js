import { animate } from "animejs/animation";
import { engine } from "animejs/engine";

const cards =
  ".result-row,.fishing-card,.shipping-row,.boss-card,.character-card,.guide-box,.special-tutorial,.supply-card,.home-shortcut,.category-chip,.fishing-photo-card";

/** Short transform/opacity transitions; content stays usable without animation. */
export function installSiteMotion(root) {
  engine.fps = 60;
  engine.defaults.frameRate = 60;
  engine.pauseOnDocumentHidden = true;
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const seen = new WeakSet();
  const observed = new Set();
  const active = new Map();
  let scheduled = 0;
  let previousTab;

  function play(element, options = {}) {
    if (preference.matches || !element?.isConnected || active.size >= 16)
      return;
    active.get(element)?.revert();
    element.style.willChange = "transform, opacity";
    const animation = animate(element, {
      opacity: [0.65, 1],
      y: [8, 0],
      duration: 280,
      ease: "outCubic",
      frameRate: 60,
      ...options,
      onComplete: () => {
        animation.revert();
        element.style.removeProperty("will-change");
        active.delete(element);
      },
    });
    active.set(element, animation);
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        observed.delete(entry.target);
        play(entry.target);
      }
    },
    { threshold: 0.08 },
  );

  function scan() {
    scheduled = 0;
    if (preference.matches) return;
    for (const element of active.keys()) {
      if (!element.isConnected) {
        active.get(element).revert();
        active.delete(element);
      }
    }
    for (const element of observed) {
      if (
        !element.isConnected ||
        element.closest("[hidden],details:not([open])")
      ) {
        observer.unobserve(element);
        observed.delete(element);
      }
    }
    const tab = root.querySelector('.nav[aria-pressed="true"]')?.dataset.tab;
    if (tab && tab !== previousTab) {
      previousTab = tab;
      const pane = [...root.querySelectorAll("#home,#directory,#guide")].find(
        (element) => !element.hidden,
      );
      play(pane, { opacity: [0.8, 1], y: [5, 0], duration: 220 });
    }
    for (const element of root.querySelectorAll(cards)) {
      if (seen.has(element) || element.closest("[hidden],details:not([open])"))
        continue;
      seen.add(element);
      observer.observe(element);
      observed.add(element);
    }
  }
  function schedule() {
    if (!scheduled) scheduled = requestAnimationFrame(scan);
  }
  const mutations = new MutationObserver(schedule);
  mutations.observe(root, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["hidden", "open"],
  });
  document.addEventListener("pointerdown", (event) => {
    const button = event.target.closest(
      "button:not(:disabled),a.primary,summary",
    );
    if (button && !button.closest(".shipping-check"))
      play(button, { opacity: 1, y: 0, scale: [0.97, 1], duration: 180 });
  });
  document.addEventListener(
    "toggle",
    (event) => {
      const target = event.target;
      if (!target.open) return;
      if (target.tagName === "DIALOG")
        play(target, { y: [10, 0], duration: 230 });
      if (target.tagName === "DETAILS") {
        for (const child of [...target.children]
          .filter((child) => child.tagName !== "SUMMARY")
          .slice(0, 3))
          play(child, { y: [5, 0], duration: 220 });
        schedule();
      }
    },
    true,
  );
  function updatePreference() {
    root.dataset.motion = preference.matches ? "reduced" : "full";
    root.dataset.motionFps = "60";
    if (preference.matches) {
      for (const [element, animation] of active) {
        animation.revert();
        element.style.removeProperty("will-change");
      }
      active.clear();
      observer.disconnect();
      observed.clear();
    } else schedule();
  }
  preference.addEventListener("change", updatePreference);
  updatePreference();
  schedule();
}
