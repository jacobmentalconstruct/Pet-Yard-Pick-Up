"""Render a gameplay model to a self-contained, offline HTML atlas.
Usage: python render_atlas.py [--pdf] (PDF requires WeasyPrint).
Only JSON and the curated SVG asset snapshot are inputs; no game runtime dependency.
"""
import json, re, sys, html
from pathlib import Path
from xml.etree import ElementTree as ET
D=Path(__file__).resolve().parent
m=json.loads((D/'gameplay_model.json').read_text(encoding='utf-8')); assets=json.loads((D/'atlas_assets.json').read_text(encoding='utf-8'))
e=html.escape
ids={n['id'] for n in m['stages']}
assert len(ids)==len(m['stages'])
for r in m['relationships']: assert r['from'] in ids and r['to'] in ids
for a in assets.values(): ET.fromstring(a['svg'])
for n in m['stages']+m['systems']: assert all(k in assets for k in n['icons'])
def icons(n):
 out=[]
 for k in n['icons']:
  a=assets[k]; svg=re.sub(r'<svg\b', '<svg xmlns="http://www.w3.org/2000/svg"',a['svg'],count=1) if 'xmlns=' not in a['svg'].split('>')[0] else a['svg']
  # Strip presentation size so all icons fit the common illustration slots; preserve viewBox.
  head,tail=svg.split('>',1);head=re.sub(r'\s(?:width|height|class)="[^"]*"','',head);svg=head+'>'+tail
  if k=="title": svg=svg.replace('viewBox="0 0 800 800"','viewBox="0 200 800 400"')
  out.append(f'<span class="art {"wide" if k in ("desk","title") else ""}" title="{e(a["function"])} ({a["status"]})">{svg}</span>')
 return '<div class="icons">'+''.join(out)+'</div>'
def evidence(n):
 return ' · '.join(f'<a href="{e(a["code"])}">§{e(a["rules_section"])}{" / code" if a["basis"]=="source checked" else ""}</a>' if a['basis']=='source checked' else f'<a href="{e(m["sources"]["rules"])}">§{e(a["rules_section"])}</a>' for a in n['evidence'])
def stage(n,i):
 return f'<article class="stage"><div class="eyebrow"><span>{i:02d} / EXPERIENCE</span><span>{"SOURCE CHECKED" if n["status"]=="checked" else "DOCUMENTED"}</span></div><h3>{e(n["title"])}</h3>{icons(n)}<p>{e(n["action"])}</p><p class="decision"><b>Decide:</b> {e(n["decision"])}</p><p class="out"><b>Result:</b> {e(n["outcome"])}</p><div class="evidence">{evidence(n)}</div></article>'
def system(n):
 return f'<article class="system"><div class="eyebrow">{e(n["id"].upper())} <span>{e(n["status"].upper())}</span></div><div class="systemtitle"><h3>{e(n["title"])}</h3>{icons(n)}</div><p>{e(n["description"])}</p><div class="io"><span>{e(n["inputs"])}</span><b>→</b><span>{e(n["outputs"])}</span></div><div class="connect"><b>Connects:</b> {e(n["connections"])}</div><div class="evidence">{evidence(n)}</div></article>'
