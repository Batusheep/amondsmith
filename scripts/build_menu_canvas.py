"""Build a standalone, collapsible tree canvas from the proposed menu JSON."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
folder = ROOT / 'maps/proposed'
data = json.loads((folder / 'menu-tree.json').read_text(encoding='utf-8-sig'))
template = r'''<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Дерево нового меню</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#192e3d;background:#f5f7f8;font:14px/1.5 'Segoe UI',sans-serif}button,input{font:inherit}button{background:white;border:1px solid #bdcbd3;border-radius:6px;padding:7px 12px;color:#192e3d;cursor:pointer}button:hover{background:#e8f1f5}button:focus-visible,input:focus-visible{outline:3px solid #1877a3;outline-offset:3px}header{padding:18px 24px;background:white;border-bottom:1px solid #d5dfe5}h1{font-size:23px;margin:0 0 3px}header p{margin:0;color:#486172}.tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:14px}input{width:280px;padding:8px 11px;border:1px solid #8a9eab;border-radius:6px}input::placeholder{color:#576c79}.layout{display:grid;grid-template-columns:minmax(0,1fr) 300px;height:calc(100dvh - 156px);min-height:450px}#stage{overflow:hidden;position:relative;background-image:radial-gradient(#cbd7df 1px,transparent 1px);background-size:24px 24px;cursor:grab}#stage:active{cursor:grabbing}svg{display:block;width:100%;height:100%;touch-action:none}aside{background:white;border-left:1px solid #d5dfe5;padding:22px;overflow:auto}aside h2{font-size:18px;margin:0 0 12px}aside p{overflow-wrap:anywhere}aside a{color:#075b85;text-underline-offset:3px}.path{padding:12px;background:#edf3f6;white-space:pre-line}.muted{color:#486172}#status{position:absolute;bottom:12px;left:16px;background:#fff;padding:6px 12px;border:1px solid #d5dfe5;border-radius:5px;font-size:12px}.edge{fill:none;stroke:#8da5b3;stroke-width:1.6}.node{cursor:pointer}.node rect{fill:white;stroke:#9db1bd;stroke-width:1.2}.node.root rect{fill:#193e53;stroke:#193e53}.node.top rect{fill:#e2f0f7;stroke:#548da9}.node.selected rect{stroke:#00729e;stroke-width:3}.node:hover rect{stroke:#00729e;stroke-width:2}.node text{fill:#192e3d;pointer-events:none}.node.root text{fill:white}.name{font-size:13px;font-weight:600}.meta{font-size:10px;fill:#486172!important}.node.root .meta{fill:#d7e8f2!important}.toggle{font-size:20px;font-weight:400}.empty{padding:20px}@media(max-width:800px){header{padding:12px}.layout{grid-template-columns:1fr;height:auto}#stage{height:65dvh;min-height:400px}aside{border-left:0;border-top:1px solid #d5dfe5}input{width:100%}#status{max-width:90%}}
::selection{background:#b4dce9;color:#142f40}*{scrollbar-color:#91a9b8 #edf2f5}
</style></head><body>
<header><h1>Дерево нового меню</h1><p>Читайте слева направо: меню → раздел → группа → страница. Выберите узел, чтобы раскрыть ветку или открыть адрес страницы.</p>
<div class="tools"><input id="search" type="search" aria-label="Найти пункт меню" placeholder="Найти услугу или страну…"><button id="overview">Начальная структура</button><button id="branch">Выбранная ветка целиком</button><button id="all">Раскрыть всё</button><button id="fit">Вписать</button><button id="minus" aria-label="Уменьшить масштаб">−</button><button id="plus" aria-label="Увеличить масштаб">+</button></div></header>
<div class="layout"><main id="stage" aria-label="Холст дерева меню"><svg id="svg" aria-label="Дерево навигации"></svg><div id="status" role="status"></div></main><aside id="detail"></aside></div>
<script id="menu-data" type="application/json">__DATA__</script>
<script>
'use strict';
const source=JSON.parse(document.querySelector('#menu-data').textContent);
const root={label:'Новое меню',type:'group',children:[...source.top_level,source.utilities]};
const flat=[],byId=new Map(),urlCount=new Map();let sequence=0;
function prepare(n,parent=null,depth=0){n.id=String(sequence++);n.parent=parent;n.depth=depth;n.label=n.label||n.proposed_label||n.original_labels?.[0]||n.url;n.children=n.children||[];flat.push(n);byId.set(n.id,n);if(n.url)urlCount.set(n.url,(urlCount.get(n.url)||0)+1);n.children.forEach(c=>prepare(c,n,depth+1))}prepare(root);
const stage=document.querySelector('#stage'),svg=document.querySelector('#svg'),detail=document.querySelector('#detail'),ns='http://www.w3.org/2000/svg';
let expanded=new Set(),selected=root,focus=root,query='',visible=[],edges=[],scale=1,tx=30,ty=30,drag=null;
function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function el(tag,attrs={},text){let e=document.createElementNS(ns,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;return e}
function path(n){let a=[];while(n){a.unshift(n.label);n=n.parent}return a}
function descendants(n){return n.children.reduce((sum,c)=>sum+1+descendants(c),0)}
function showDetail(n){detail.innerHTML=`<h2>${esc(n.label)}</h2><p class="muted">${n.children.length?'Группа · '+n.children.length+' прямых пунктов':'Конечный пункт'} · уровень ${n.depth}</p><p class="path">${path(n).map(esc).join('\n→ ')}</p>${n.url?`<p><a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">Открыть исходную страницу</a></p><p class="muted">${esc(n.url)}</p>${urlCount.get(n.url)>1?'<p>Эта же страница есть в других ветках. Это несколько входов к одному адресу.</p>':''}`:'<p>Группа навигации. Отдельная страница под неё пока не предусмотрена.</p>'}<hr><p class="muted">Проект меню по 225 адресам из сохранённой главной. В выборку входят страницы, которые можно было обнаружить по ссылкам на ней. <a href="menu-coverage.csv">Скачать таблицу покрытия</a>.</p><p class="muted">Перетаскивайте фон для перемещения. Колёсико меняет масштаб. «Выбранная ветка целиком» показывает одну ветвь со всеми её уровнями.</p>`}
function normalize(value){return value.toLocaleLowerCase('ru').replaceAll('ё','е').trim()}
function layout(){visible=[];edges=[];let y=0;let keep=null;if(query){keep=new Set([root.id]);flat.filter(n=>[n.label,...(n.original_labels||[])].some(label=>normalize(label).includes(query))).forEach(n=>{while(n){keep.add(n.id);n=n.parent}})}
function visit(n,d){if(keep&&!keep.has(n.id))return;const children=(keep?n.children.filter(c=>keep.has(c.id)):expanded.has(n.id)?n.children:[]);n.x=d*350;visible.push(n);if(children.length){children.forEach(c=>{visit(c,d+1);edges.push([n,c])});n.y=(children[0].y+children[children.length-1].y)/2}else{n.y=y;y+=100}}
visit(query?root:focus,0)}
function wrap(s,max=32){const words=s.split(/\s+/),lines=[''];for(let w of words){let i=lines.length-1;if(lines[i]&&(lines[i]+' '+w).length>max)lines.push(w);else lines[i]+=(lines[i]?' ':'')+w}return lines}
function draw(){layout();const activeId=svg.contains(document.activeElement)?document.activeElement.dataset.nodeId:null;svg.replaceChildren();let g=el('g',{transform:`translate(${tx} ${ty}) scale(${scale})`});svg.append(g);edges.forEach(([a,b])=>g.append(el('path',{class:'edge',d:`M${a.x+270},${a.y+39} C${a.x+310},${a.y+39} ${b.x-40},${b.y+39} ${b.x},${b.y+39}`})));
visible.forEach(n=>{let group=el('g',{class:'node '+(n===root?'root ':n.depth===1?'top ':'')+(n===selected?'selected':''),transform:`translate(${n.x} ${n.y})`,role:'button',tabindex:'0','data-node-id':n.id,'aria-label':n.label+(n.children.length?', раскрыть или свернуть':''),'aria-expanded':n.children.length?String(query?edges.some(([parent])=>parent===n):expanded.has(n.id)):'false'});group.append(el('title',{},n.label));group.append(el('rect',{width:270,height:78,rx:7}));let lines=wrap(n.label);lines.slice(0,2).forEach((line,i)=>group.append(el('text',{x:12,y:22+i*17,class:'name'},line+(i===1&&lines.length>2?'…':''))));group.append(el('text',{x:12,y:64,class:'meta'},n.children.length?`УРОВЕНЬ ${n.depth} · ${n.children.length} пунктов · ${expanded.has(n.id)?'свернуть':'раскрыть'}`:`УРОВЕНЬ ${n.depth} · страница${urlCount.get(n.url)>1?' · повторный вход':''}`));if(n.children.length)group.append(el('text',{x:248,y:24,class:'toggle'},expanded.has(n.id)?'−':'+'));
function activate(){
selected=n;
if(n.children.length&&!query){
const {x,y}=n;
if(expanded.has(n.id))expanded.delete(n.id);else expanded.add(n.id);
layout();
tx+=(x-n.x)*scale;
ty+=(y-n.y)*scale;
}
showDetail(n);draw();
}
group.addEventListener('click',activate);group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate()}});g.append(group)});
if(activeId)svg.querySelector(`[data-node-id="${activeId}"]`)?.focus({preventScroll:true});
document.querySelector('#status').textContent=`${visible.length} узлов на холсте · масштаб ${Math.round(scale*100)}%${query?' · результаты поиска':''}`;if(visible.length===1&&query)document.querySelector('#status').textContent='Совпадений нет — измените запрос';}
function fit(){layout();if(!visible.length)return;const minX=Math.min(...visible.map(n=>n.x)),maxX=Math.max(...visible.map(n=>n.x+270)),minY=Math.min(...visible.map(n=>n.y)),maxY=Math.max(...visible.map(n=>n.y+78));scale=Math.min((stage.clientWidth-70)/(maxX-minX),(stage.clientHeight-70)/(maxY-minY),1.2);scale=Math.max(.025,scale);tx=(stage.clientWidth-(maxX-minX)*scale)/2-minX*scale;ty=(stage.clientHeight-(maxY-minY)*scale)/2-minY*scale;draw()}
function overview(){query='';document.querySelector('#search').value='';focus=root;expanded=new Set([root.id,...root.children.filter(n=>n.label==='Услуги').map(n=>n.id)]);selected=root;showDetail(root);fit()}
function expand(n){expanded.add(n.id);n.children.forEach(expand)}
document.querySelector('#overview').onclick=overview;document.querySelector('#fit').onclick=fit;
document.querySelector('#branch').onclick=()=>{query='';document.querySelector('#search').value='';focus=selected;expand(selected);fit()};document.querySelector('#all').onclick=()=>{focus=root;query='';document.querySelector('#search').value='';expand(root);fit()};
function zoom(factor,x=stage.clientWidth/2,y=stage.clientHeight/2){let next=Math.max(.025,Math.min(3,scale*factor));tx=x-(x-tx)*next/scale;ty=y-(y-ty)*next/scale;scale=next;draw()}
document.querySelector('#plus').onclick=()=>zoom(1.25);document.querySelector('#minus').onclick=()=>zoom(.8);
document.querySelector('#search').addEventListener('input',e=>{query=normalize(e.target.value);fit()});
stage.addEventListener('wheel',e=>{e.preventDefault();const r=stage.getBoundingClientRect();zoom(e.deltaY<0?1.12:1/1.12,e.clientX-r.left,e.clientY-r.top)},{passive:false});
stage.addEventListener('pointerdown',e=>{if(e.target.closest('.node'))return;drag={x:e.clientX,y:e.clientY,tx,ty};stage.setPointerCapture(e.pointerId)});stage.addEventListener('pointermove',e=>{if(drag){tx=drag.tx+e.clientX-drag.x;ty=drag.ty+e.clientY-drag.y;draw()}});stage.addEventListener('pointerup',()=>drag=null);stage.addEventListener('pointercancel',()=>drag=null);
window.addEventListener('resize',fit);overview();
</script></body></html>'''
output=folder/'menu-canvas.html'
output.write_text(template.replace('__DATA__',json.dumps(data,ensure_ascii=False).replace('<','\\u003c')),encoding='utf-8')
print(output)
