const AmondMenuPrototype = {
  titles: {
    services: 'Услуги',
    countries: 'Страны и юрисдикции',
    about: 'О компании',
    materials: 'Материалы',
    contacts: 'Контакты',
  },
  services: [
    {
      id: 'registration', navLabel: 'Регистрация и сопровождение', title: 'Регистрация и сопровождение компаний',
      summary: 'Открытие новой компании, перенос действующего бизнеса или организация местного офиса.',
      groups: [
        ['Открыть компанию', [
          ['Регистрация зарубежной компании', '/registration-and-support-of-offshore/'],
          ['Регистрация компании в ОАЭ', '/banks/registratsiya-kompanii-v-oae/'],
          ['Регистрация в свободной зоне ОАЭ', '/pages/uslugi-po-registratsii-frizon-kompaniy-v-oae/'],
          ['Регистрация компании на Кипре', '/banks/cyprus/'],
          ['Регистрация компании в Гонконге', '/banks/hongkong/'],
        ]],
        ['Сопровождать действующую компанию', [
          ['Перенос компании в ОАЭ', '/redomitsilyatsii/redomitsilyatsiya-v-obedinennye-arabskie-emiraty-oae/'],
          ['Организация офиса за рубежом', '/organizaciya-ekonomicheskogo-prisutstviya-sabstens/'],
          ['Образцы корпоративных документов', '/documents/'],
        ]],
      ],
    },
    {
      id: 'banking', title: 'Счета и платежи',
      summary: 'Корпоративные и личные счета, расчёты с контрагентами и платёжные системы.',
      groups: [
        ['Открыть счёт', [
          ['Счета в иностранных банках', '/uslugi-po-otkrytiyu-schetov/'],
          ['Открытие счёта в банках ОАЭ', '/country/scheta-v-bankakh-obedinyennykh-arabskikh-emiratov/'],
          ['Счета в банках Армении', '/country/armenia-bank-account/'],
          ['Счета в банках Турции', '/country/scheta-v-bankakh-turetskoy-respubliki/'],
          ['Счета в России для нерезидентов', '/scheta-dlya-nerezidentov-v-rf/'],
        ]],
        ['Настроить платежи', [
          ['Платёжные системы ОАЭ', '/country/platezhnye-sistemy-oae/'],
          ['Платёжные системы Гонконга', '/country/platezhnye-sistemy-gonkonga/'],
          ['Зарубежная компания со счётом', '/pages/zarubezhnaya-kompaniya-so-schyetom-alternativa-platyezhnym-agentam/'],
        ]],
      ],
    },
    {
      id: 'tax', title: 'Налоги, КИК и валютный контроль',
      groups: [
        ['Налоги и КИК', [
          ['Российское и международное налогообложение', '/uslugi-v-sfere-rossijskogo-i-mezhdunarodnogo-nalog/'],
          ['Контролируемые иностранные компании (КИК)', '/uslugi-svyazannye-s-ispolzovaniem-kontroliruemykh-inostrannykh-kompaniy-kik/'],
          ['Корректировка прибыли КИК', '/uslugi-svyazannye-s-ispolzovaniem-kontroliruemykh-inostrannykh-kompaniy-kik/korrektirovka-pribyli-kik/'],
          ['Корпоративный налог в ОАЭ', '/korporativnyy-nalog-na-pribyl-v-oae/'],
        ]],
        ['Валютный контроль и активы', [
          ['Валютное регулирование и контроль', '/valyutnoe-regulirovanie-i-valyutnyy-kontrol/'],
          ['Амнистия капиталов', '/amnistiya-kapitalov/'],
        ]],
      ],
    },
    {
      id: 'accounting', title: 'Учёт, отчётность и аудит',
      groups: [
        ['Общие услуги', [
          ['Финансовая отчётность зарубежных компаний', '/services-for-the-preparation-of-financial-statements-of-foreign-companies/'],
          ['Учёт и отчётность в ОАЭ', '/services-for-the-preparation-of-financial-statements-of-foreign-companies/vedenie-ucheta-kompanii-v-obedinennykh-arabskikh-emiratakh/'],
          ['Отчётность на Кипре', '/services-for-the-preparation-of-financial-statements-of-foreign-companies/msfo_cyprus_corporation_tax/'],
          ['Отчётность в Гонконге', '/services-for-the-preparation-of-financial-statements-of-foreign-companies/msfo_hong_kong_corporation_tax/'],
        ]],
      ],
    },
    {
      id: 'relocation', navLabel: 'Релокация и ВНЖ', title: 'Релокация, ВНЖ и гражданство',
      groups: [
        ['Переезд и документы', [
          ['Релокация бизнеса в ОАЭ', '/pages/relokatsiya-biznesa-v-oae/'],
          ['Вид на жительство в ОАЭ', '/pages/uslugi-po-polucheniyu-vnzh-v-oae/'],
          ['Второй паспорт и ВНЖ за инвестиции', '/registration-of-a-residence-permit-and-a-second-citizenship/'],
          ['Визы и подготовка документов', '/pages/uslugi-po-soprovozhdeniyu-v-oformlenii-viz-i-dokumentov/'],
        ]],
      ],
    },
    {
      id: 'legal', title: 'Договоры, сделки и право',
      groups: [
        ['Бизнес и сделки', [
          ['Юридическое сопровождение бизнеса', '/pages/yuridicheskoe-soprovozhdenie-biznesa-za-rubezhom/'],
          ['Коммерческая практика и договоры', '/pages/kommercheskaya-praktika/'],
          ['Корпоративные сделки и финансирование', '/pages/korporativnye-sdelki-i-finansirovanie/'],
          ['Интеллектуальная собственность и ИТ-право', '/pages/intellektualnaya-sobstvennost-i-it-pravo-ip-it-law/'],
          ['Зарубежное корпоративное право', '/uslugi-po-zarubezhnomu-korporativnomu-pravu/'],
        ]],
        ['Документы', [
          ['Легализация документов в ОАЭ', '/pages/uslugi-po-legalizatsii-dokumentov-v-oae/'],
          ['Доверенности в ОАЭ', '/pages/uslugi-po-podgotovke-doverennostey-v-oae/'],
          ['Перевод и заверение документов', '/services/documents_translation/'],
        ]],
      ],
    },
    {
      id: 'private', title: 'Частный капитал',
      groups: [
        ['Частным клиентам', [
          ['Услуги для частных клиентов', '/uslugi-dlya-sostoyatelnykh-kliyentov/'],
          ['Управление частным капиталом', '/pages/upravlenie-chastnym-kapitalom/'],
          ['Оформление завещаний в ОАЭ', '/pages/oformlenie-zaveshchaniy-v-oae/'],
        ]],
      ],
    },
    {
      id: 'it', title: 'ИТ-бизнес',
      groups: [
        ['Сопровождение ИТ-компаний', [
          ['Все услуги для ИТ-бизнеса', '/konsultacii-dlya-it-biznesa/'],
          ['Решения для ИТ-компаний и стартапов', '/konsultacii-dlya-it-biznesa/resheniya-dlya-it-biznesa-i-startapa/'],
          ['Интеллектуальная собственность и ИТ-право', '/pages/intellektualnaya-sobstvennost-i-it-pravo-ip-it-law/'],
        ]],
      ],
    },
  ],
  simple: {
    about: [
      ['О фирме', [
        ['Обзор компании', '/about/'], ['История компании', '/about/history/'], ['Рейтинги и награды', '/awards/'],
      ]],
      ['Люди и сотрудничество', [
        ['Команда', '/team/'], ['Карьера и вакансии', '/about/vacancy/'], ['Сотрудничество', '/about/cooperation/'],
      ]],
    ],
    materials: [
      ['Читайте', [
        ['Все публикации', '/publications/'], ['Статьи и памятки', '/publications/materials/'],
        ['Новости отрасли', '/publications/industry/'], ['Новости компании', '/news/'], ['Amond & Smith в СМИ', '/publications/smi-o-nas/'],
      ]],
      ['Смотрите и участвуйте', [
        ['Все мероприятия', '/publications/meropriyatiya/'], ['Семинары', '/pages/nashi-seminary/'], ['Вебинары', '/publications/webinars/'],
      ]],
    ],
    contacts: [
      [null, [
        ['Все контакты', '/contacts/'], ['Москва', '/contacts/?city=moscow'],
        ['Дубай', '/contacts/?city=dubai'], ['Никосия', '/contacts/?city=ciprus'],
      ]],
    ],
  },
  extra: {
    'ОАЭ': [
      ['Право и документы', ['Оформление завещаний в ОАЭ', '/pages/oformlenie-zaveshchaniy-v-oae/']],
      ['Налоги и КИК', ['Корпоративный налог в ОАЭ', '/korporativnyy-nalog-na-pribyl-v-oae/']],
    ],
  },
  searchMaterials: [
    ['Почему банк в ОАЭ может отказать компании в открытии счёта', '/publications/pressa/mikhail-zimyanin-i-ivan-tikhonyenok-podgotovili-avtorskuyu-statyu-dlya-rbk-o-tom-pochemu-banki-oae-m/'],
    ['Нужна ли своя компания для переезда в ОАЭ', '/publications/materials/obzor-vid-na-zhitelstvo-v-oae-kak-pereekhat-v-emiraty-i-obyazatelno-li-otkryvat-kompaniyu/'],
    ['Гербовый сбор в Гонконге', '/publications/materials/gerbovyy-sbor-v-gonkonge-kak-e-stamping-uproshchaet-oformlenie-sdelok/'],
  ],
  aliases: {
    'ОАЭ': 'дубай эмираты абу даби uae dubai',
    'Кипр': 'никосия cyprus',
    'Гонконг': 'гонг конг hong kong hongkong',
    'Швейцария': 'switzerland швейцарский',
    'Турция': 'turkey стамбул',
    'Киргизия': 'кыргызстан кыргызская республика kyrgyzstan',
    'Беларусь': 'белоруссия минск',
    'Великобритания': 'англия лондон uk united kingdom',
    'Британские Виргинские острова': 'бво bvi',
    'США': 'сша америка usa делавэр',
  },
};
