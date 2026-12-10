{
  const { rows, date, xmlPages, htmlPages, navPages } = window.AMOND_PUBLIC_MAP;
  const format = new Intl.NumberFormat('ru');
  const lookup = document.querySelector('#map-query');
  const group = document.querySelector('#map-group');
  const source = document.querySelector('#map-source');
  const list = document.querySelector('#map-results');
  const count = document.querySelector('#map-count');
  const more = document.querySelector('#map-more');
  const pageSize = 35;
  const groups = new Map();
  let limit = pageSize;
  let matches = rows;

  function normalized(value) {
    return value.toLocaleLowerCase('ru').replace(/ё/g, 'е');
  }

  function siteAddress(path) {
    try { return decodeURI(path); } catch { return path; }
  }

  const indexed = rows.map(([path, title, section, origins]) => ({
    path, title, section, origins,
    label: siteAddress(path),
    keywords: normalized([title, siteAddress(path), section].join(' ')),
  }));
  for (const { section } of indexed) groups.set(section, (groups.get(section) || 0) + 1);
  for (const [section, quantity] of [...groups].sort(([a], [b]) => a.localeCompare(b, 'ru'))) {
    group.add(new Option(section + ' · ' + format.format(quantity), section));
  }
  document.querySelector('#map-summary').textContent = `${format.format(rows.length)} адресов · XML ${format.format(xmlPages)} · HTML-карта ${htmlPages} · меню главной ${navPages}. Сверено ${date}.`;

  function resultRow({ path, title, section, origins, label }) {
    const row = document.createElement('li');
    const details = document.createElement('div');
    const route = document.createElement('a');
    route.href = new URL(path, 'https://amondsmith.com').href;
    route.textContent = title || label;
    details.append(route);
    if (title) {
      const address = document.createElement('span');
      address.className = 'address';
      address.textContent = label;
      details.append(address);
    }
    const meta = document.createElement('span');
    meta.className = 'map-source';
    const tags = [[4, 'Меню'], [2, 'HTML-карта'], [1, 'XML']].filter(([mask]) => origins & mask).map(([, text]) => text);
    meta.textContent = section + ' · ' + (tags.length ? tags.join(', ') : 'Сохранённая главная');
    row.append(details, meta);
    return row;
  }

  function render() {
    list.replaceChildren(...matches.slice(0, limit).map(resultRow));
    more.hidden = limit >= matches.length;
    count.textContent = matches.length ? `Показано ${format.format(Math.min(limit, matches.length))} из ${format.format(matches.length)}` : 'Адресов по этим условиям нет.';
  }

  function filter() {
    const terms = normalized(lookup.value).trim().split(/\s+/).filter(Boolean);
    const bySource = source.value;
    limit = pageSize;
    matches = indexed.filter(row => (!group.value || group.value === row.section) &&
      (!bySource || (bySource === 'xml-only' ? row.origins === 1 : row.origins & Number(bySource))) &&
      terms.every(term => row.keywords.includes(term)));
    if (terms.length) matches.sort((a, b) => Number(Boolean(b.title)) - Number(Boolean(a.title)));
    render();
  }

  lookup.addEventListener('input', filter);
  group.addEventListener('change', filter);
  source.addEventListener('change', filter);
  more.addEventListener('click', () => {
    const previous = list.children.length;
    limit += pageSize;
    render();
    list.children[previous]?.querySelector('a').focus();
  });
  filter();
}
