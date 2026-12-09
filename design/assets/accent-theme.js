"use strict";

{
  const page = document.body;
  const picker = document.querySelector(".theme-picker");
  const toggle = picker.querySelector(".theme-toggle");
  const options = picker.querySelector(".theme-options");
  const swatches = picker.querySelector(".theme-swatches");
  const segments = [...picker.querySelectorAll(".theme-style")];
  const styles = [...picker.querySelectorAll("[data-style]")];
  const arcTemplate = picker.querySelector(".theme-arc-template");
  const colorsDisabled = picker.hasAttribute("data-colors-disabled");
  const edgeAligned = picker.hasAttribute("data-edge-aligned");
  const narrow = matchMedia("(max-width: 780px)");
  const root = document.documentElement;
  const defaultColor = getComputedStyle(page).getPropertyValue("--theme-default-accent").trim();
  const palettes = [
    { ru: "Малиново-красный", en: "Raspberry red", color: defaultColor, imageHue: 0 },
    { ru: "Кобальтовый", en: "Cobalt blue", color: "#284cba", imageHue: -120 },
    { ru: "Тёмно-синий", en: "Navy blue", color: "#183354", imageHue: -132 },
    { ru: "Фиолетовый", en: "Violet", color: "#6d28d9", imageHue: -81 },
    { ru: "Оранжевый", en: "Orange", color: "#c44300", imageHue: 35 },
  ];

  const buttons = palettes.map((palette, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "theme-option theme-swatch";
    button.style.setProperty("--swatch", palette.color);
    button.style.setProperty("--position", index / Math.max(1, palettes.length - 1));
    button.disabled = colorsDisabled;
    if (!colorsDisabled) {
      button.setAttribute("aria-pressed", String(index === 0));
      button.addEventListener("click", () => {
        page.style.setProperty("--theme-accent", palette.color);
        page.style.setProperty("--theme-image-hue", `${palette.imageHue}deg`);
        for (const swatch of buttons) swatch.setAttribute("aria-pressed", String(swatch === button));
        document.dispatchEvent(new Event("amond-accent-change"));
      });
    }
    swatches.append(button);
    return button;
  });

  function localizeOptions() {
    const language = window.AmondLocale?.english ? "en" : "ru";
    buttons.forEach((button, index) => {
      const label = palettes[index][language];
      button.setAttribute("aria-label", label);
      button.title = label;
    });
    for (const segment of segments) segment.title = segment.getAttribute("aria-label");
  }

  function showStyle(requestedStyle) {
    const style = styles.some(button => button.dataset.style === requestedStyle) ? requestedStyle : "minimal";
    const changed = root.dataset.concept !== style;
    root.dataset.concept = style;
    for (const button of styles) button.setAttribute("aria-pressed", String(button.dataset.style === style));
    if (changed) document.dispatchEvent(new Event("amond-style-change"));
  }

  function layoutStyleArcs() {
    const opensLeft = edgeAligned || narrow.matches;
    const radius = opensLeft ? 184 : 148;
    const start = (opensLeft ? -169 : -163) * Math.PI / 180;
    const end = (opensLeft ? -96 : -17) * Math.PI / 180;
    const gap = 2 * Math.asin(58 / (2 * radius));
    const sweep = (end - start - (segments.length - 1) * gap) / segments.length;
    const padding = 24;
    const point = angle => [radius * Math.cos(angle), radius * Math.sin(angle)];
    for (const [index, segment] of segments.entries()) {
      const from = start + index * (sweep + gap);
      const to = from + sweep;
      const [x1, y1] = point(from);
      const [x2, y2] = point(to);
      const [iconX, iconY] = point((from + to) / 2);
      const left = x1 - padding;
      const top = (from < -Math.PI / 2 && to > -Math.PI / 2 ? -radius : Math.min(y1, y2)) - padding;
      const width = x2 + padding - left;
      const height = Math.max(y1, y2) + padding - top;
      const arc = segment.querySelector(".theme-arc");
      arc.setAttribute("viewBox", [left, top, width, height].join(" "));
      for (const path of arc.querySelectorAll("path")) {
        path.setAttribute("d", `M ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2}`);
      }
      for (const [name, value] of Object.entries({left, top, width, height, "icon-x": iconX - left, "icon-y": iconY - top})) {
        segment.style.setProperty(`--arc-${name}`, `${value}px`);
      }
    }
  }

  for (const segment of segments) segment.prepend(arcTemplate.content.cloneNode(true));

  for (const button of styles) {
    button.addEventListener("click", () => {
      const style = button.dataset.style;
      const url = new URL(location.href);
      if (url.protocol === "file:") {
        const fragment = new URLSearchParams(url.hash.includes("=") ? url.hash.slice(1) : "");
        fragment.set("style", style);
        url.hash = fragment.toString();
      } else if (style === "minimal") {
        url.searchParams.delete("style");
      } else {
        url.searchParams.set("style", style);
      }
      history.replaceState(history.state, "", url);
      showStyle(style);
    });
  }

  function setOpen(open) {
    toggle.setAttribute("aria-expanded", String(open));
    options.inert = !open;
  }

  toggle.addEventListener("click", () => setOpen(options.inert));
  document.addEventListener("pointerdown", event => {
    if (!options.inert && !picker.contains(event.target)) setOpen(false);
  });
  picker.addEventListener("focusout", event => {
    if (event.relatedTarget && !picker.contains(event.relatedTarget)) setOpen(false);
  });
  picker.addEventListener("keydown", event => {
    if (event.key !== "Escape" || options.inert) return;
    event.stopPropagation();
    toggle.focus();
    setOpen(false);
  });
  if (styles.length) {
    window.addEventListener("popstate", () => {
      if (location.protocol === "file:" && (location.hash === "#top" || location.hash === "#main")) return;
      showStyle(conceptFromUrl());
    });
    showStyle(root.dataset.concept);
  }
  document.addEventListener("amond-language-change", localizeOptions);
  narrow.addEventListener("change", layoutStyleArcs);
  layoutStyleArcs();
  localizeOptions();
  picker.hidden = false;
}
