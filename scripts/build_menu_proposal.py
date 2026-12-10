"""Generate the concept menu from observed destinations in the saved homepage."""
import csv
import json
import re
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
INVENTORY = ROOT / "research/inventory"
OUTPUT = ROOT / "maps/proposed"
HOME = "https://amondsmith.com/"

SERVICE_GROUPS = {
    "registration": "Регистрация и сопровождение компаний",
    "banking": "Банки и платёжные системы",
    "tax": "Налоги, КИК и валютный контроль",
    "accounting": "Отчётность и аудит",
    "relocation": "Релокация, ВНЖ и визы",
    "legal": "Юридическое сопровождение",
    "it": "Для IT-бизнеса",
    "private": "Для частных клиентов",
}

# The directory names below are corroborated by the source navigation or labels.
# In particular, /banks/ is used for company registration in the source.
SERVICE_FAMILIES = {
    "banks": "registration",
    "country": "banking",
    "redomitsilyatsii": "registration",
    "registration-and-support-of-offshore": "registration",
    "organizaciya-ekonomicheskogo-prisutstviya-sabstens": "registration",
    "documents": "registration",
    "scheta-dlya-nerezidentov-v-rf": "banking",
    "scheta-v-platezhnykh-sistemakh": "banking",
    "uslugi-po-otkrytiyu-schetov": "banking",
    "services-for-the-preparation-of-financial-statements-of-foreign-companies": "accounting",
    "services-for-transformation-and-preparation-of-financial-statements-in-accordance-with-ifrs": "accounting",
    "valyutnoe-regulirovanie-i-valyutnyy-kontrol": "tax",
    "uslugi-v-sfere-rossijskogo-i-mezhdunarodnogo-nalog": "tax",
    "uslugi-svyazannye-s-ispolzovaniem-kontroliruemykh-inostrannykh-kompaniy-kik": "tax",
    "amnistiya-kapitalov": "tax",
    "karta-zdorovya-vashego-biznesa": "tax",
    "uslugi-po-zarubezhnomu-korporativnomu-pravu": "legal",
    "konsultacii-dlya-it-biznesa": "it",
    "uslugi-dlya-sostoyatelnykh-kliyentov": "private",
}

