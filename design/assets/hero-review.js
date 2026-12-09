"use strict";

{
  const section = document.querySelector(".hero-review");
  const proof = section.querySelector(".hero-proof");
  const track = proof.querySelector(".hero-proof-slides");
  const slides = [...track.children];
  const controls = proof.querySelector(".hero-proof-controls");
  const steps = proof.querySelector(".hero-proof-steps");
  const toggle = proof.querySelector(".hero-proof-toggle");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const delay = 3600;
  let active = 0;
  let paused = reducedMotion.matches;
  let hovered = false;
  let drag;
  let progress;
  let exiting;

  const indicators = slides.map((slide, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "hero-proof-step";
    button.setAttribute("aria-label", slide.querySelector("strong").textContent);
    button.setAttribute("aria-controls", track.id);
    const rail = document.createElement("span");
    const fill = document.createElement("span");
    rail.className = "hero-proof-step-track";
    fill.className = "hero-proof-step-fill";
    rail.setAttribute("aria-hidden", "true");
    rail.append(fill);
    button.append(rail);
    button.addEventListener("click", () => {
      paused = true;
      show(index);
    });
    steps.append(button);
    return button;
  });

  function show(index) {
    progress?.cancel();
    track.setAttribute("aria-live", paused ? "polite" : "off");
    transitionTo(slides[index]);
    indicators[active].removeAttribute("aria-current");
    active = index;
    indicators[active].setAttribute("aria-current", "true");
    progress = indicators[active].querySelector(".hero-proof-step-fill").animate(
      { transform: ["scaleX(.06)", "scaleX(1)"] },
      { duration: delay, fill: "both", easing: reducedMotion.matches ? "steps(1, end)" : "linear" }
    );
    progress.onfinish = synchronize;
    synchronize();
  }

  function transitionTo(next) {
    if (exiting) {
      exiting.hidden = true;
      exiting.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
      exiting = undefined;
    }
    const current = slides[active];
    if (next === current) {
      if (reducedMotion.matches) current.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
      return;
    }

    current.setAttribute("aria-hidden", "true");
    next.removeAttribute("aria-hidden");
    next.hidden = false;
    if (reducedMotion.matches) {
      current.hidden = true;
      return;
    }

    const opacity = getComputedStyle(current).opacity;
    current.getAnimations().forEach(animation => animation.cancel());
    exiting = current;
    const exit = current.animate({ opacity: [opacity, 0] }, {
      duration: 110, easing: "ease-out", fill: "forwards"
    });
    exit.onfinish = () => {
      if (exit.playState !== "finished") return;
      current.hidden = true;
      current.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
      exiting = undefined;
    };
    next.animate({ opacity: [0, 1] }, {
      duration: 195, delay: 100, easing: "ease-out", fill: "backwards"
    });
    next.querySelector("p").animate({ opacity: [0, 1] }, {
      duration: 160, delay: 140, easing: "ease-out", fill: "backwards"
    });
  }

  function synchronize() {
    const running = !paused && !document.hidden;
    section.dataset.motion = running ? "running" : "paused";
    toggle.dataset.paused = String(paused);
    const label = paused ? "Возобновить анимацию" : "Приостановить анимацию";
    toggle.setAttribute("aria-label", window.AmondLocale?.translate(label) ?? label);
    track.setAttribute("aria-live", paused ? "polite" : "off");

    if (running && !hovered && !drag) {
      if (progress.playState === "finished") {
        show((active + 1) % slides.length);
      } else {
        progress.play();
      }
    } else if (progress.playState !== "finished") {
      progress.pause();
    }
  }

  toggle.addEventListener("click", () => {
    paused = !paused;
    synchronize();
  });
  track.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse") return;
    hovered = true;
    synchronize();
  });
  track.addEventListener("pointerleave", () => {
    hovered = false;
    synchronize();
  });
  if (document.body.classList.contains("menu-composition")) {
    proof.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0 || event.target.closest("button")) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      proof.setPointerCapture(event.pointerId);
      synchronize();
    });
    proof.addEventListener("pointerup", event => {
      if (drag?.id !== event.pointerId) return;
      const x = event.clientX - drag.x;
      const y = event.clientY - drag.y;
      drag = undefined;
      if (Math.abs(x) >= 36 && Math.abs(x) >= Math.abs(y) * 1.4) {
        show((active + (x < 0 ? 1 : -1) + slides.length) % slides.length);
      } else {
        synchronize();
      }
    });
    proof.addEventListener("lostpointercapture", event => {
      if (drag?.id !== event.pointerId) return;
      drag = undefined;
      synchronize();
    });
    document.addEventListener("amond-language-change", () => {
      indicators.forEach((indicator, index) => {
        indicator.setAttribute("aria-label", slides[index].querySelector("strong").textContent);
      });
      synchronize();
    });
  }
  document.addEventListener("visibilitychange", synchronize);
  reducedMotion.addEventListener("change", event => {
    paused = event.matches;
    show(active);
  });

  show(0);
  controls.hidden = false;
}

{
  const heading = document.querySelector(".hero-review h1");
  heading.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse") return;
    const bounds = heading.getBoundingClientRect();
    heading.style.setProperty("--hero-title-x", `${event.clientX - bounds.left}px`);
    heading.style.setProperty("--hero-title-y", `${event.clientY - bounds.top}px`);
    heading.setAttribute("data-color-wave", "");
  });
  heading.addEventListener("pointerleave", () => heading.removeAttribute("data-color-wave"));
}
