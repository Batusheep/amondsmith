#!/usr/bin/env python3
"""Parse a Firefox saved homepage locally using only the Python stdlib."""
import csv, hashlib, html, json, re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, urlunsplit, unquote, parse_qsl, urlencode

ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'research/sources/homepage-firefox'; INV=ROOT/'research/inventory'
manifest=json.loads((SRC/'manifest.json').read_text(encoding='utf-8-sig'))
snapshot=SRC/manifest['html']; raw=snapshot.read_bytes(); source=raw.decode('utf-8',errors='replace')
assets=SRC/manifest['resources']; asset_files={p.name for p in assets.rglob('*') if p.is_file()}
BASE='https://amondsmith.com/'
def norm(href, base=BASE):
    href=html.unescape((href or '').strip())
    if not href or href.startswith(('javascript:','mailto:','tel:','data:')): return None
    u=urljoin(base,href); p=urlsplit(u)
    if p.scheme not in ('http','https') or not p.hostname:return None
    if p.hostname.lower() in ('amondsmith.com','www.amondsmith.com'):
        qs=[(k,v) for k,v in parse_qsl(p.query,keep_blank_values=True) if not k.lower().startswith('utm_')]
        return urlunsplit(('https','amondsmith.com',re.sub('/{2,}','/',p.path or '/'),urlencode(qs,doseq=True),''))
    return urlunsplit((p.scheme,p.netloc,p.path,p.query,''))