# Editorial choices for routes spanning categories or using ambiguous link text.
# Each path is looked up against the original URL and its query is preserved.
PLACEMENT = {
    "/about/": ("about", "О компании"),
    "/awards/": ("about", "Рейтинги и награды"),
    "/team/": ("about", "Команда"),
    "/upload/Amond_Smith_presentation.pdf": ("about", "Презентация компании (PDF)"),
    "/english/": ("utilities", "English"),
    "/faq/": ("utilities", "Частые вопросы"),
    "/services/": ("utilities", "Стоимость услуг"),
    "/sitemap/": ("utilities", "Карта сайта"),
    "/pages/politika-konfidentsialnosti/": ("utilities", "Политика конфиденциальности"),
    "/upload/policy.pdf": ("utilities", "Политика конфиденциальности (PDF)"),
    "/services/additional-documents/": ("registration", "Сопутствующие услуги по регистрации"),
    "/services/bank-accounts/": ("banking", "Стоимость открытия банковских счетов"),
    "/services/companies-in-rf/": ("registration", "Регистрация юридических лиц в России"),
    "/services/documents_translation/": ("legal", "Перевод и заверение документов"),
    "/services/payment-systems/": ("banking", "Стоимость открытия счетов в платёжных системах"),
    "/services/redomitsilyatsiya-v-sar/": ("registration", "Редомициляция в САР"),
    "/services/registration/": ("registration", "Стоимость регистрации компаний за рубежом"),
    "/registration-and-support-of-offshore/": ("registration", "Регистрация и сопровождение зарубежных компаний"),
    "/uslugi-po-otkrytiyu-schetov/": ("banking", "Открытие банковских счетов за рубежом"),
    "/pages/intellectual-property/": ("legal", "Услуги в области интеллектуальной собственности"),
    "/pages/intellektualnaya-sobstvennost-i-it-pravo-ip-it-law/": (
        "legal", "Интеллектуальная собственность и IT-право",
    ),
    "/pages/kommercheskaya-praktika/": ("legal", "Коммерческая практика"),
    "/pages/korporativnye-sdelki-i-finansirovanie/": ("legal", "Корпоративные сделки и финансирование"),
    "/pages/upravlenie-chastnym-kapitalom/": ("private", "Управление частным капиталом"),
    "/pages/lichnye-i-korporativnye-scheta-v-bankakh-oae/": (
        "banking", "Открытие счёта в ОАЭ — специальное предложение",
    ),
    "/pages/nashi-seminary/": ("materials", "Очные семинары"),
    "/pages/poleznaya-informatsiya-po-oae/": ("materials", "Полезная информация по ОАЭ"),
    "/pages/relokatsiya-biznesa-v-oae/": ("relocation", "Релокация бизнеса в ОАЭ"),
    "/pages/uslugi-po-legalizatsii-dokumentov-v-oae/": ("legal", "Легализация документов в ОАЭ"),
    "/pages/uslugi-po-podgotovke-doverennostey-v-oae/": ("legal", "Оформление доверенностей в ОАЭ"),
    "/pages/uslugi-po-polucheniyu-vnzh-v-oae/": ("relocation", "Получение ВНЖ в ОАЭ"),
    "/pages/uslugi-po-registratsii-frizon-kompaniy-v-oae/": (
        "registration", "Регистрация компании во фризоне ОАЭ",
    ),
    "/pages/uslugi-po-soprovozhdeniyu-v-oformlenii-viz-i-dokumentov/": (
        "relocation", "Сопровождение при оформлении виз и документов",
    ),
    "/pages/uslugi-v-oae/": ("countries", "Все услуги в ОАЭ"),
    "/pages/yuridicheskoe-soprovozhdenie-biznesa-za-rubezhom/": ("legal", "Юридическое сопровождение бизнеса"),
    "/pages/zarubezhnaya-kompaniya-so-schyetom-alternativa-platyezhnym-agentam/": (
        "banking", "Зарубежная компания со счётом",
    ),
    "/publications/": ("materials", "Все публикации"),
    "/publications/smi-o-nas/": ("materials", "Мы в СМИ"),
    "/publications/industry/": ("materials", "Новости отрасли"),
    "/publications/materials/": ("materials", "Полезные материалы"),
    "/publications/meropriyatiya/": ("materials", "Мероприятия"),
    "/publications/webinars/": ("materials", "Вебинары"),
    "/news/": ("materials", "Новости компании"),
    "/country/spetsialnye-predlozheniya/": ("banking", "Специальные предложения по счетам"),
    "/country/platezhnye-sistemy/": ("banking", "Платёжные системы по странам"),
    "/country/platezhnye-sistemy-ssha/payoneer/": ("banking", "Платёжная система Payoneer"),
    "/country/scheta-v-bankakh-obedinyennykh-arabskikh-emiratov/": ("banking", "Открытие счёта в ОАЭ"),
    "/country/soputstvuyushchie-bankovskie-uslugi/": ("banking", "Сопутствующие услуги по зарубежным счетам"),
    "/scheta-dlya-nerezidentov-v-rf/soputstvuyushchie-bankovskie-uslugi/": (
        "banking", "Сопутствующие услуги по счетам для нерезидентов РФ",
    ),
    "/banks/registratsiya-kompanii-v-oae/": ("registration", "Регистрация компании в ОАЭ"),
    "/banks/nevis/": ("registration", "Невис"),
    "/banks/cyprus/": ("registration", "Регистрация компании на Кипре"),
    "/banks/hongkong/": ("registration", "Регистрация компании в Гонконге"),
    "/uslugi-svyazannye-s-ispolzovaniem-kontroliruemykh-inostrannykh-kompaniy-kik/": (
        "tax", "Контролируемые иностранные компании (КИК)",
    ),
    "/uslugi-v-sfere-rossijskogo-i-mezhdunarodnogo-nalog/": ("tax", "Российское и международное налогообложение"),
    "/services-for-the-preparation-of-financial-statements-of-foreign-companies/": (
        "accounting", "Подготовка финансовой отчётности зарубежных компаний",
    ),
    "/konsultacii-dlya-it-biznesa/": ("it", "Все услуги для IT-бизнеса"),
    "/uslugi-dlya-sostoyatelnykh-kliyentov/": ("private", "Все услуги для частных клиентов"),
}

