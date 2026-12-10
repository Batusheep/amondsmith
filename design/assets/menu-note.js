"use strict";
{
  const dialog = document.querySelector('#menu-tour');
  const help = document.querySelector('.menu-help');
  const card = dialog.querySelector('.tour-card');
  const back = dialog.querySelector('.tour-back');
  const next = dialog.querySelector('.tour-next');
  const title = document.querySelector('#tour-title');
  const copy = document.querySelector('#tour-copy');
  const progress = document.querySelector('#tour-progress');
  const narrow = () => matchMedia('(max-width: 780px)').matches;
  const registration = '.target-pane a[href$="/banks/registratsiya-kompanii-v-oae/"]';
  const steps = [
    {root: null, target: '.demo-header', title: 'Начните с задачи или страны', text: 'Раньше услуги и юрисдикции стояли в одном списке. Теперь у них два отдельных входа: «Услуги» — если знаете задачу, «Страны» — если уже выбрали, где вести бизнес. Сейчас покажем оба пути на одном примере.'},
    {root: 'services', branch: 'registration', target: '.branch-list', title: 'Услуги собраны в восемь направлений', text: 'Регистрация, счета, налоги, отчётность, релокация, право, частный капитал и ИТ-бизнес. Выберите направление — внутри будут конкретные услуги. На компьютере они видны рядом; на телефоне открываются следующим уровнем.'},
    {root: 'services', branch: 'registration', detail: true, target: registration, title: 'Первый путь: от задачи к услуге', text: 'Услуги → Регистрация и сопровождение → Регистрация компании в ОАЭ. Мы открыли направление и выделили целевую ссылку. Она ведёт на существующую страницу услуги.'},
    {root: 'countries', target: '#country-lookup', title: 'Второй путь начинается со страны', text: 'Здесь можно выбрать знакомую юрисдикцию. ОАЭ, Кипр и Гонконг вынесены в быстрый доступ. Поиск страны фильтрует список; на телефоне при возврате из услуг введённый фильтр сохраняется.'},
    {root: 'countries', branch: 'country:ОАЭ', detail: true, target: registration, title: 'Два маршрута — одна страница', text: 'Страны → ОАЭ → Регистрация компании в ОАЭ. Это тот же адрес, который мы показали в «Услугах». Посетитель выбирает удобную отправную точку, а описание услуги не дублируется.'},
    {root: 'search', query: 'открыть счёт дубай', target: '.search-body', title: 'Можно сразу задать вопрос поиску', text: 'Мы ввели «открыть счёт дубай». Поиск сопоставляет запрос с названиями из меню, реестра страниц и выбранных материалов. Контекст помогает различать результаты. Ссылка «Искать по всему сайту» передаёт запрос поисковику действующего сайта.'},
    {root: 'materials', target: '.target-pane', title: 'Короткие разделы открываются сразу', text: '«О компании», «Материалы» и «Контакты» не требуют выбора направления. Статьи, новости и мероприятия доступны через каталоги и поиск: меню не разрастается до списка всех публикаций. Стоимость, частые вопросы и карта сайта вынесены в справочные ссылки.'},
    {root: 'contacts', target: '.target-pane', title: 'Дальше можно пользоваться самостоятельно', text: 'Открывайте разделы нажатием, возвращайтесь кнопкой «Назад» на телефоне. Escape или клик снаружи закрывает меню. Эти маршруты проверены в прототипе; удобство для реальных посетителей ещё предстоит проверить. Нажмите «Завершить» — вернём меню к состоянию до справки.'}
  ];
  let index = 0;
  let activeTarget;
  let frame;
  let scrollBefore = 0;
  function updateSpot() {
    if (!dialog.open) return;
    const w = innerWidth, h = innerHeight;
    card.style.width = Math.min(390, w - 24) + 'px';
    const ch = card.getBoundingClientRect().height;
    const r = activeTarget?.getBoundingClientRect();
    let x = 12, y = h - ch - 12;
    if (!narrow() && r) {
      if (w - r.right >= 430) { x = r.right + 20; y = Math.max(12, Math.min(r.top, h - ch - 12)); }
      else if (h - r.bottom >= ch + 32) { x = Math.min(w - 402, Math.max(12, r.left)); y = r.bottom + 20; }
      else { x = Math.max(12, w - 402); }
    }
    card.style.left = x + 'px'; card.style.top = Math.max(12, y) + 'px';
    let left = r ? Math.max(4, r.left - 6) : 4;
    let top = r ? Math.max(4, r.top - 6) : 4;
    let right = r ? Math.min(w - 4, r.right + 6) : w - 4;
    let bottom = r ? Math.min(h - 4, r.bottom + 6) : 60;
    // Keep the spotlight clear of the explanation on compact screens.
    if (bottom > y - 10 && right > x && left < x + card.offsetWidth && top < y + ch) bottom = Math.max(top, y - 10);
    if (bottom <= top) { top = 4; bottom = Math.min(70, y - 10); }
    const set = (selector, l, t, width, height) => Object.assign(dialog.querySelector(selector).style, {left:l+'px', top:t+'px', width:Math.max(0,width)+'px', height:Math.max(0,height)+'px'});
    set('.tour-shade-top',0,0,w,top); set('.tour-shade-bottom',0,bottom,w,h-bottom);
    set('.tour-shade-left',0,top,left,bottom-top); set('.tour-shade-right',right,top,w-right,bottom-top);
    set('.tour-spot',left,top,right-left,bottom-top);
  }
  function show() {
    const step = steps[index];
    document.dispatchEvent(new CustomEvent('amond-menu-tour', {detail: step}));
    activeTarget = document.querySelector('#menu-demo ' + step.target);
    activeTarget?.scrollIntoView({block: 'nearest', behavior: 'instant'});
    title.textContent = step.title; copy.textContent = step.text;
    progress.textContent = `Шаг ${index + 1} из ${steps.length}`;
    back.disabled = index === 0;
    next.textContent = index === steps.length - 1 ? 'Завершить' : 'Далее';
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(updateSpot);
    next.focus({preventScroll:true});
  }
  help.addEventListener('click', () => {
    scrollBefore = scrollY;
    window.scrollTo({top:0, behavior:'instant'});
    index = 0;
    dialog.showModal();
    show();
  });
  next.addEventListener('click', () => { if (index === steps.length - 1) dialog.close(); else { index++; show(); } });
  back.addEventListener('click', () => { if (index > 0) { index--; show(); } });
  dialog.querySelector('.tour-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    cancelAnimationFrame(frame);
    document.dispatchEvent(new CustomEvent('amond-menu-tour', {detail:{end:true}}));
    window.scrollTo({top:scrollBefore, behavior:'instant'});
    help.focus({preventScroll:true});
  });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') event.stopPropagation();
    if (event.key === 'ArrowRight' && document.activeElement.tagName !== 'INPUT') { event.preventDefault(); next.click(); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); back.click(); }
  });
  dialog.addEventListener('pointerdown', event => event.stopPropagation());
  window.addEventListener('resize', () => { if (dialog.open) show(); });
  window.addEventListener('scroll', updateSpot, {passive:true});
}
