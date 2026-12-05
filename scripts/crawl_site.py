#!/usr/bin/env python3
"""Small stdlib-only inventory crawler for amondsmith.com.

Run with network access: python scripts/crawl_site.py
Writes data under research/sources and research/inventory. Crawl is capped at
40 HTML pages; sitemap URLs remain in pages.json as unverified records.
"""
from __future__ import annotations
import csv, json, re, urllib.error, urllib.parse, urllib.request, xml.etree.ElementTree as ET
from collections import deque
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://amondsmith.com/'
HOST = 'amondsmith.com'
MAX_PAGES, MAX_IMAGES, MAX_BYTES = 40, 20, 20 * 1024 * 1024
SRC, INV = ROOT/'research/sources', ROOT/'research/inventory'
for p in (SRC, INV): p.mkdir(parents=True, exist_ok=True)

def get(url, timeout=15):
    req=urllib.request.Request(url, headers={'User-Agent':'AmondSmithInventory/1.0'})
    with urllib.request.urlopen(req, timeout=timeout) as r: return r.status, r.headers.get('Content-Type',''), r.read()
class Parser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.links=[]; self.images=[]; self.headings=[]; self.title=''; self._title=False; self._h=None; self._a=None; self._text=[]; self._block=[]; self.blocks=[]; self._depth=0
    def handle_starttag(self,t,attrs):
        a=dict(attrs)
        if t=='title': self._title=True
        if t in ('h1','h2','h3','h4'): self._h=[t,[]]
        if t=='a' and a.get('href'): self._a=[a['href'],[],self._depth]
        if t=='img' and (a.get('src') or a.get('data-src')): self.images.append({'url':a.get('src') or a.get('data-src'),'alt':a.get('alt','')})
        if t in ('header','nav','main','footer'): self._depth+=1
        if t in ('section','article','main'): self._block.append({'tag':t,'text':[],'headings':[]})
    def handle_endtag(self,t):
        if t=='title': self._title=False
        if self._h and t==self._h[0]:
            s=' '.join(self._h[1]).strip()
            if s: self.headings.append({'tag':self._h[0],'text':s})
            self._h=None
        if t=='a' and self._a:
            self.links.append({'href':self._a[0],'text':' '.join(self._a[1]).strip(),'depth':self._a[2]}); self._a=None
        if t in ('header','nav','main','footer'): self._depth=max(0,self._depth-1)
        if t in ('section','article','main') and self._block:
            b=self._block.pop(); b['text']=' '.join(b['text']).strip()
            if b['text']: self.blocks.append(b)
    def handle_data(self,d):
        s=d.strip()
        if not s:return
        self._text.append(s)
        if self._title:self.title+=s
        if self._h:self._h[1].append(s)
        if self._a:self._a[1].append(s)
        for b in self._block:b['text'].append(s)

def norm(u, base):
    x=urllib.parse.urljoin(base,u); p=urllib.parse.urlsplit(x)
    if p.scheme not in ('http','https') or (p.hostname or '').lower()!=HOST or p.query: return None
    path=re.sub('/+','/',p.path or '/')
    return urllib.parse.urlunsplit(('https',HOST,path,'',p.fragment))
def section(u):
    parts=[x for x in urllib.parse.urlsplit(u).path.split('/') if x]
    return parts[0] if parts else 'Главная'
def write_json(name,data): (INV/name).write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')

stamp=datetime.now(timezone.utc).isoformat()
access=[]; robots=''; sitemap_urls=[]; sitemap_status='not attempted'
for name,url in [('robots.txt',urllib.parse.urljoin(BASE,'robots.txt'))]:
    try:
        status,ct,data=get(url); robots=data.decode('utf-8','replace'); (SRC/name).write_bytes(data); access.append({'url':url,'status':status,'content_type':ct})
    except Exception as e: access.append({'url':url,'error':str(e)})
sm_urls=[]
for candidate in re.findall(r'(?im)^\s*Sitemap:\s*(\S+)',robots): sm_urls.append(candidate)
sm_urls += [urllib.parse.urljoin(BASE,'sitemap.xml')]
seen_sm=set(); sitemap_attempted=False
for sm in sm_urls:
    if sm in seen_sm: continue
    seen_sm.add(sm)
    sitemap_attempted=True
    try:
        status,ct,data=get(sm); (SRC/('sitemap-'+str(len(list(SRC.glob('sitemap-*'))))+'.xml')).write_bytes(data); access.append({'url':sm,'status':status,'content_type':ct}); sitemap_status='fetched'
        try:
            tree=ET.fromstring(data)
            for loc in tree.iter():
                if loc.tag.endswith('loc') and loc.text:
                    u=norm(loc.text,BASE)
                    if u:sitemap_urls.append(u)
        except ET.ParseError: pass
    except Exception as e: access.append({'url':sm,'error':str(e)})