EDITORIAL_CONTENT = {
    "/services/kik-i-amnistiya-kapitalov-4-0-novyy-stimul-pouchastvovat/": "/publications/materials/",
    "/services/pamyatka-pri-otkrytii-scheta-za-rubezhom/": "/publications/materials/",
    "/pages/chek-list-tekushchikh-problem-i-aktualnykh-resheniy-dlya-zarubezhnykh-struktur/": "/publications/materials/",
}

CATALOGS = {
    "industry": "/publications/industry/",
    "materials": "/publications/materials/",
    "meropriyatiya": "/publications/meropriyatiya/",
    "pressa": "/publications/smi-o-nas/",
    "radio": "/publications/smi-o-nas/",
    "televidenie": "/publications/smi-o-nas/",
}

# Search these geographic terms in observed anchor labels and their nearest
# navigation context, where a child can inherit the country of its parent.
COUNTRY_TERMS = {
    "ОАЭ": "оаэ|эмират|uae|дуба",
    "Абхазия": "абхази",
    "Австралия": "австрали",
    "Австрия": "австри",
    "Азербайджан": "азербайджан",
    "Андорра": "андорр",
    "Армения": "армени",
    "Багамские острова": "багам",
    "Бахрейн": "бахрейн",
    "Беларусь": "беларус|белорус",
    "Белиз": "белиз",
    "Бразилия": "бразили",
    "Британские Виргинские острова": "британски[хе] виргински|бво|bvi",
    "Великобритания": "великобритани|uk|united kingdom",
    "Венгрия": "венгри",
    "Вьетнам": "вьетнам",
    "Гибралтар": "гибралтар",
    "Гонконг": "гонконг",
    "Грузия": "грузи[ияю]",
    "Доминика": "доминик[аиуе]",
    "Индонезия": "индонези",
    "Ирландия": "ирланди",
    "Италия": "итали[яиюе]",
    "Казахстан": "казахстан",
    "Каймановы острова": "кайманов",
    "Канада": "канад",
    "Кипр": "кипр",
    "Киргизия": "киргиз|кыргыз",
    "Китай": "кита[йяюе]",
    "Латвия": "латви",
    "Литва": "литв[аыуе]",
    "Лихтенштейн": "лихтенштейн",
    "Люксембург": "люксембург",
    "Маврикий": "маврики",
    "Макао": "макао",
    "Малайзия": "малайзи",
    "Мальта": "мальт",
    "Маршалловы острова": "маршаллов",
    "Монако": "монако",
    "Невис": "н[еe]вис",
    "Нидерланды": "нидерланд",
    "Оман": "оман[ауы]?",
    "Панама": "панам",
    "Польша": "польш",
    "Португалия": "португали",
    "Россия": "росси[ияю]|российск[а-яё]+|рф",
    "Сейшельские острова": "сейшельск",
    "Сербия": "серби",
    "Сингапур": "сингапур",
    "США": "сша|united states|delaware",
    "Теркс и Кайкос": "теркс и кайкос",
    "Турция": "турци|турецк",
    "Узбекистан": "узбекистан",
    "Уругвай": "уругва[йяюе]",
    "Черногория": "черногори",
    "Швейцария": "швейцари",
    "Шотландия": "шотланди",
    "Эстония": "эстони",
}

# Prefer the general route over a detail, price list or campaign page.
PRIORITY_PATHS = (
    "/pages/uslugi-v-oae/",
    "/registration-and-support-of-offshore/",
    "/uslugi-po-otkrytiyu-schetov/",
    "/services-for-the-preparation-of-financial-statements-of-foreign-companies/",
    "/uslugi-svyazannye-s-ispolzovaniem-kontroliruemykh-inostrannykh-kompaniy-kik/",
    "/uslugi-v-sfere-rossijskogo-i-mezhdunarodnogo-nalog/",
    "/pages/yuridicheskoe-soprovozhdenie-biznesa-za-rubezhom/",
    "/banks/registratsiya-kompanii-v-oae/",
    "/country/scheta-v-bankakh-obedinyennykh-arabskikh-emiratov/",
    "/pages/intellektualnaya-sobstvennost-i-it-pravo-ip-it-law/",
    "/pages/relokatsiya-biznesa-v-oae/",
    "/banks/cyprus/",
    "/banks/hongkong/",
    "/country/armenia-bank-account/",
    "/konsultacii-dlya-it-biznesa/",
    "/uslugi-dlya-sostoyatelnykh-kliyentov/",
    "/about/",
    "/team/",
    "/awards/",
    "/publications/",
    "/publications/materials/",
    "/publications/meropriyatiya/",
    "/pages/nashi-seminary/",
    "/publications/webinars/",
    "/news/",
    "/publications/industry/",
    "/english/",
    "/faq/",
    "/services/",
    "/contacts/",
)
PATH_RANK = {path: rank for rank, path in enumerate(PRIORITY_PATHS)}
GENERIC_LABELS = {"далее", "здесь", "подробнее", "перейти", "смотреть бесплатно", "!"}