def textclean(v):return re.sub(r'\s+',' ',html.unescape(v or '')).strip()
class Parser(HTMLParser):
 VOID={'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}
 def __init__(self):
  super().__init__(convert_charrefs=True); self.stack=[];self.skip=0;self.in_title=False;self.title=[];self.alltext=[];self.links=[];self.images=[];self.blocks=[];self.anchor=None;self.block=[];self.heading=None;self.order=0
 def handle_starttag(self,t,attrs):
  a=dict(attrs)
  if t not in self.VOID:self.stack.append((t,a))
  if t in ('script','style','template','noscript'):self.skip+=1
  if t=='title':self.in_title=True
  if self.skip:return
  if t=='a' and 'href' in a:self.anchor={'href':a['href'],'text':[],'anc':[x[0] for x in self.stack[:-1]],'classes':[x[1].get('class','') for x in self.stack[:-1]],'id':a.get('id'),'class':a.get('class','')}
  if t=='img':self.images.append({'src':a.get('src'),'srcset':a.get('srcset'),'lazy_src':a.get('data-src') or a.get('data-lazy-src'),'alt':a.get('alt',''),'locator':f"img#{a.get('id','')} {a.get('class','')}".strip()})
  if t in ('section','article','main') or (t=='div' and re.search(r'(?i)hero|banner|content|block|section|news|service|about|review|event|material|contact',a.get('class',''))):
   self.order+=1;self.block.append({'order':self.order,'tag':t,'id':a.get('id'),'class':a.get('class',''),'heading':'','heading_tag':'','text':[],'link_indexes':[],'depth':len(self.stack)})
  if t in ('h1','h2','h3','h4','h5','h6'):self.heading=[t,[]]
 def handle_endtag(self,t):
  if t=='title':self.in_title=False
  if self.heading and t==self.heading[0]:
   q=textclean(' '.join(self.heading[1]));
   if q and self.block:
    for b in self.block:
     if not b['heading']:b['heading']=q;b['heading_tag']=t
   self.heading=None
  if not self.skip and t=='a' and self.anchor:
   a=self.anchor;anc=a['anc'];loc='unknown'; cls=' '.join(a['classes']).lower()
   if 'footer' in anc or re.search(r'footer|bottom',cls):loc='footer'
   elif 'nav' in anc or re.search(r'(^|[ _-])(nav|menu)([ _-]|$)',cls):loc='menu'
   elif any(x in cls for x in ('index_block','news_bar','publications','webinar','materials','main-content')) or any(x in anc for x in ('main','article','section')):loc='content'
   elif 'header' in anc:loc='header'
   self.links.append({'href':a['href'],'text':textclean(' '.join(a['text'])),'location':loc,'locator':{'ancestors':anc,'classes':a['classes'],'id':a['id'],'class':a['class']}})
   for b in self.block:b['link_indexes'].append(len(self.links)-1)
   self.anchor=None
  if self.block and t==self.block[-1]['tag'] and len(self.stack)==self.block[-1]['depth']:
   b=self.block.pop();b['text']=textclean(' '.join(b['text']));b.pop('depth',None)
   if b['heading'] or b['text']:self.blocks.append(b)
  if self.stack and t not in self.VOID:
   for i in range(len(self.stack)-1,-1,-1):
    if self.stack[i][0]==t:self.stack=self.stack[:i];break
  if t in ('script','style','template','noscript'):self.skip=max(0,self.skip-1)
 def handle_data(self,d):
  if self.skip:return
  self.alltext.append(d)
  if self.in_title:self.title.append(d)
  if self.anchor:self.anchor['text'].append(d)
  for b in self.block:b['text'].append(d)
  if self.heading:self.heading[1].append(d)
 def handle_startendtag(self,t,attrs):self.handle_starttag(t,attrs);self.handle_endtag(t)
p=Parser();p.feed(source)
# Firefox saved-from URL is sometimes encoded in its header comment.
from_url=BASE;m=re.search(r'Saved from url=\(\d+\)(https?://[^\s<]+)',source,re.I)
if m:from_url=m.group(1).rstrip(')')
pages=[{'url':BASE,'title':textclean(' '.join(p.title)),'section':'Главная','source':'Firefox saved homepage snapshot','status':'snapshot_checked','checked_by':'local HTML parser'}];links=[];targets=set()
for a in p.links:
 if Path(unquote(urlsplit(a['href']).path)).name in asset_files:continue
 u=norm(a['href'],from_url)
 if not u or (urlsplit(u).hostname or '').lower() not in ('amondsmith.com','www.amondsmith.com'):continue
 links.append({'source_url':BASE,'target_url':u,'text':a['text'],'location':a['location'],'locator':a['locator'],'status':'link_observed_target_not_crawled'})
 if u!=BASE:targets.add(u)
for u in sorted(targets):
 ps=[x for x in urlsplit(u).path.split('/') if x]
 pages.append({'url':u,'title':'','section':ps[0] if ps else 'Главная','source':'homepage link','status':'link_observed_target_not_crawled'})
def localfile(ref):
 if not ref:return None
 name=Path(unquote(urlsplit(ref).path).replace('\\','/')).name
 if name in asset_files:
  return next((x for x in assets.rglob(name) if x.is_file()),None)
 return None
images=[]
for im in p.images:
 for kind,ref in [('src',im['src']),('lazy_src',im['lazy_src'])]:
  if not ref:continue
  lf=localfile(ref);orig=norm(ref,from_url) if re.match(r'^https?://',ref,re.I) else None;images.append({'kind':kind,'reference':ref,'origin_url':orig,'local_path':str(lf.relative_to(ROOT)) if lf else None,'file_exists':bool(lf and lf.is_file()),'alt':im['alt'],'locator':im['locator']})
 if im['srcset']:
  for item in im['srcset'].split(','):
   ref=item.strip().split()[0] if item.strip() else ''
   if ref:
    lf=localfile(ref);orig=norm(ref,from_url) if re.match(r'^https?://',ref,re.I) else None;images.append({'kind':'srcset','reference':ref,'origin_url':orig,'local_path':str(lf.relative_to(ROOT)) if lf else None,'file_exists':bool(lf and lf.is_file()),'alt':im['alt'],'locator':im['locator']})
for css in assets.rglob('*.css'):
 body=css.read_text(encoding='utf-8',errors='replace')
 for ref in re.findall(r'url\(["\']?([^"\')]+)',body,re.I):
  if ref.startswith('data:'):continue
  lf=localfile(ref);orig=norm(ref,from_url)
  images.append({'kind':'css_url','reference':ref,'asset_type':'font' if Path(ref.split('?')[0]).suffix.lower() in ('.woff','.woff2','.ttf','.otf','.eot') else 'image' if Path(ref.split('?')[0]).suffix.lower() in ('.png','.jpg','.jpeg','.gif','.webp','.svg','.avif','.bmp') else 'other','origin_url':norm(ref,from_url) if re.match(r'^https?://',ref,re.I) else None,'local_path':str(lf.relative_to(ROOT)) if lf else None,'file_exists':bool(lf and lf.is_file()),'alt':'','locator':str(css.relative_to(ROOT))})
for im in images:
 ext=Path((im.get('reference') or '').split('?')[0].split('#')[0]).suffix.lower()
 im['asset_type']='font' if ext in ('.woff','.woff2','.ttf','.otf','.eot') else 'image' if ext in ('.png','.jpg','.jpeg','.gif','.webp','.svg','.avif','.bmp') else 'other'
# Keep one record per equivalent reference/local file and preserve occurrence locators.
dedup={}
for im in images:
 key=(im['kind'],im['local_path'] or im['reference'],im['asset_type'])
 if key not in dedup:dedup[key]={**im,'occurrences':1,'locators':[im['locator']]}
 else:dedup[key]['occurrences']+=1;dedup[key]['locators'].append(im['locator'])
images=list(dedup.values())
blocks=[{'source_order':b['order'],'tag':b['tag'],'id':b['id'],'class':b['class'],'heading':b['heading'],'heading_tag':b['heading_tag'],'text':b['text'],'link_indexes':b['link_indexes']} for b in sorted(p.blocks,key=lambda b:b['order'])]
nav=[{'source_order':i+1,'variant':'mobile' if re.search(r'mobile|visible-xs',x['locator']['class']+' '+' '.join(x['locator']['classes']),re.I) else 'desktop-or-unspecified',**x} for i,x in enumerate(links) if x['location'] in ('menu','header','footer')]
INV.mkdir(parents=True,exist_ok=True)
def wjson(name,obj):(INV/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding='utf-8')
def wcsv(name,rows,fields):
 with (INV/name).open('w',encoding='utf-8-sig',newline='') as f:w=csv.DictWriter(f,fieldnames=fields,extrasaction='ignore');w.writeheader();w.writerows(rows)
wjson('pages.json',pages);wjson('links.json',links);wjson('homepage-blocks.json',blocks);wjson('images.json',images);wjson('navigation-items.json',nav)
(INV/'homepage-text.txt').write_text('\n'.join(textclean(x) for x in p.alltext if textclean(x)),encoding='utf-8')
wcsv('pages.csv',pages,['url','title','section','source','status','checked_by']);wcsv('links.csv',links,['source_url','target_url','text','location','locator','status']);wcsv('homepage-blocks.csv',blocks,['source_order','tag','id','class','heading','heading_tag','text','link_indexes']);wcsv('images.csv',images,['kind','asset_type','reference','origin_url','local_path','file_exists','occurrences','alt','locator','locators'])
meta={'source':'local Firefox saved page','saved_from_url':from_url,'snapshot_file':str(snapshot.relative_to(ROOT)),'html_bytes':len(raw),'html_sha256':hashlib.sha256(raw).hexdigest(),'snapshot_checked_pages':1,'observed_target_pages':len(targets),'outgoing_links':len(links),'navigation_items':len(nav),'homepage_blocks':len(blocks),'image_references':len(images),'existing_local_resources':sum(bool(x['file_exists']) for x in images),'missing_local_resources':sum(not x['file_exists'] for x in images),'sitemap_status':'not obtained','interpage_crawl_status':'not obtained'}
wjson('crawl-meta.json',meta)
print(json.dumps({k:meta[k] for k in ('snapshot_checked_pages','observed_target_pages','outgoing_links','navigation_items','homepage_blocks','image_references','existing_local_resources','missing_local_resources')},ensure_ascii=False))
