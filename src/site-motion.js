import { waapi } from "animejs/waapi";

const panes = "#home,#directory,#guide";

/** One browser-native horizontal transition per interaction; never per card. */
export function installSiteMotion(root) {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  let active;
  let scheduled = 0;
  let changes = [];

  function stop() {
    if (!active) return;
    active.animation.revert();
    active.element.style.removeProperty("will-change");
    active = undefined;
  }

  function slide(element) {
    if (preference.matches || !element?.isConnected) return;
    // Repeated clicks update content without restarting a running transition.
    if (active?.element === element) return;
    stop();
    element.style.willChange = "transform";
    const animation = waapi.animate(element, {
      transform: ["translateX(-24px)", "translateX(0px)"],
      duration: 360,
      ease: "outCubic",
      onComplete: stop,
    });
    active = { element, animation };
  }

  const observer = new MutationObserver((records) => changes.push(...records));

  function finishInteraction(trigger) {
    scheduled = 0;
    changes.push(...observer.takeRecords());
    observer.disconnect();
    const changed = (element) =>
      changes.some(
        ({ target }) => target === element || element.contains(target),
      );
    // Animate the foremost changed surface, never its parent and children together.
    const dialog = [...root.querySelectorAll("dialog[open]")]
      .reverse()
      .find(changed);
    const details = trigger.closest("details[open]");
    const pane = [...root.querySelectorAll(panes)].find(
      (element) => !element.hidden && changed(element),
    );
    slide(
      dialog || (details?.isConnected && changed(details) ? details : pane),
    );
    changes = [];
  }

  function queueInteraction(event) {
    if (preference.matches || document.hidden) return;
    const trigger = event.target.closest("button,a,summary,select");
    if (!trigger || !root.contains(trigger) || trigger.matches(":disabled"))
      return;
    if (trigger.matches("[data-save],[download]")) return;
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    if (event.type === "click" && trigger.tagName === "SELECT") return;
    cancelAnimationFrame(scheduled);
    observer.disconnect();
    changes = [];
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["hidden", "open"],
    });
    scheduled = requestAnimationFrame(() => finishInteraction(trigger));
  }

  root.addEventListener("click", queueInteraction, true);
  root.addEventListener("change", queueInteraction, true);

  function updatePreference() {
    root.dataset.motion = preference.matches ? "reduced" : "full";
    root.dataset.motionFps = "60";
    if (preference.matches) {
      cancelAnimationFrame(scheduled);
      observer.disconnect();
      changes = [];
      stop();
    }
  }
  preference.addEventListener("change", updatePreference);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  updatePreference();
}