sitemap_urls=list(dict.fromkeys(sitemap_urls))
if sitemap_attempted and sitemap_status=='not attempted': sitemap_status='fetch failed; see access errors'
queue=deque([BASE]); discovered={BASE:'homepage'}
for u in sitemap_urls: discovered.setdefault(u,'sitemap')
pages=[]; links=[]; homepage_blocks=[]; homepage_text=''; homepage_html=''; homepage_images=[]; checked=set(); image_saved=[]; image_skipped=[]
while queue and len(checked)<MAX_PAGES:
    url=queue.popleft()
    if url in checked: continue
    checked.add(url)
    try:
        status,ct,raw=get(url); html=raw.decode('utf-8','replace')
        if 'html' not in ct.lower() and not html.lstrip().lower().startswith(('<!doctype html','<html')):
            pages.append({'url':url,'title':'','section':section(url),'source':discovered.get(url,'internal-link'),'status':f'{status} non-html'}); continue
        p=Parser(); p.feed(html)
        pages.append({'url':url,'title':p.title,'section':section(url),'source':discovered.get(url,'internal-link'),'status':f'{status} checked'})
        for a in p.links:
            target=norm(a['href'],url)
            if not target: continue
            loc='unknown'
            links.append({'source_url':url,'target_url':target,'text':a['text'],'location':loc})
            if target not in checked and target not in queue and target not in discovered:
                discovered[target]='internal-link'; queue.append(target)
        if url==BASE:
            homepage_html=html; homepage_text='\n'.join(p._text); homepage_blocks=p.blocks; homepage_images=p.images
    except Exception as e:
        pages.append({'url':url,'title':'','section':section(url),'source':discovered.get(url,'internal-link'),'status':f'error: {e}'})
if homepage_html:
    (SRC/'homepage.html').write_text(homepage_html,encoding='utf-8')
    (SRC/'homepage.txt').write_text(homepage_text,encoding='utf-8')
    write_json('homepage-structure.json',{'headings':ParserHeadings(homepage_html),'links':links,'images':homepage_images,'blocks':homepage_blocks})
    total=0
    for i,img in enumerate(homepage_images):
        if len(image_saved)>=MAX_IMAGES: image_skipped.append({'url':img['url'],'reason':'20-file cap'}); continue
        iu=urllib.parse.urljoin(BASE,img['url'])
        try:
            st,ct,data=get(iu)
            if total+len(data)>MAX_BYTES: image_skipped.append({'url':iu,'reason':'20-MB cap'}); continue
            ext=Path(urllib.parse.urlsplit(iu).path).suffix or '.img'; dest=SRC/'images'/f'{len(image_saved)+1:02d}{ext}'; dest.parent.mkdir(parents=True,exist_ok=True); dest.write_bytes(data); total+=len(data); image_saved.append({'url':iu,'file':str(dest.relative_to(ROOT)),'bytes':len(data)})
        except Exception as e:image_skipped.append({'url':iu,'reason':str(e)})
else: image_skipped=[{'reason':'homepage HTML unavailable; no images attempted'}]
def ParserHeadings(html):
    p=Parser();p.feed(html);return p.headings
# Include complete sitemap inventory even beyond crawl cap.
by_url={p['url']:p for p in pages}
for u in sitemap_urls:
    by_url.setdefault(u,{'url':u,'title':'','section':section(u),'source':'sitemap','status':'not checked (40-page cap)'})
pages=list(by_url.values())
write_json('pages.json',pages); write_json('links.json',links); write_json('homepage-blocks.json',homepage_blocks)
with (INV/'pages.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.DictWriter(f,fieldnames=['url','title','section','source','status']);w.writeheader();w.writerows(pages)
with (INV/'links.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.DictWriter(f,fieldnames=['source_url','target_url','text','location']);w.writeheader();w.writerows(links)
(INV/'crawl-meta.json').write_text(json.dumps({'collected_at_utc':stamp,'robots':access[0] if access else {},'sitemap_status':sitemap_status,'sitemap_url_count':len(sitemap_urls),'checked_page_count':sum('checked' in p.get('status','') for p in pages),'attempted_page_count':len(checked),'page_record_count':len(pages),'link_count':len(links),'image_saved':image_saved,'image_skipped':image_skipped,'access':access},ensure_ascii=False,indent=2),encoding='utf-8')
(ROOT/'research/findings.md').write_text(f'''# Технический сбор текущего сайта\n\n- Дата сбора (UTC): {stamp}\n- Sitemap URL: {len(sitemap_urls)}; sitemap статус: {sitemap_status}.\n- Страниц с попыткой проверки: {len(checked)} (лимит {MAX_PAGES}); записей страниц включая непроверенные sitemap URL: {len(pages)}.\n- Извлечено ссылок с проверенных HTML страниц: {len(links)}.\n- Сохранено изображений главной: {len(image_saved)}; пропущено: {len(image_skipped)}.\n- robots/sitemap ошибки и статусы записаны в `research/inventory/crawl-meta.json`.\n- Sitemap URL являются перечнем обнаружения, не иерархией. Группировка по первому сегменту URL — эвристика. Проверенные ссылки — наблюдаемые ссылки, не аналитика маршрутов пользователей.\n''',encoding='utf-8')
