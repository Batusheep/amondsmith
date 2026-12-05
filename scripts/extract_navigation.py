"""Recover homepage navigation hierarchy from a local saved DOM snapshot."""
import json,re
from collections import Counter,defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin,urlsplit,urlunsplit,parse_qsl,urlencode
ROOT=Path(__file__).resolve().parents[1]; SRC=ROOT/'research/sources/homepage-firefox'; INV=ROOT/'research/inventory'
m=json.loads((SRC/'manifest.json').read_text(encoding='utf-8-sig')); file=SRC/m['html']; BASE='https://amondsmith.com/'
class Tree(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.trees=[];self.root=None;self.lis=[];self.a=None
 def handle_starttag(self,t,attrs):
  a=dict(attrs);classes=a.get('class','');self.stack.append((t,a))
  if t=='ul' and 'sidebar-menu-main' in classes.split():
   self.root={'container':'sidebar-menu-main','variant':'mobile' if re.search(r'mobile|visible-xs',' '.join(x[1].get('class','') for x in self.stack[:-1]),re.I) else 'desktop-or-unspecified','ancestor_classes':[x[1].get('class','') for x in self.stack[:-1]],'items':[]};self.trees.append(self.root)
  if t=='li' and self.root:
   node={'label':'','anchors':[],'children':[],'class':classes}
   (self.lis[-1]['children'] if self.lis else self.root['items']).append(node);self.lis.append(node)
  if t=='a' and self.lis and a.get('href') is not None:self.a={'href':a['href'],'parts':[],'node':self.lis[-1]}
 def handle_data(self,d):
  if self.a:self.a['parts'].append(d)
 def handle_endtag(self,t):
  if t=='a' and self.a:
   raw=self.a['href'];u=urljoin(BASE,raw);p=urlsplit(u);text=re.sub(r'\s+',' ',' '.join(self.a['parts'])).strip()
   if p.scheme in ('http','https') and p.hostname and p.hostname.lower() in ('amondsmith.com','www.amondsmith.com'):
    q=[(k,v) for k,v in parse_qsl(p.query,keep_blank_values=True) if not k.lower().startswith('utm_')]
    u=urlunsplit(('https','amondsmith.com',p.path or '/',urlencode(q,doseq=True),''));self.a['node']['anchors'].append({'url':u,'text':text})
    if text and not self.a['node']['label']:self.a['node']['label']=text
   self.a=None
  if t=='li' and self.lis:self.lis.pop()
  if t=='ul' and self.root and 'sidebar-menu-main' in dict(self.stack[-1][1]).get('class','').split():self.root=None
  if self.stack:
   for i in range(len(self.stack)-1,-1,-1):
    if self.stack[i][0]==t:self.stack=self.stack[:i];break
def all_urls(node):
 out=[a['url'] for a in node['anchors']]
 for c in node['children']:out+=all_urls(c)
 return out
def clean_tree(n):
 return {'label':n['label'] or '(без названия)','anchors':n['anchors'],'unique_internal_urls':len(set(all_urls(n))),'children':[clean_tree(c) for c in n['children']]}
p=Tree();p.feed(file.read_text(encoding='utf-8',errors='replace'))
for tr in p.trees:tr['items']=[clean_tree(x) for x in tr['items'] if all_urls(x)]
out={'source':'local Firefox HTML snapshot','menu_roots':p.trees}
(INV/'navigation-tree.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
# Summary counts per repeated menu variant and top-level label; preserve alternate labels.
summ=[]
for tr in p.trees:
 for item in tr['items']:summ.append({'variant':tr['variant'],'top_label':item['label'],'unique_internal_urls':item['unique_internal_urls']})
print(json.dumps({'menu_roots':len(p.trees),'variants':dict(Counter(x['variant'] for x in p.trees)),'top_level_occurrences':len(summ),'top_levels':summ[:50]},ensure_ascii=False))
