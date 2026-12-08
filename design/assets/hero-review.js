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
  let timer;

  const indicators = slides.map((slide, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "hero-proof-step";
    button.setAttribute("aria-label", slide.querySelector("strong").textContent);
    button.setAttribute("aria-controls", track.id);
    button.addEventListener("click", () => {
      paused = true;
      synchronize();
      show(index);
    });
    steps.append(button);
    return button;
  });

  function show(index) {
    slides[active].hidden = true;
    indicators[active].removeAttribute("aria-current");
    active = index;
    slides[active].hidden = false;
    indicators[active].setAttribute("aria-current", "true");
  }

  function synchronize() {
    clearTimeout(timer);
    const running = !paused && !document.hidden;
    section.dataset.motion = running ? "running" : "paused";
    toggle.dataset.paused = String(paused);
    toggle.setAttribute("aria-label", paused ? "Возобновить анимацию" : "Приостановить анимацию");
    track.setAttribute("aria-live", paused ? "polite" : "off");

    if (running && !hovered) {
      timer = setTimeout(() => {
        show((active + 1) % slides.length);
        synchronize();
      }, delay);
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
  document.addEventListener("visibilitychange", synchronize);
  reducedMotion.addEventListener("change", event => {
    paused = event.matches;
    synchronize();
  });

  show(0);
  controls.hidden = false;
  synchronize();
}
