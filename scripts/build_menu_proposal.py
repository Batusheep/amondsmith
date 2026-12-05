"""Build a reviewable menu tree and URL coverage from the local homepage inventory."""
import csv,json,re
from collections import defaultdict,Counter
from pathlib import Path
R=Path(__file__).resolve().parents[1]; I=R/'research/inventory'; OUT=R/'maps/proposed'
OUT.mkdir(parents=True,exist_ok=True)
pages=json.loads((I/'pages.json').read_text(encoding='utf-8-sig')); links=json.loads((I/'links.json').read_text(encoding='utf-8-sig')); nav=json.loads((I/'navigation-tree.json').read_text(encoding='utf-8-sig'))
home='https://amondsmith.com/'; data=defaultdict(lambda:{'labels':set(),'contexts':set(),'locations':set()})
for l in links:
 if l['target_url']==home:continue
 x=data[l['target_url']]
 if l.get('text'):x['labels'].add(l['text'])
 x['locations'].add(l.get('location','unknown'))
def walk(node,trail=(),root=''):
 label=node.get('label',''); path=trail+(label,)
 for a in node.get('anchors',[]):
  if a['url']!=home:data[a['url']]['contexts'].add(' > '.join(path))
 for child in node.get('children',[]):walk(child,path,root)
for tree in nav['menu_roots']:
 for n in tree.get('items',[]):walk(n)
country_tokens=[('Объединённые Арабские Эмираты',['объединённых арабских эмира','объединенных арабских эмира','оаэ','эмират','uae','dubai']),('Гонконг',['гонконг','hong kong']),('Кипр',['кипр','cyprus']),('Армения',['армени','armenia']),('Казахстан',['казахстан','kazakhstan']),('Киргизия',['киргиз','кыргыз','kyrgyz']),('Сербия',['серби','serbia']),('Турция',['турц','turkey']),('Австрия',['австри','austria']),('Азербайджан',['азербайджан','azerbaijan']),('Багамы',['багам','bahamas']),('Бахрейн',['бахрейн','bahrain']),('Белиз',['белиз','belize']),('Белоруссия',['белорус','belarus']),('Британские Виргинские острова',['британские виргинские','bvi']),('Великобритания',['великобрит','united kingdom','uk']),('Венгрия',['венгри','hungary']),('Вьетнам',['вьетнам','vietnam']),('Гибралтар',['гибралтар','gibraltar']),('Грузия',['грузия','georgia']),('Доминика',['доминика','dominica']),('Индонезия',['индонези','indonesia']),('Ирландия',['ирланди','ireland']),('Италия',['итал','italy']),('Канада',['канада','canada']),('Китай',['китай','china']),('Латвия',['латв','latvia']),('Лихтенштейн',['лихтенштейн','liechtenstein']),('Люксембург',['люксембург','luxembourg']),('Маврикий',['маврики','mauritius']),('Макао',['макао','macau']),('Мальта',['мальт','malta']),('Маршалловы острова',['маршаллов','marshall islands']),('Невис',['невис','nevis']),('Нидерланды',['нидерланд','netherlands']),('Оман',['оман','oman']),('Панама',['панам','panama']),('Португалия',['португал','portugal']),('Сейшельские острова',['сейшел','seychelles']),('Сингапур',['сингапур','singapore']),('США',['сша','united states','delaware']),('Узбекистан',['узбекистан','uzbekistan']),('Уругвай',['уругвай','uruguay']),('Швейцария',['швейцар','switzerland']),('Шотландия',['шотланд','scotland']),('Эстония',['эстон','estonia']),('Абхазия',['абхаз','abkhazia'])]
def country_for(url,x):
 parents=[ctx.split(' > ')[-2] for ctx in x['contexts'] if ' > ' in ctx]
 text=' '.join(list(x['labels'])+parents).casefold()
 found=[]
 for name,tokens in country_tokens:
  if any(re.search(r'(?<!\w)'+re.escape(t.casefold())+r'(?:[а-яё]{0,4})?(?!\w)',text,re.I) for t in tokens):found.append('ОАЭ' if name=='Объединённые Арабские Эмираты' else name)
 return found
