"use strict";

{
  const demo = document.querySelector('#menu-demo');
  const content = document.querySelector('#menu-content');
  const panel = document.querySelector('#menu-panel');
  const closed = document.querySelector('#menu-closed');
  const back = document.querySelector('#menu-back');
  const backLabel = document.querySelector('#back-label');
  const rootButtons = [...document.querySelectorAll('[data-root]')];
  const sectionButtons = [...document.querySelectorAll('[data-menu-open]')];
  const searchButton = demo.querySelector('[data-root="search"]');
  const mobileSearch = demo.querySelector('[data-menu-search]');
  const contactWorld = document.getElementById('contact-world-art');
  const mobileToggle = demo.querySelector('.header-toggle');
  const languageSwitch = demo.querySelector('.prototype-language');
  const mobileScroll = panel.querySelector('.menu-scroll');
  const mobileBackground = mobileSearch
    ? [document.querySelector('main'), document.querySelector('.skip-link')].filter(Boolean)
    : [];
  const narrow = matchMedia('(max-width: 780px)');
  const site = 'https://amondsmith.com';
  const locale = window.AmondLocale;
  const translate = locale?.translate ?? (text => text);
  const homeTree = window.AMONDSMITH_MENU;
  const { titles, services, simple, extra, aliases, searchMaterials } = AmondMenuPrototype;
  const roots = ['services', 'countries', 'about', 'materials', 'contacts'];
  const groupedRoots = new Set(['services', 'countries']);
  const countries = homeTree.top_level.find(root => root.id === 'countries').children;
  const recommended = ['ОАЭ', 'Кипр', 'Гонконг'];
  const selected = { services: services[0].id, countries: 'country:ОАЭ' };
  const curated = new Map(services.flatMap(service => service.groups.flatMap(([, items]) => items.map(([label, path]) => [site + path, label]))));
  const countryCategories = new Map([
    ['Регистрация и сопровождение компаний', 'Компании и офисы'],
    ['Банки и платёжные системы', 'Счета и платежи'],
    ['Налоги, КИК и валютный контроль', 'Налоги и КИК'],
    ['Отчётность и аудит', 'Учёт и отчётность'],
    ['Релокация, ВНЖ и визы', 'Релокация и ВНЖ'],
    ['Юридическое сопровождение', 'Право и документы'],
  ]);
  let section = null;
  let detail = false;
  let opener = null;
  let countryQuery = '';
  let searchQuery = '';
  let searchOrigin;
  let closeTimer;
  let mobileCloseTimer;
  let tourSnapshot;
  document.addEventListener('amond-menu-tour', event => {
    const state = event.detail;
    cancelDelayedClose();
    if (state.end) {
      demo.removeAttribute('data-tour');
      if (!tourSnapshot) return;
      ({ section, detail, countryQuery, searchQuery } = tourSnapshot);
      Object.assign(selected, tourSnapshot.selected);
      tourSnapshot = undefined;
      render();
      return;
    }
    if (!tourSnapshot) tourSnapshot = { section, detail, countryQuery, searchQuery, selected: { ...selected } };
    demo.setAttribute('data-tour', '');
    section = state.root;
    detail = Boolean(state.detail);
    countryQuery = state.countryQuery || '';
    searchQuery = state.query || '';
    if (state.branch) selected[state.root] = state.branch;
    render();
  });
  const pointerTolerance = 16;
  const closeDelay = 250;

  function node(tag, className = '', value = '') {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value) {
      const label = translate(value);
      element.textContent = locale?.typeset(label) ?? label;
    }
    return element;
  }

  function button(label, className, action) {
    const element = node('button', className, label);
    element.type = 'button';
    element.addEventListener('click', action);
    return element;
  }

  function link(label, path, className = 'destination') {
    const element = node('a', className, label);
    element.href = new URL(path, site).href;
    return element;
  }

  function heading(title, summary = '') {
    const intro = node('div', 'menu-intro');
    if (narrow.matches) intro.append(node('h2', '', title));
    if (summary) intro.append(node('p', '', summary));
    return intro;
  }

  function showGroups(groups, headingTag = 'h2') {
    const grid = node('div', 'target-groups');
    for (const [label, items] of groups) {
      const group = node('section', 'target-group');
      if (label) group.append(node(headingTag, '', label));
      const list = node('ul', 'target-links');
      for (const [title, url] of items) {
        const row = node('li');
        const destination = link(title, url);
        if (mobileSearch && url.startsWith('/contacts/')) {
          const city = new URL(url, site).searchParams.get('city');
          if (city) destination.dataset.contactArt = city;
          else if (contactWorld) destination.append(contactWorld.content.cloneNode(true));
        }
        row.append(destination);
        list.append(row);
      }
      group.append(list);
      grid.append(group);
    }
    return grid;
  }

  function countryPageLabel(page, country) {
    if (curated.has(page.url)) return curated.get(page.url);
    if (page.label === country.label && new URL(page.url).pathname.startsWith('/banks/')) {
      return 'Регистрация компании';
    }
    return window.AmondLocale?.countryRoute(page.label, country.label) ?? page.label;
  }

  function showCountry(country, target) {
    const buckets = new Map();
    const overview = country.children.find(page => page.url === site + '/pages/uslugi-v-oae/');
    for (const page of country.children) {
      if (page === overview) continue;
      const name = countryCategories.get(page.service_group) || 'Справочные материалы';
      if (!buckets.has(name)) buckets.set(name, []);
      buckets.get(name).push([countryPageLabel(page, country), page.url]);
    }
    for (const [name, page] of extra[country.label] || []) {
      if (!buckets.has(name)) buckets.set(name, []);
      buckets.get(name).push(page);
    }
    const order = [...countryCategories.values(), 'Справочные материалы'];
    const groups = order.filter(name => buckets.has(name)).map(name => [name, buckets.get(name)]);
    target.setAttribute('aria-label', translate('Услуги · ' + country.label));
    target.replaceChildren();
    if (narrow.matches) target.append(heading(country.label));
    if (overview) target.append(link('Все услуги в ОАЭ', overview.url, 'menu-jump country-overview'));
    target.append(showGroups(groups, narrow.matches ? 'h3' : 'h2'));
  }

  function showService(service, target) {
    target.setAttribute('aria-label', translate(service.title));
    target.replaceChildren();
    if (narrow.matches || service.summary) target.append(heading(service.title, service.summary));
    target.append(showGroups(service.groups, narrow.matches ? 'h3' : 'h2'));
    if (['registration', 'banking', 'accounting', 'relocation'].includes(service.id)) {
      const route = button('Посмотреть услуги по странам', 'menu-jump', () => open('countries', opener));
      target.append(route);
    }
  }

  function plainSection(root) {
    const target = node('nav', 'target-pane simple-pane');
    target.tabIndex = -1;
    if (root === 'contacts') target.classList.add('contacts-pane');
    target.setAttribute('aria-label', translate(titles[root]));
    target.append(showGroups(simple[root]));
    return target;
  }

  function selectBranch(currentRoot, id, container, target, keyboard) {
    const changed = selected[currentRoot] !== id;
    selected[currentRoot] = id;
    if (narrow.matches) {
      detail = true;
      render();
      focusPanelStart();
      return;
    }
    if (changed) {
      for (const element of container.querySelectorAll('[data-branch]')) {
        element.setAttribute('aria-current', String(element.dataset.branch === id));
      }
      displayBranch(currentRoot, target);
      target.scrollTop = 0;
    }
    if (keyboard) target.focus();
  }

  function branchList(items, currentRoot, container, target) {
    const list = node('ul', 'branch-list');
    for (const item of items) {
      const row = node('li');
      const control = button(item.navLabel || item.title || item.label, 'branch-choice', event => selectBranch(currentRoot, item.id, container, target, event.detail === 0));
      control.dataset.branch = item.id;
      control.setAttribute('aria-controls', 'branch-destinations');
      control.setAttribute('aria-current', String(selected[currentRoot] === item.id && !narrow.matches));
      row.append(control);
      list.append(row);
    }
    return list;
  }

  function normalized(value) {
    return value.toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }

  function countryAliases(label) {
    return aliases[label] || '';
  }

  function countryRail(rail, target) {
    const label = node('label', 'field-label', 'Найти страну');
    label.htmlFor = 'country-lookup';
    const field = node('input', 'menu-field');
    field.type = 'search';
    field.id = 'country-lookup';
    field.placeholder = translate('Например, Кипр');
    field.autocomplete = 'off';
    field.value = countryQuery;
    const listArea = node('div', 'country-options');

    function updateOptions() {
      const query = normalized(countryQuery);
      listArea.replaceChildren();
      if (query) {
        const matches = countries.filter(country => normalized([country.label, translate(country.label), countryAliases(country.label)].join(' ')).includes(query));
        listArea.append(matches.length ? branchList(matches, 'countries', listArea, target) : node('p', 'no-results', 'Страна не найдена. Попробуйте другое написание.'));
        return;
      }
      listArea.append(node('p', 'rail-label', 'Быстрый доступ'), branchList(recommended.map(label => countries.find(country => country.label === label)), 'countries', listArea, target));
      const remaining = countries.filter(country => !recommended.includes(country.label));
      if (locale?.english) remaining.sort((a, b) => translate(a.label).localeCompare(translate(b.label), 'en'));
      listArea.append(node('p', 'rail-label', 'Остальные страны по алфавиту'), branchList(remaining, 'countries', listArea, target));
    }

    field.addEventListener('input', () => {
      countryQuery = field.value;
      updateOptions();
      updateControls();
    });
    updateOptions();
    rail.append(label, field, listArea);
  }

  function displayBranch(root, target) {
    if (root === 'countries') {
      showCountry(countries.find(country => country.id === selected.countries), target);
    } else {
      showService(services.find(service => service.id === selected.services), target);
    }
  }

  function groupedSection(root) {
    const layout = node('div', 'menu-layout');
    const rail = node('nav', 'branch-rail');
    const target = node('nav', 'target-pane');
    target.id = 'branch-destinations';
    target.tabIndex = -1;
    rail.tabIndex = -1;
    rail.setAttribute('aria-label', translate(titles[root]));
    if (narrow.matches && detail) {
      layout.append(target);
      displayBranch(root, target);
      return layout;
    }
    if (root === 'countries') {
      countryRail(rail, target);
    } else {
      rail.append(branchList(services, 'services', rail, target));
    }
    layout.append(rail, target);
    target.hidden = narrow.matches;
    if (!target.hidden) displayBranch(root, target);
    return layout;
  }

  const commonWords = new Set(['в', 'по', 'на', 'и', 'для', 'о', 'во', 'об', 'с', 'к', 'ли', 'как', 'a', 'an', 'the', 'in', 'of', 'and', 'to', 'for']);
  const keyWords = [
    [/^(счет|расчет)/, 'счет'], [/^откры/, 'откры'], [/^зарегистр|^регистрац/, 'регистрац'],
    [/^отчет/, 'отчет'], [/^дуба|^эмират|^uae|^dubai/, 'оаэ'],
    [/^внж$/, 'внж'], [/^(ит|it)$/, 'ит'], [/^ип$|^ip$/, 'интеллектуальн'], [/^кипр|^cyprus/, 'кипр'],
    [/^гонконг|^hongkong/, 'гонконг'], [/^кыргыз|^киргиз/, 'киргиз'],
  ];

  function terms(text) {
    return normalized(text).replace(/вид[аеу]? на жительство/g, 'внж').split(' ').filter(term => term && !commonWords.has(term)).map(term => {
      const key = keyWords.find(([pattern]) => pattern.test(term));
      return key ? key[1] : term;
    });
  }

  function searchIndex() {
    const entries = new Map();
    const sectionNames = new Set(['полезные материалы', 'мероприятия', 'пресса', 'радио', 'телевидение']);
    function add(label, path, context, keywords = '', priority = 1) {
      const target = new URL(path, site);
      const url = target.href;
      if (!label || url.includes('/upload/') || url.includes('?city=spb') || url.includes('?city=kiev')) return;
      if (target.pathname.split('/').filter(Boolean).length > 2 && sectionNames.has(normalized(label))) return;
      const previous = entries.get(url);
      if (!previous || priority > previous.priority) {
        entries.set(url, { label, url, context, priority, keywords: [label, context, keywords, previous?.keywords].filter(Boolean).join(' ') });
      } else {
        previous.keywords += ' ' + [label, context, keywords].join(' ');
      }
    }
    services.forEach(service => service.groups.forEach(([category, items]) => {
      items.forEach(([label, path]) => add(label, path, 'Услуги · ' + service.title, category, 4));
    }));
    Object.entries(simple).forEach(([root, groups]) => groups.forEach(([, items]) => items.forEach(([label, path]) => add(label, path, titles[root], '', 4))));
    for (const country of countries) {
      for (const page of country.children) {
        const countryTerms = countryAliases(country.label);
        const taskTerms = new URL(page.url).pathname.startsWith('/banks/') ? 'регистрация открыть компанию' : '';
        let label = countryPageLabel(page, country);
        if (label === 'Регистрация компании') label = country.label + ' — регистрация компании';
        add(label, page.url, 'Страны · ' + country.label, [countryTerms, taskTerms, page.service_group, page.label].join(' '), 3);
      }
    }
    homeTree.top_level.find(root => root.id === 'services').children.forEach(group => {
      group.children.forEach(page => add(page.label, page.url, 'Услуги · ' + group.label, page.original_labels.join(' '), 2));
    });
    searchMaterials.forEach(([label, path]) => add(label, path, 'Материалы', '', 3));
    homeTree.catalog_items.forEach(page => add(page.label, page.url, 'Материалы', page.original_labels.join(' '), 2));
    homeTree.utilities.children.forEach(page => add(page.label, page.url, 'Справка', '', 3));
    for (const [path, title, group] of window.AMOND_PUBLIC_MAP.rows) add(title, path, group);
    return [...entries.values()].map(entry => {
      const label = translate(entry.label);
      const context = translate(entry.context);
      return { ...entry, label, context, words: new Set(terms([entry.keywords, label, context].join(' '))), titleWords: new Set(terms(label)) };
    });
  }

  let searchable = searchIndex();

  function containsTerm(words, term) {
    if (words.has(term)) return true;
    if (term.length < 5) return false;
    const prefix = term.slice(0, -1);
    return [...words].some(word => word.startsWith(prefix));
  }

  function searchPane() {
    const area = node('section', 'search-pane');
    const field = node('input', 'menu-field search-field');
    field.type = 'search';
    field.id = 'menu-lookup';
    field.setAttribute('aria-label', translate('Услуга, страна или материал'));
    field.autocomplete = 'off';
    field.placeholder = translate('Услуга, страна или материал');
    field.value = searchQuery;
    const body = node('div', 'search-body');
    const status = node('p', 'search-status');
    status.setAttribute('role', 'status');
    const examples = node('div', 'search-examples');
    const results = node('ul', 'search-results');
    const fallback = link('Искать по всему сайту', '/search/', 'menu-jump search-fallback');
    let limit = 10;
    const more = button('Показать ещё', 'study-button', () => {
      const previous = results.children.length;
      limit += 10;
      updateResults();
      results.children[previous]?.querySelector('a').focus();
    });
    for (const example of ['Счёт в ОАЭ', 'КИК', 'Отчётность на Кипре']) {
      examples.append(button(example, 'search-chip', () => {
        field.value = translate(example);
        field.focus();
        updateResults();
      }));
    }

    function updateResults() {
      searchQuery = field.value;
      const query = searchQuery.trim();
      const queryTerms = terms(query);
      examples.hidden = Boolean(query);
      fallback.hidden = !query;
      const destination = new URL('/search/', site);
      destination.searchParams.set('q', query);
      fallback.href = destination.href;
      results.replaceChildren();
      more.hidden = true;
      status.textContent = '';
      if (!query) return;
      const matches = queryTerms.length ? searchable.filter(entry => queryTerms.every(term => containsTerm(entry.words, term))) : [];
      const score = entry => 3 * entry.priority + 6 * queryTerms.filter(term => containsTerm(entry.titleWords, term)).length;
      matches.sort((a, b) => score(b) - score(a) || a.label.localeCompare(b.label, locale?.english ? 'en' : 'ru'));
      status.textContent = matches.length ? (locale?.english ? 'Results: ' : 'Найдено: ') + matches.length : translate('Совпадений нет. Попробуйте другой запрос или поиск по всему сайту.');
      for (const result of matches.slice(0, limit)) {
        const item = node('li');
        const route = link(result.label, result.url, 'search-result');
        route.append(node('span', 'search-context', result.context));
        item.append(route);
        results.append(item);
      }
      more.hidden = matches.length <= limit;
    }
    field.addEventListener('input', () => {
      limit = 10;
      updateResults();
      body.scrollTop = 0;
    });
    body.append(examples, status, results, more, fallback);
    area.append(field, body);
    updateResults();
    return area;
  }

  function mainPane() {
    const nav = node('nav', 'mobile-root');
    nav.tabIndex = -1;
    nav.setAttribute('aria-label', translate('Разделы сайта'));
    const list = node('ul', 'branch-list');
    for (const root of roots) {
      const row = node('li');
      row.append(button(root === 'countries' ? 'Страны' : titles[root], 'branch-choice', () => open(root, opener)));
      list.append(row);
    }
    if (usesMobileMenu()) {
      for (const destination of panel.querySelectorAll('.study-utilities a')) {
        const row = node('li');
        const route = destination.cloneNode(true);
        route.classList.add('branch-choice');
        row.append(route);
        list.append(row);
      }
    }
    nav.append(list);
    return nav;
  }

  function focusPanelStart() {
    content.querySelector('[tabindex="-1"], #menu-lookup')?.focus({ preventScroll: !narrow.matches || usesMobileMenu() });
  }

  function open(root, trigger) {
    cancelDelayedClose();
    opener = trigger;
    section = root === 'main' && !narrow.matches ? 'services' : root;
    detail = false;
    render();
    focusPanelStart();
  }

  function close(restoreFocus = true) {
    if (restoreFocus && section && usesMobileMenu() && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (mobileCloseTimer !== undefined) return;
      panel.dataset.closing = '';
      delete demo.dataset.headerOpen;
      panel.inert = true;
      mobileSearch.inert = true;
      languageSwitch.inert = true;
      mobileToggle.focus({ preventScroll: true });
      mobileCloseTimer = setTimeout(() => finishClose(true), 310);
      return;
    }
    finishClose(restoreFocus);
  }

  function finishClose(restoreFocus) {
    clearTimeout(mobileCloseTimer);
    mobileCloseTimer = undefined;
    delete panel.dataset.closing;
    panel.inert = false;
    if (mobileSearch) {
      mobileSearch.inert = false;
      languageSwitch.inert = false;
    }
    cancelDelayedClose();
    section = null;
    countryQuery = '';
    searchQuery = '';
    searchOrigin = undefined;
    render();
    if (!restoreFocus) return;
    const fallback = narrow.matches ? demo.querySelector('.header-toggle') : closed?.querySelector('button') ?? searchButton;
    const focusTarget = opener?.getClientRects().length ? opener : fallback;
    focusTarget.focus({ preventScroll: demo.contains(focusTarget) });
  }

  function isSearchActive() {
    return section === 'search' || (section === 'countries' && countryQuery.length > 0);
  }

  function usesMobileMenu() {
    return Boolean(mobileSearch && narrow.matches);
  }

  function cancelDelayedClose() {
    clearTimeout(closeTimer);
    closeTimer = undefined;
  }

  function scheduleClose(event) {
    if (tourSnapshot) return;
    if (event.pointerType !== 'mouse' || !section || usesMobileMenu() || isSearchActive() || closeTimer !== undefined) return;
    closeTimer = setTimeout(() => {
      close(panel.contains(document.activeElement));
    }, closeDelay);
  }

  function updateControls() {
    const searching = isSearchActive();
    if (searching) cancelDelayedClose();
    const fullscreen = usesMobileMenu();
    back.hidden = !section || !narrow.matches || section === 'main' || (!fullscreen && searching && !detail);
    backLabel.textContent = translate(fullscreen ? 'Назад' : detail ? (section === 'countries' ? 'Все страны' : 'Все практики') : 'Главное меню');
    const closeLabel = section === 'countries' ? 'Закрыть поиск по странам' : 'Закрыть поиск';
    searchButton.setAttribute('aria-label', translate(searching ? closeLabel : 'Поиск'));
    mobileSearch?.setAttribute('aria-expanded', String(section === 'search'));
    if (mobileSearch) {
      mobileSearch.setAttribute('aria-label', translate('Поиск'));
      mobileToggle.setAttribute('aria-label', translate(fullscreen && section ? 'Закрыть меню' : 'Меню'));
    }
    for (const control of rootButtons) {
      control.disabled = searching && control !== searchButton && !(fullscreen && control === mobileToggle);
      const active = control.dataset.root === section ||
        (control === searchButton && searching) ||
        (narrow.matches && section && control === mobileToggle && (fullscreen || section !== 'search'));
      control.setAttribute('aria-expanded', String(Boolean(active)));
    }
    for (const control of sectionButtons) {
      control.setAttribute('aria-expanded', String(control.dataset.menuOpen === section));
    }
  }

  function render(resetScroll = true) {
    panel.hidden = !section;
    if (mobileSearch) {
      const modal = Boolean(section && usesMobileMenu());
      document.body.classList.toggle('mobile-menu-open', modal);
      demo.toggleAttribute('data-header-open', modal && mobileCloseTimer === undefined);
      for (const element of mobileBackground) element.inert = modal;
      if (modal) {
        demo.setAttribute('role', 'dialog');
        demo.setAttribute('aria-modal', 'true');
        demo.setAttribute('aria-label', translate('Меню сайта'));
        if (resetScroll) mobileScroll.scrollTop = 0;
      } else {
        demo.removeAttribute('role');
        demo.removeAttribute('aria-modal');
        demo.removeAttribute('aria-label');
      }
    }
    if (closed) closed.hidden = Boolean(section);
    content.dataset.section = section || '';
    updateControls();
    if (!section) return;
    if (section === 'search') content.replaceChildren(searchPane());
    else if (section === 'main') content.replaceChildren(mainPane());
    else if (groupedRoots.has(section)) content.replaceChildren(groupedSection(section));
    else content.replaceChildren(plainSection(section));
  }

  for (const trigger of rootButtons) {
    trigger.addEventListener('click', () => {
      if (trigger.getAttribute('aria-expanded') === 'true') close();
      else open(trigger.dataset.root, trigger);
    });
  }
  for (const trigger of sectionButtons) {
    trigger.addEventListener('click', () => {
      demo.scrollIntoView({ block: 'start', behavior: 'instant' });
      open(trigger.dataset.menuOpen, trigger);
    });
  }
  demo.addEventListener('click', event => {
    if (!section) return;
    if (event.target.closest('.demo-brand')) close(usesMobileMenu());
    else if (event.target.closest('.header-cta')) close(false);
  });

  document.addEventListener('amond-language-change', () => {
    cancelDelayedClose();
    searchable = searchIndex();
    const activeField = document.activeElement?.matches('#menu-lookup, #country-lookup')
      ? document.activeElement.id
      : null;
    const scrollTop = mobileScroll?.scrollTop;
    render(false);
    if (scrollTop) mobileScroll.scrollTop = scrollTop;
    if (activeField) document.getElementById(activeField)?.focus({ preventScroll: true });
  });

  function isNear(element, event) {
    const { left, right, top, bottom } = element.getBoundingClientRect();
    return event.clientX >= left - pointerTolerance && event.clientX <= right + pointerTolerance &&
      event.clientY >= top - pointerTolerance && event.clientY <= bottom + pointerTolerance;
  }

  document.addEventListener('pointermove', event => {
    if (tourSnapshot) return;
    if (event.pointerType !== 'mouse' || !section || isSearchActive()) return;
    if (demo.contains(event.target) || isNear(demo, event) || isNear(panel, event)) cancelDelayedClose();
    else scheduleClose(event);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', scheduleClose);
  document.addEventListener('pointerdown', event => {
    if (tourSnapshot) return;
    if (section && !demo.contains(event.target)) close(false);
  });
  function stepBack() {
    if (usesMobileMenu() && section === 'search') {
      section = searchOrigin?.section || 'main';
      detail = searchOrigin?.detail || false;
      searchOrigin = undefined;
      searchQuery = '';
      render();
      focusPanelStart();
      return;
    }
    if (detail) {
      detail = false;
      render();
      const choice = [...content.querySelectorAll('[data-branch]')].find(element => element.dataset.branch === selected[section]);
      if (choice) choice.focus();
      else focusPanelStart();
    } else {
      if (usesMobileMenu() && section === 'countries') countryQuery = '';
      open('main', opener);
    }
  }
  back.addEventListener('click', stepBack);
  if (mobileSearch) {
    for (const control of panel.querySelectorAll('[data-menu-close]')) {
      control.addEventListener('click', () => close());
    }
    mobileSearch.addEventListener('click', () => {
      if (section === 'search') {
        focusPanelStart();
        return;
      }
      searchOrigin = { section, detail };
      open('search', opener);
    });
  }
  document.addEventListener('keydown', event => {
    if (tourSnapshot) return;
    if (event.key === 'Escape' && section) {
      event.preventDefault();
      if (usesMobileMenu() || !isSearchActive()) close();
    }
    if (event.key === 'Tab' && section && usesMobileMenu()) {
      if (mobileCloseTimer !== undefined) {
        event.preventDefault();
        return;
      }
      const controls = [...demo.querySelectorAll('button:enabled, a[href], input:enabled')]
        .filter(control => control.getClientRects().length && getComputedStyle(control).visibility === 'visible');
      const first = controls[0];
      const last = controls.at(-1);
      const end = event.shiftKey ? first : last;
      if (document.activeElement === end) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
  });
  narrow.addEventListener('change', () => {
    if (mobileCloseTimer !== undefined) finishClose(true);
    const hadPanelFocus = panel.contains(document.activeElement);
    if (section === 'main' && !narrow.matches) section = 'services';
    render();
    if (hadPanelFocus) focusPanelStart();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) close(false);
  });
  render();
}