def read_inventory(filename):
    return json.loads((INVENTORY / filename).read_text(encoding="utf-8-sig"))


def group(identifier, label):
    return {"id": identifier, "type": "group", "label": label, "url": None, "children": []}


def collect_evidence():
    observations = defaultdict(list)
    contexts = defaultdict(set)
    for link in read_inventory("links.json"):
        if link["target_url"] != HOME:
            observations[link["target_url"]].append(link)

    def visit(node, parents=()):
        trail = (*parents, node["label"])
        for anchor in node.get("anchors", []):
            if anchor["url"] in observations:
                contexts[anchor["url"]].add(trail)
        for child in node.get("children", []):
            visit(child, trail)

    for menu in read_inventory("navigation-tree.json")["menu_roots"]:
        for node in menu["items"]:
            visit(node)

    expected = {page["url"] for page in read_inventory("pages.json")} - {HOME}
    if set(observations) != expected:
        raise ValueError("The page and outgoing link inventories disagree")
    return observations, contexts


def known_label(links, contexts, default):
    menu_labels = [
        link["text"].replace("⠀", "").strip()
        for link in links if link["location"] in {"menu", "footer"}
    ]
    content_labels = [link["text"].strip() for link in links]
    for label in (*menu_labels, *content_labels, *(trail[-1] for trail in sorted(contexts))):
        if label and label.casefold() not in GENERIC_LABELS:
            return label
    return default


def countries_for(links, contexts, category):
    if category not in SERVICE_GROUPS and category not in {"countries", "materials"}:
        return []
    labels = [link["text"] for link in links]
    # The UAE parent anchors are sometimes reused under different branches. Only
    # inherit a country when a specialist label itself has no geographic terms.
    parents = [trail[-2] for trail in contexts if len(trail) > 1]

    def detect(text):
        return [
            name for name, terms in COUNTRY_TERMS.items()
            if re.search(rf"(?<!\w)(?:{terms})[а-яё]*(?!\w)", text.casefold())
        ]

    found = detect(" ".join(labels))
    if found:
        return found
    return detect(" ".join(parents))


def classify(path):
    if path in EDITORIAL_CONTENT:
        return "catalog", None, EDITORIAL_CONTENT[path]
    if path in PLACEMENT:
        category, label = PLACEMENT[path]
        return category, label, None
    parts = path.strip("/").split("/")
    family = parts[0]
    if family in SERVICE_FAMILIES:
        return SERVICE_FAMILIES[family], None, None
    if family in {"publications", "news"}:
        catalog = "/news/" if family == "news" else CATALOGS.get(parts[1], "/publications/")
        return "catalog", None, catalog
    if family in {"about", "contacts"}:
        return family, None, None
    raise ValueError(f"No editorial placement for {path}")


def sort_pages(node):
    node["children"].sort(key=lambda page: (
        PATH_RANK.get(urlsplit(page["url"]).path, len(PATH_RANK)),
        bool(urlsplit(page["url"]).query),
        page["label"].casefold(),
        page["url"],
    ))


