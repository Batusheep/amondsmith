"use strict";

const menuData = window.AMONDSMITH_MENU;
const roots = new Map((menuData?.top_level ?? []).map((node) => [node.id, node]));
const siteDialog = document.querySelector("#site-dialog");
const dialogTitle = document.querySelector("#dialog-title");
const dialogContent = document.querySelector("#dialog-content");
const dialogBack = document.querySelector("#dialog-back");
const compact = window.matchMedia("(max-width: 700px)");
const entriesPerGroup = 6;
const unconfirmedOffice = "link-observed-office-unconfirmed";
const countryAliases = { ОАЭ: "Объединённые Арабские Эмираты Дубай UAE" };
let dialogTrigger;

function element(tagName, className = "", text = "") {
  const node = document.createElement(tagName);
  node.className = className;
  node.textContent = text;
  return node;
}

function control(className, text) {
  const node = element("button", className, text);
  node.type = "button";
  return node;
}

function setGroupSelection(button, selected) {
  button.dataset.selected = String(selected);
  if (compact.matches) button.removeAttribute("aria-pressed");
  else button.setAttribute("aria-pressed", String(selected));
}

compact.addEventListener("change", () => {
  for (const button of document.querySelectorAll(".group-button")) {
    setGroupSelection(button, button.dataset.selected === "true");
  }
});