def footer(i):return f'<footer><span>PLAYTHROUGH ATLAS  /  REVISION {e(m["source_commit"])}  /  {e(m["as_of"])}</span><span>{i} / 2</span></footer>'
css='''@page{size:A4 landscape;margin:0;background:#f7f5e9}*{box-sizing:border-box}html{background:#e2e8dc}body{margin:0;font-family:system-ui,DejaVu Sans,sans-serif;color:#293d31;font-size:12px;line-height:1.36}a{color:#416e59;text-decoration:none;border-bottom:1px dotted #75947a}.page{width:297mm;min-height:210mm;background:#f7f5e9;padding:6mm 10mm 5mm;margin:12px auto;break-after:page;display:block}.page:last-child{break-after:auto}.head{display:flex;align-items:flex-end;justify-content:space-between;border-bottom:2px solid #a6b796;padding-bottom:8px;margin-bottom:10px}.brand{font-weight:800;text-transform:uppercase;letter-spacing:2px;color:#658064;font-size:11px}.head h1{font-size:29px;letter-spacing:-1px;margin:1px 0;color:#244d37;line-height:1.13}.head p{margin:4px 0 0;color:#4a6653;font-size:13px}.version{text-align:right;font-size:10px;color:#61735d;max-width:220px}.grid{display:grid;align-items:stretch;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.stage,.system{border:1px solid #b2c3a7;border-radius:9px;background:#fffdf6;padding:7px 10px;break-inside:avoid;position:relative;min-width:0}.eyebrow{color:#67806a;font-size:9px;font-weight:700;letter-spacing:.65px;display:flex;justify-content:space-between;gap:5px}.eyebrow span:last-child{font-size:8.5px;font-weight:600;letter-spacing:.2px}.stage h3,.system h3{font-size:17px;letter-spacing:-.3px;line-height:1.15;margin:4px 0 5px;color:#294d36}.icons{height:44px;display:flex;gap:5px;align-items:center;margin:1px 0 8px;color:#385b43}.art{width:42px;height:42px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.art.wide{width:150px}.art svg{width:100%;height:100%;display:block}.stage p,.system p{margin:2px 0;font-size:11.2px;line-height:1.33}.decision{color:#6a4a2f}.out{color:#31563c}.evidence{font-size:8.8px;color:#66816a;margin-top:6px}.flow{display:flex;align-items:center;justify-content:space-between;padding:6px 10px;background:#315b43;color:#fffaf1;border-radius:6px;margin:0 0 9px;font-size:11px;gap:10px}.flow b{font-size:12px}.flow .ar{color:#c0d6ac;font-size:15px}.loopstrip{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin:6px 0}.loopstrip>div{border-top:2px solid #8ba87a;padding:5px 4px;font-size:10.7px;line-height:1.3}.loopstrip strong{color:#315b43}.career{background:#e7eddb;border-radius:7px;padding:7px 10px;font-size:11px;line-height:1.35;margin-bottom:6px}.systemtitle{display:block}.systemtitle h3{flex:1}.systemtitle .icons{height:30px;gap:3px;margin-bottom:4px}.systemtitle .art{width:30px;height:30px}.system p{min-height:0}.io{display:flex;align-items:center;gap:5px;background:#e9efdf;border-radius:5px;padding:5px;margin:6px 0;font-size:10px;line-height:1.2}.io span{flex:1}.io b{color:#719367}.connect{font-size:10px;color:#536d57}.sectionlabel{margin:9px 0 5px;font-size:10px;letter-spacing:1px;font-weight:800;text-transform:uppercase;color:#61765e}.future{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}.future article{border:1px dashed #ad976e;border-radius:6px;background:#fbf2dd;padding:7px 8px;font-size:10px;line-height:1.26;color:#594d36}.future h4{font-size:12px;margin:2px 0;color:#795b31}.future small{font-size:8.5px;font-weight:bold;text-transform:uppercase;letter-spacing:.4px}.notes{font-size:9px;line-height:1.3;color:#64715f;margin:6px 0 2px}.notes p{margin:2px 0}footer{margin-top:8px;border-top:1px solid #c4cfb9;padding-top:5px;display:flex;justify-content:space-between;letter-spacing:.5px;font-size:9px;color:#60725c}@media print{html{background:white}.page{margin:0;width:auto;min-height:0;height:auto}}@media screen and (max-width:1123px){.page{width:100%;min-height:auto;margin:0 auto 12px;padding:20px}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.future{grid-template-columns:repeat(2,minmax(0,1fr))}}@media screen and (max-width:600px){.grid,.future,.loopstrip{grid-template-columns:1fr}.head{align-items:flex-start;gap:8px;flex-direction:column}.version{text-align:left}.flow{flex-wrap:wrap}.page{padding:12px}.system p{min-height:0}}'''
# Top row is normal sequence; lower row is branches / day closure. Explicit loops are derived from relationship records.
stages=''.join(stage(n,i+1) for i,n in enumerate(m['stages']))
rel={ (r['from'],r['to']):r['label'] for r in m['relationships'] }
flow='<div class="flow">'+''.join(f'<b>{e(x["label"])}</b>'+ (f'<span class="ar">{e(x["connector"])}</span>' if x['connector'] else '') for x in m['overview_flow'])+'</div>' 
loops='<div class="loopstrip">'+''.join(f'<div><strong>{e(r["label"])}</strong><br>{e(r["description"])}</div>' for r in m['feedback_loops'])+'</div>'
future=''.join(f'<article><small>{e(n["status"])}</small><h4>{e(n["title"])}</h4>{e(n["description"])}</article>' for n in m['future'])
rels='<div class="notes"><b>Transitions:</b> '+ ' · '.join(e(next(n['title'] for n in m['stages'] if n['id']==r['from']))+' → '+e(next(n['title'] for n in m['stages'] if n['id']==r['to']))+' ('+e(r['label'])+')' for r in m['relationships'] if r['kind'] in ('loop','optional'))+'</div>'
head=lambda t,sub:f'<header class="head"><div><div class="brand">{e(m["title"])} / {e(m["subtitle"])}</div><h1>{t}</h1><p>{e(sub)}</p></div><div class="version">{e(m["tagline"])}<br><a href="{e(m["sources"]["code"])}">Source revision {e(m["source_commit"])}</a></div></header>'
body=f'<section class="page">{head("A day in the business",m["premise"])}{flow}<div class="grid">{stages}</div>{rels}{loops}<div class="career"><b>Across a career:</b> {e(m["career_summary"])} <b>Artwork:</b> {e(m["artwork_note"])}</div>{footer(1)}</section>'
body+=f'<section class="page">{head("What makes the game work","Six connected simulation systems turn player choices into economic and career consequences.")}<div class="grid">'+''.join(system(n) for n in m['systems'])+f'</div><div class="sectionlabel">Next development milestone — not live gameplay at this revision</div><div class="future">{future}</div><div class="notes"><b>Evidence &amp; maintenance:</b> <a href="{e(m["sources"]["rules"])}">GAME_RULES.md</a> · <a href="{e(m["sources"]["code"])}">index.html</a> · supplied SVG library. '+e(m['notes'][1])+' '+e(m['notes'][4])+'</div>'+footer(2)+'</section>'
output='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+e(m['title']+' — '+m['subtitle'])+'</title><style>'+css+'</style></head><body>'+body+'</body></html>'
(D/'gameplay_atlas.html').write_text(output,encoding='utf-8')
if '--pdf' in sys.argv:
 from weasyprint import HTML
 HTML(string=output).write_pdf(D/'gameplay_atlas.pdf')
print('Rendered atlas:',D/'gameplay_atlas.html')