def create_menu():
    observations, contexts = collect_evidence()
    roots = {
        identifier: group(identifier, label)
        for identifier, label in {
            "services": "Услуги",
            "countries": "Страны",
            "about": "О компании",
            "materials": "Материалы",
            "contacts": "Контакты",
            "utilities": "Дополнительные ссылки",
        }.items()
    }
    services = {identifier: group(identifier, label) for identifier, label in SERVICE_GROUPS.items()}
    roots["services"]["children"] = list(services.values())
    countries = {}
    catalog_items = []
    coverage = []

    for url, links in sorted(observations.items()):
        parts = urlsplit(url)
        path = parts.path
        category, curated_label, catalog_path = classify(path)
        location_status = "catalog_only" if catalog_path else "assigned"
        source_labels = sorted({link["text"] for link in links if link["text"]})
        source_contexts = contexts[url]
        label = curated_label or known_label(links, source_contexts, url)
        if path == "/news/ofshory-i-zarubezhnye-yurisdiktsii/vnimanie-osteregaytes-moshennikov/":
            label = "Предупреждение о мошенниках"
        if path == "/contacts/" and not parts.query:
            label = "Все контакты"
        if label == "Санкт-петербург":
            label = "Санкт-Петербург"
        geography = countries_for(links, source_contexts, category)
        page = {
            "type": "page",
            "label": label,
            "proposed_label": label,
            "url": url,
            "original_labels": source_labels,
            "category": "service" if category in services else category,
            "status": location_status,
        }
        if path == "/upload/Amond_Smith_presentation.pdf":
            page["verification"] = "link-observed-download-unchecked"
        if path == "/contacts/" and parts.query in {"city=kiev", "city=spb"}:
            page["verification"] = "link-observed-office-unconfirmed"
        placements = []
        if category in services:
            page["service_group"] = SERVICE_GROUPS[category]
            services[category]["children"].append(page)
            placements.append(f"Услуги > {SERVICE_GROUPS[category]} > {label}")
        elif category in roots and category != "countries":
            roots[category]["children"].append(page)
            placements.append(f"{roots[category]['label']} > {label}")

        # Materials can have a country reference where the link itself is an
        # explicit local guide. News and single articles remain catalog items.
        if category in services or category == "countries" or path == "/pages/poleznaya-informatsiya-po-oae/":
            for country in geography:
                country_group = countries.setdefault(country, group(f"country:{country}", country))
                country_label = label
                if path.startswith("/banks/") and label.casefold() in {
                    country.casefold(), "белоруссия", "багамские острова", "сейшельские острова",
                }:
                    country_label = "Регистрация компании"
                country_group["children"].append(
                    {**page, "label": country_label, "proposed_label": country_label, "country": country},
                )
                placements.append(f"Страны > {country} > {country_label}")

        if catalog_path:
            catalog_url = urlsplit(HOME)._replace(path=catalog_path).geturl()
            if catalog_url not in observations:
                raise ValueError(f"Unknown source catalog {catalog_url} for {url}")
            catalog_items.append({**page, "catalog_url": catalog_url})
            placements.append(f"Материалы > {catalog_url} > {label} (через каталог или поиск)")

        if not placements:
            raise ValueError(f"No menu or catalog route for {url}")

        coverage.append({
            "url": url,
            "status": location_status,
            "source": "Firefox saved homepage",
            "verification": page.get("verification", "link-observed"),
            "observed_links": len(links),
            "observed_locations": " | ".join(sorted({link["location"] for link in links})),
            "original_labels": " | ".join(source_labels),
            "source_menu_contexts": " | ".join(" > ".join(trail) for trail in sorted(source_contexts)),
            "proposed_label": label,
            "proposed_paths": " | ".join(placements),
        })

    for node in (*services.values(), *countries.values(), roots["about"], roots["materials"],
                 roots["contacts"], roots["utilities"]):
        sort_pages(node)
    roots["countries"]["children"] = sorted(countries.values(), key=lambda node: node["label"].casefold())

    return {
        "draft": True,
        "source": "local Firefox snapshot of homepage only",
        "source_unique_destination_count": len(observations),
        "sitemap": "see research for separate live-site inventory",
        "interpage_crawl": "homepage menu scope; routes validated separately",
        "top_level": [node for identifier, node in roots.items() if identifier != "utilities"],
        "utilities": roots["utilities"],
        "catalog_items": catalog_items,
    }, coverage


def main():
    menu, coverage = create_menu()
    OUTPUT.mkdir(parents=True, exist_ok=True)
    (OUTPUT / "menu-tree.json").write_text(json.dumps(menu, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (OUTPUT / "menu-data.js").write_text(
        "/* Generated by scripts/build_menu_proposal.py. */\n"
        "window.AMONDSMITH_MENU = " + json.dumps(menu, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    with (OUTPUT / "menu-coverage.csv").open("w", encoding="utf-8-sig", newline="") as output:
        writer = csv.DictWriter(output, fieldnames=coverage[0].keys())
        writer.writeheader()
        writer.writerows(coverage)
    print(dict(Counter(row["status"] for row in coverage)))


if __name__ == "__main__":
    main()
