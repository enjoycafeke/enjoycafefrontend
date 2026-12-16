import json,pathlib,html,re
base=pathlib.Path(__file__).parent
dist=base/'dist'
branches=json.loads((base/'branches.json').read_text())
assert len({x['slug'] for x in branches})==len(branches)
template=(base/'branch.html').read_text()
cards=''
menus={}
for b in branches:
 key=b['slug'];assert re.fullmatch('[a-z0-9-]+',key)
 name=html.escape(b['name'])
 folder=dist/key
 menu=json.loads((folder/'menu.js').read_text().split('=',1)[1])
 items={x['id']:x for x in menu}
 assert len(items)==len(menu) and set(b['featured'])<=items.keys()
 for x in menu:
  assert x['n'] and x['cat'] and x['d'] and (dist/x['f']).is_file() and x['f'].startswith(key+'/')
  assert all(isinstance(p,int) and p>0 for p in x['p'])
  assert len(x['p'])<=2
 categories=len(set(x['cat'] for x in menu))
 menus[key]=items
 links=''.join(f'<a href="/{v["slug"]}/"'+(' aria-current="page"' if v==b else '')+'>'+html.escape(v['name'])+'</a>' for v in branches)
 print(name,len(items),categories)
 (folder/'index.html').write_text(template.replace("CHOICES",links).replace('BRANCHNAME',name).replace('BRANCHDATA',json.dumps(b)).replace('BRANCHPATH',key))
 cards+=f"""<a class="outlet" href="/{key}/"><img alt="" src="/{items[b['cover']]['f']}"><div><h2>{name}</h2><p>{html.escape(b['topics'])}</p><b>View menu　→</b></div></a>"""
suggestions={}
for slug,num in [('karen',15),('haile',21),('karen',48),('haile',60)]:
 item=menus[slug][num]
 cat=item['cat']
 routes=['/'+k+'/' for k,v in menus.items() if any(x['cat']==cat for x in v.values())]
 options=[dict(name=b['name'],slug=b['slug'],photos=[x['f'] for x in matches[:3]]) for b in branches if (matches:=[x for x in menus[b['slug']].values() if x['cat']==cat])]
 suggestions[cat]=dict(item,options=options,branch=next(b['name'] for b in branches if b['slug']==slug),slug=slug,routes=routes)
(dist/'index.html').write_text((base/'home.html').read_text().replace('CARDS',cards).replace('SUGGESTIONS',json.dumps(suggestions)))

catalog={key:sorted(set(x['cat'] for x in data.values())) for key,data in menus.items()}
for slug in catalog:
 page=dist/slug/'index.html'
 page.write_text(page.read_text().replace('CATALOG_DATA',json.dumps(catalog)))