def classify(url,x):
 text=' '.join(list(x['labels'])+list(x['contexts'])).casefold(); path=url.casefold()
 if re.search(r'/(publications|news)(/|\?|$)',path) or any(t in text for t in ('мероприят','вебинар','публикац','новости отрасли','полезные материалы','сми о нас','пресса','радио','телевидение')):
  parts=[x for x in path.split('/') if x]
  catalog_section=path.rstrip('/') in ('https://amondsmith.com/publications','https://amondsmith.com/publications/smi-o-nas','https://amondsmith.com/publications/meropriyatiya','https://amondsmith.com/publications/materials','https://amondsmith.com/publications/industry','https://amondsmith.com/news')
  is_entry=(len(parts)>=3 and not catalog_section) or (len(parts)>=2 and parts[0]=='news' and len(parts[-1])>20)
  return 'materials','catalog_only' if is_entry else 'assigned','Материалы'
 if any(t in text or t in path for t in ('контакт','contacts','связаться')):return 'contact','assigned','Контакты'
 if any(t in text or t in path for t in ('о компании','about/','миссия','история компании','почему мы','сотрудничество','карьера','ваканс')):return 'about','assigned','О компании'
 if any(t in text or t in path for t in ('цена','стоимость','services/','faq','часто задаваем','политика конфиденциальности','sitemap','рейтинг','награда')):return 'auxiliary','assigned','Дополнительные ссылки'
 if any(t in text or t in path for t in ('клиентов','частным клиент','private wealth','it-бизнес','стартап')):return 'service','assigned','Альтернативные маршруты'
 service_tokens=('услуг','регистрац','компан','корпоратив','сделк','финансирован','редомициляц','substance','банков','счет','счёт','платеж','платёж','налог','кик','валют','амнист','отчетност','отчётност','аудит','мсфо','релокац','внж','виз','юридическ','интеллектуальн','коммерческ')
 if any(t in text for t in service_tokens):return 'service','assigned','Услуги'
 if country_for(url,x):return 'country','assigned','Страны'
 return 'unresolved','unresolved','Не классифицировано'
def service_group(text):
 s=text.casefold()
 if any(t in s for t in ('ит-бизнес','it-бизнес','стартап','частным клиент','частных клиент','private wealth')):return 'Альтернативные маршруты'
 if any(t in s for t in ('регистрац','открытиe компани','открытие компани')):return 'Регистрация и сопровождение компаний'
 if any(t in s for t in ('счет','счёт','банков','платеж','платёж','account','bank')):return 'Банки и платёжные системы'
 if any(t in s for t in ('отчетност','отчётност','мсфо','аудит','бухгалтер')):return 'Отчётность и аудит'
 if any(t in s for t in ('налог','кик','валют','амнист')):return 'Налоги, КИК и валютный контроль'
 if any(t in s for t in ('релокац','внж','виз','иммиграц')):return 'Релокация, ВНЖ и визы'
 if any(t in s for t in ('юридическ','интеллектуальн','коммерческ','ip & it','ip & it law')):return 'Юридическое сопровождение'
 return 'Регистрация и сопровождение компаний'
def item(url,category,group=None,country=None,status='assigned',reason=''):
 x=data[url]; labels=sorted(x['labels'] or x['contexts']); original=labels[0] if labels else url
 proposed=original
 obj={'type':'page','url':url,'original_labels':labels,'proposed_label':proposed,'category':category,'status':status}
 if group:obj['service_group']=group
 if country:obj['country']=country
 if reason:obj['reason']=reason
 return obj
coverage=[]; top=[{'label':x,'type':'group','url':None,'children':[]} for x in ('Услуги','Страны','О компании','Материалы','Контакты','Дополнительные ссылки')]; roots={x['label']:x for x in top}; service_groups=('Регистрация и сопровождение компаний','Банки и платёжные системы','Налоги, КИК и валютный контроль','Отчётность и аудит','Релокация, ВНЖ и визы','Юридическое сопровождение','Для IT-бизнеса (альтернативный маршрут)','Для частных клиентов (альтернативный маршрут)')
sg={n:{'label':n,'type':'group','url':None,'children':[]} for n in service_groups};roots['Услуги']['children']=[sg[n] for n in service_groups[:6]];roots['Услуги']['children'] += [sg[n] for n in service_groups[6:]]
unresolved_group={'label':'Требует классификации','type':'group','url':None,'children':[]}; roots['Дополнительные ссылки']['children'].append(unresolved_group)
country_nodes={}; leaf_by_url={}
for url,x in sorted(data.items()):
 cat,status,toplabel=classify(url,x); countries=country_for(url,x); labels=sorted(x['labels'] or x['contexts']); context=' | '.join(sorted(x['contexts']))
 routes=[]; group=None
 if cat=='service':
  group=service_group(' '.join(labels+[context]));target=sg.get(group,sg['Регистрация и сопровождение компаний']); leaf=item(url,cat,group=group,status=status);target['children'].append(leaf);routes.append('Услуги > '+group+' > '+leaf['proposed_label']);leaf_by_url[url]=leaf
  if any(t in (' '.join(labels+[context])).casefold() for t in ('it-бизнес','it business','стартап')):sg['Для IT-бизнеса (альтернативный маршрут)']['children'].append(item(url,cat,group='Для IT-бизнеса',status=status));routes.append('Услуги > Для IT-бизнеса (альтернативный маршрут) > '+(leaf['proposed_label']))
  if any(t in (' '.join(labels+[context])).casefold() for t in ('частным клиент','частных клиент','private wealth')):sg['Для частных клиентов (альтернативный маршрут)']['children'].append(item(url,cat,group='Для частных клиентов',status=status));routes.append('Услуги > Для частных клиентов (альтернативный маршрут) > '+leaf['proposed_label'])
 if countries and cat in ('service','country') and status != 'catalog_only':
  for c in countries:
   node=country_nodes.setdefault(c,{'label':c,'type':'group','url':None,'children':[]}); countryitem=item(url,cat,group=group,country=c,status=status);node['children'].append(countryitem);routes.append('Страны > '+c+' > '+countryitem['proposed_label'])
 if cat in ('about','materials','contact','auxiliary','unresolved'):
  leaf=item(url,cat,status=status,reason='individual article/event listed in catalog' if status=='catalog_only' else '')
  if cat=='materials' and status=='catalog_only':routes.append('Материалы > catalog_only (доступ из каталога, не отдельный пункт)')
  elif cat=='auxiliary':roots['Дополнительные ссылки']['children'].append(leaf);routes.append('Дополнительные ссылки > '+leaf['proposed_label'])
  elif cat=='unresolved':unresolved_group['children'].append(leaf);routes.append('Дополнительные ссылки > Требует классификации > '+leaf['proposed_label'])
  else:roots[toplabel]['children'].append(leaf);routes.append(toplabel+' > '+leaf['proposed_label'])
 if cat=='unresolved' and not routes:routes.append('Не классифицировано')
 coverage.append({'url':url,'original_labels':' | '.join(labels),'proposed_paths':' | '.join(routes),'status':status,'reason':('Explicit country/service terms in labels or menu context' if countries else 'Grouped by observed label/context; country unclear' if cat=='service' else 'Insufficient evidence from homepage labels/context' if cat=='unresolved' else 'Observed link and label/context')})