function normalized(text) {
  return String(text ?? "")
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function officialUrl(path, label) {
  const link = element("a", "", label);
  const target = new URL(path);
  if (target.protocol === "https:" && target.hostname === "amondsmith.com") {
    link.href = target.href;
  }
  return link;
}

function searchInput(placeholder, label) {
  const field = element("input", "group-filter");
  field.type = "search";
  field.placeholder = placeholder;
  field.setAttribute("aria-label", label);
  return field;
}

function pageList(pages) {
  const list = element("ul", "result-list");
  for (const page of pages) {
    const item = element("li");
    item.append(officialUrl(page.url, page.label));
    list.append(item);
  }
  return list;
}

function listPages(nodes) {
  return nodes.flatMap((node) => {
    if (node.type !== "page") return listPages(node.children ?? []);
    return node.verification === unconfirmedOffice ? [] : [node];
  });
}

function createFinder({ initialMode, showModes }) {
  const container = element("div", showModes ? "finder-body" : "finder");
  const modeBar = element("div", "mode-switch");
  modeBar.setAttribute("role", "group");
  modeBar.setAttribute("aria-label", "Как найти услугу");
  const grid = element("div", "finder-grid");
  const groups = element("div", "finder-groups");
  const results = element("div", "finder-results");
  results.tabIndex = -1;
  results.setAttribute("role", "region");
  grid.append(groups, results);

  const modeButtons = new Map();
  for (const [mode, label] of [["services", "По задаче"], ["countries", "По стране"]]) {
    const button = control("mode-button", label);
    button.addEventListener("click", () => changeMode(mode));
    modeButtons.set(mode, button);
    modeBar.append(button);
  }
  if (showModes) container.append(modeBar);
  container.append(grid);

  let list;
  let filter;
  let members;
  let selected;
  let mode;
  let drilled = false;

  function setDrill(value) {
    drilled = value;
    groups.dataset.drill = String(value);
    results.dataset.drill = String(value);
  }

  function showResults(showAll = false) {
    const pages = selected?.children ?? [];
    const heading = element("h3", "", selected?.label ?? "Услуги");
    results.setAttribute("aria-label", heading.textContent);
    const back = control("back-button finder-back", mode === "countries" ? "К списку стран" : "К списку задач");
    back.addEventListener("click", () => {
      setDrill(false);
      list.querySelector('[data-selected="true"]')?.focus();
    });
    results.replaceChildren(back, heading);
    if (selected?.id === "tax") {
      results.append(element("p", "result-note", "КИК — контролируемые иностранные компании."));
    }
    results.append(pageList(showAll ? pages : pages.slice(0, entriesPerGroup)));
    if (!showAll && pages.length > entriesPerGroup) {
      const more = control("show-all text-link", `Показать все услуги (${pages.length})`);
      more.addEventListener("click", () => {
        showResults(true);
        results.querySelectorAll(".result-list a")[entriesPerGroup]?.focus();
      });
      results.append(more);
    }
    const discuss = element("a", "text-link discuss-link", "Обсудить эту задачу");
    discuss.href = "#contact";
    discuss.addEventListener("click", () => {
      setContactTopic(selected.label);
      if (siteDialog.open) {
        dialogTrigger = undefined;
        siteDialog.close();
      }
      focusContactHeading();
    });
    results.append(discuss);
  }

  function drawGroups() {
    const term = normalized(filter?.value);
    const matching = members.filter((node) => {
      const aliases = countryAliases[node.label] ?? "";
      return normalized(node.label + " " + aliases).includes(term);
    });
    list.replaceChildren();
    for (const group of matching) {
      const button = control("group-button", group.label);
      setGroupSelection(button, group === selected);
      button.addEventListener("click", () => {
        selected = group;
        for (const item of list.children) {
          setGroupSelection(item, item === button);
        }
        setDrill(true);
        showResults();
        if (compact.matches) results.focus();
      });
      list.append(button);
    }
    if (!matching.length) {
      list.append(element("p", "empty-message", "Страна не найдена. Проверьте название."));
    }
  }

  function changeMode(nextMode) {
    if (nextMode === mode) return;
    mode = nextMode;
    groups.dataset.mode = mode;
    for (const [key, button] of modeButtons) {
      button.setAttribute("aria-pressed", String(key === mode));
    }
    members = roots.get(mode).children;
    selected = mode === "countries"
      ? members.find((item) => item.label === "ОАЭ") ?? members[0]
      : members[0];
    filter = mode === "countries" ? searchInput("Название страны", "Найти страну") : null;
    list = element("div", "group-list");
    groups.replaceChildren();
    if (filter) {
      filter.addEventListener("input", drawGroups);
      groups.append(filter);
    }
    groups.append(list);
    setDrill(false);
    drawGroups();
    showResults();
  }

  changeMode(initialMode);
  return container;
}

function allSearchPages() {
  const catalogItems = menuData?.catalog_items ?? [];
  const utilities = menuData?.utilities?.children ?? [];
  const allPages = [...listPages([...roots.values(), ...utilities]), ...catalogItems];
  const unique = new Map();
  for (const page of allPages) {
    const keywords = [
      page.label,
      page.country,
      page.service_group,
      ...(page.original_labels ?? [])
    ].join(" ");
    const previous = unique.get(page.url);
    if (previous) {
      previous.keywords += ` ${normalized(keywords)}`;
    } else {
      unique.set(page.url, { page, label: normalized(page.label), keywords: normalized(keywords) });
    }
  }
  return [...unique.values()];
}

function createSearch() {
  const region = element("div", "dialog-search");
  const query = searchInput("Например, регистрация в ОАЭ", "Поиск по услугам и разделам");
  query.className = "search-field";
  query.id = "site-query";
  query.maxLength = 100;
  const label = element("label", "", "Услуга, страна или тема публикации");
  label.htmlFor = query.id;
  const status = element("p", "search-status");
  status.setAttribute("role", "status");
  const results = element("div");
  const all = allSearchPages();
  const external = officialUrl("https://amondsmith.com/search/", "Искать по всему сайту Amond & Smith");
  external.className = "text-link";
  external.hidden = true;
  region.append(label, query, status, results, external);

  function update() {
    const term = normalized(query.value);
    const tokens = term.split(" ").filter((word) => word.length > 1);
    const matches = term.length >= 2 && tokens.length
      ? all.filter((row) => tokens.every((word) => row.keywords.includes(word)))
      : [];
    matches.sort((a, b) => Number(b.label.includes(term)) - Number(a.label.includes(term))
      || Number(b.label === term) - Number(a.label === term));
    if (matches.length) {
      const limit = 12;
      results.replaceChildren(pageList(matches.slice(0, limit).map((row) => row.page)));
      status.textContent = matches.length > limit
        ? `Найдено: ${matches.length}. Показаны первые ${limit}. Уточните запрос для более точного поиска.`
        : `Найдено: ${matches.length}.`;
    } else {
      results.replaceChildren();
      status.textContent = term.length >= 2
        ? "В навигации и выбранных материалах ничего не найдено."
        : "Введите хотя бы два символа.";
    }
    const url = new URL("https://amondsmith.com/search/");
    url.searchParams.set("q", query.value.trim());
    external.href = url.href;
    external.hidden = term.length < 2;
  }

  query.addEventListener("input", update);
  update();
  return region;
}

function renderDialog(view, returnToMenu = false) {
  dialogBack.hidden = !returnToMenu;
  dialogContent.replaceChildren();
  if (view === "menu") {
    dialogTitle.textContent = "Меню";
    const list = element("ul", "menu-roots");
    for (const root of roots.values()) {
      const item = element("li");
      const button = control("", root.label);
      button.addEventListener("click", () => renderDialog(root.id, true));
      item.append(button);
      list.append(item);
    }
    const english = menuData?.utilities?.children.find((node) => node.label === "English");
    if (english) {
      const item = element("li");
      const link = officialUrl(english.url, english.label);
      link.lang = "en";
      item.append(link);
      list.append(item);
    }
    if (!roots.size) {
      const item = element("li");
      item.append(officialUrl("https://amondsmith.com/sitemap/", "Карта сайта Amond & Smith"));
      list.append(item);
    }
    dialogContent.append(list);
  } else if (view === "search") {
    dialogTitle.textContent = "Поиск";
    dialogContent.append(createSearch());
  } else {
    const root = roots.get(view);
    dialogTitle.textContent = root?.label ?? "Разделы сайта";
    if (!root) {
      dialogContent.append(officialUrl("https://amondsmith.com/sitemap/", "Карта сайта Amond & Smith"));
    } else if (view === "services" || view === "countries") {
      dialogContent.append(createFinder({ initialMode: view, showModes: false }));
    } else {
      dialogContent.append(pageList(listPages(root.children)));
    }
  }

  if (siteDialog.open) {
    const focusTarget = dialogContent.querySelector('input, button, a') ?? dialogBack;
    focusTarget.focus();
  }
}

if (siteDialog) {
  for (const opener of document.querySelectorAll("[data-open]")) {
    opener.addEventListener("click", () => {
      dialogTrigger = opener;
      renderDialog(opener.dataset.open);
      siteDialog.showModal();
      const focusTarget = dialogContent.querySelector('input, button, a') ?? document.querySelector("#dialog-close");
      focusTarget.focus();
    });
  }

  dialogBack.addEventListener("click", () => renderDialog("menu"));
  document.querySelector("#dialog-close").addEventListener("click", () => siteDialog.close());
  siteDialog.addEventListener("click", (event) => {
    if (event.target === siteDialog) siteDialog.close();
  });
  siteDialog.addEventListener("close", () => dialogTrigger?.focus());
}

const finder = document.querySelector("#homepage-finder");
if (finder) {
  if (roots.has("services") && roots.has("countries")) {
    finder.append(createFinder({ initialMode: "services", showModes: true }));
  } else {
    const message = element("p", "empty-message");
    message.append(officialUrl("https://amondsmith.com/sitemap/", "Открыть карту сайта Amond & Smith"));
    finder.append(message);
  }
}

const demoForm = document.querySelector("#demo-form");
const contactName = document.querySelector("#contact-name");
const nameError = document.querySelector("#name-error");
const contactField = document.querySelector("#contact-value");
const contactLabel = document.querySelector("#contact-label");
const contactStatus = document.querySelector("#form-status");
const contactError = document.querySelector("#contact-error");
const contactTopic = document.querySelector("#contact-topic");
const contactTopicLabel = document.querySelector("#contact-topic-label");

function setContactTopic(topic) {
  contactTopicLabel.textContent = topic;
  contactTopic.hidden = !topic;
  contactStatus.textContent = "";
}

function focusContactHeading() {
  requestAnimationFrame(() => {
    document.querySelector("#contact-title").focus({ preventScroll: true });
  });
}

for (const link of document.querySelectorAll("[data-contact-topic]")) {
  link.addEventListener("click", () => {
    setContactTopic(link.dataset.contactTopic);
    focusContactHeading();
  });
}

document.querySelector("#clear-contact-topic").addEventListener("click", () => {
  setContactTopic("");
  contactField.focus();
});

function phoneSelected() {
  return demoForm.elements.channel.value !== "email";
}

function clearContactError() {
  contactField.setCustomValidity("");
  contactField.removeAttribute("aria-invalid");
  contactError.textContent = "";
}

function syncContactChannel() {
  const phone = phoneSelected();
  contactField.type = phone ? "tel" : "email";
  contactField.placeholder = phone ? "+7 000 000-00-00" : "name@example.com";
  contactField.value = "";
  clearContactError();
  contactLabel.textContent = phone ? "Телефон *" : "Электронная почта *";
  contactStatus.textContent = "";
}

demoForm.addEventListener("change", (event) => {
  if (!contactName && event.target.name === "channel") syncContactChannel();
});
demoForm.addEventListener("input", (event) => {
  if (event.target === contactName) {
    contactName.removeAttribute("aria-invalid");
    nameError.textContent = "";
  }
  clearContactError();
  contactStatus.textContent = "";
});
contactName?.addEventListener("invalid", () => {
  contactName.setAttribute("aria-invalid", "true");
  nameError.textContent = "Укажите имя.";
});
contactField.addEventListener("invalid", () => {
  contactField.setAttribute("aria-invalid", "true");
  if (contactField.validity.valueMissing) {
    contactError.textContent = phoneSelected() ? "Укажите номер телефона." : "Укажите адрес электронной почты.";
  } else {
    contactError.textContent = phoneSelected()
      ? "Введите номер телефона от 7 до 15 цифр."
      : "Проверьте адрес электронной почты, например name@example.com.";
  }
});
demoForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (phoneSelected()) {
    const digits = contactField.value.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15 || /[^\d+()\s.-]/.test(contactField.value)) {
      contactField.setCustomValidity("Введите номер телефона от 7 до 15 цифр.");
      contactField.reportValidity();
      return;
    }
  }
  demoForm.reset();
  if (contactName) clearContactError();
  else syncContactChannel();
  setContactTopic("");
  contactStatus.textContent = "Поля заполнены. В этом прототипе заявка не отправляется.";
});