roots['Страны']['children']=list(country_nodes.values())
tree={'draft':True,'source':'local Firefox snapshot of homepage only','source_unique_destination_count':len(data),'sitemap':'not obtained','interpage_crawl':'not performed','top_level':top,'notes':['Pages may appear in multiple menu paths.','Group nodes have no invented URL.','Country assignment uses anchor labels and observed menu context only, never URL path segments.','Publications/articles/events remain catalog_only, not standalone menu entries.']}
(OUT/'menu-tree.json').write_text(json.dumps(tree,ensure_ascii=False,indent=2),encoding='utf-8')
with (I/'menu-coverage.csv').open('w',encoding='utf-8-sig',newline='') as f:w=csv.DictWriter(f,fieldnames=['url','original_labels','proposed_paths','status','reason']);w.writeheader();w.writerows(coverage)
counts=Counter(x['status'] for x in coverage);catcounts=Counter(classify(u,x)[0] for u,x in data.items())
md=['# Черновик структуры меню','', '**Статус: REVIEWABLE DRAFT.** Основан только на ссылках локального snapshot главной; это не подтверждённая структура всего сайта. Sitemap не получен, межстраничный обход не выполнялся. Все страницы-листья имеют исходный URL; новые группировки помечены `type=group` и не получают выдуманного URL.','', '## Верхний скелет', '', '- Услуги', '  - Регистрация и сопровождение компаний', '  - Банки и платёжные системы', '  - Налоги, КИК и валютный контроль', '  - Отчётность и аудит', '  - Релокация, ВНЖ и визы', '  - Альтернативные маршруты: «Для IT-бизнеса», «Для частных клиентов»', '- Страны', '- О компании', '- Материалы', '- Контакты', '- Дополнительные ссылки: цена и FAQ', '', '## Показательные исходные ветки', '', '- Услуги → UAE services: observed leaves retain existing names such as company formation, free-zone company registration, UAE bank accounts and residency services. Country-specific pages may also appear under Страны → ОАЭ.', '- Услуги → банковские счета и платежные системы: observed leaves include foreign-country account and payment-system links; the parent branch has 48 distinct URLs in the observed menu. `/banks/` was not used as a country signal.', '- Услуги → регистрация и сопровождение компаний: observed offshore/country menu branch contains 54 distinct URLs; country child labels are retained as individual source labels.', '- Страны → страна → услуга/страничный ярлык is generated only when a country is explicit in the anchor label or menu context. Ambiguous pages remain `country=unknown` by omission and may still have a service route.', '', '## Покрытие', '', f'- Исходных URL назначений главной: {len(data)}.', f'- Coverage rows: {len(coverage)}; assigned: {counts["assigned"]}; catalog_only: {counts["catalog_only"]}; unresolved: {counts["unresolved"]}.', '- Страницы могут иметь несколько `proposed_paths`; каталоговые статьи/события учитываются как `catalog_only` без отдельных меню-пунктов.', '- Подробное URL-покрытие: `research/inventory/menu-coverage.csv`; полный draft tree: `maps/proposed/menu-tree.json`.', '', '## Открытые решения', '', '- Требует экспертного согласования: что считать отдельной страной/юрисдикцией, когда услуга касается нескольких стран, и какие названия сокращать.', '- Цена и FAQ включены как дополнительная доступность по исходным ссылкам; позиция и приоритет не определялись.', '- Для полноты сайта нужны sitemap и обход внутренних страниц; текущая выборка ограничена исходящими ссылками главной.']
if not (OUT/'menu-tree.md').exists(): (OUT/'menu-tree.md').write_text('\n'.join(md)+'\n',encoding='utf-8')
print(json.dumps({'coverage_rows':len(coverage),'assigned':counts['assigned'],'catalog_only':counts['catalog_only'],'unresolved':counts['unresolved'],'categories':catcounts,'countries':len(country_nodes)},ensure_ascii=False))
