const $=s=>document.querySelector(s),icons={heart:'M12 21 3 12C-3 4 7 0 12 6C17 0 27 4 21 12Z',bag:'M4 7H20L21 22H3ZM8 9V6a4 4 0 0 1 8 0v3',pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',list:'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',star:'M12 2Q12 12 2 12Q12 12 12 22Q12 12 22 12Q12 12 12 2Z'}
function icon(k){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[k]+'"/></svg>'}
$('.location').insertAdjacentHTML('afterbegin',icon('pin'))
$('#search').innerHTML=icon('search')+'<input type=search placeholder="Search" aria-label="Search the menu">'
$('#browse').innerHTML=icon('list')+'Categories'
const cats=['All items',...new Set(menu.map(x=>x.cat))],input=$('input'),box=$('dialog'),get=i=>menu.find(x=>x.id==i),money=n=>n.toLocaleString('en-KE')
let cat=0,likes=new Set(JSON.parse(localStorage[branch.slug+"Likes"]||'[]')),order=JSON.parse(sessionStorage[branch.slug+"Bag"]||"{}"),size=0,timer,shown
function head(){
 sessionStorage[branch.slug+"Bag"]=JSON.stringify(order)
 $('#saved').innerHTML=icon('heart')+'<span>Saved</span>'+(likes.size?'<i class=filled></i>':'')
 $('#saved').ariaLabel='Saved favourites'
 $('#bag').innerHTML=icon('bag')+'Bag'+(Object.keys(order).length?'<i class=filled></i>':'')
}
function notify(t){clearTimeout(timer);$('#toast').textContent=t;timer=setTimeout(()=>$('#toast').textContent='',1800)}
function like(i){if(likes.has(i))likes.delete(i);else {likes.add(i);Cafe.log("Like",i)};localStorage[branch.slug+"Likes"]=JSON.stringify([...likes]);head();if(cat===-1)return render();const h=$('#h'+i);h.classList.toggle('on',likes.has(i));h.setAttribute('aria-pressed',likes.has(i))}
function controls(x,root=""){
 const s=x.p.length===2?size:0,key=x.id+'-'+s
 if(!x.p.length)return '<div class="bottom row pending">Ask the '+branch.name+' team for the price</div>'
 return (root?mealNote(root,x):'')+(x.p.length===2?'<div class=options>'+['Small','Double'].map((a,i)=>'<button class="'+(i===size?'active':'')+'" onclick="size='+i+';refresh('+x.id+')">'+a+' · '+x.p[i]+'</button>').join('')+'</div>':'')+'<div class="bottom row"><div class=price><small>KES</small>'+money(x.p[s])+'</div>'+(root?linkButton(root,x):quantity(key))+'</div>'
}
function quantity(k){return order[k]?'<div class="qty row"><button aria-label="Remove one" onclick="adjust(\''+k+'\',-1)">−</button>'+order[k]+'<button aria-label="Add one" onclick="adjust(\''+k+'\',1)">+</button></div>':'<button class=red onclick="adjust(\''+k+'\',1)">＋ Add to bag</button>'}
function refresh(i){const el=$('#c'+i);if($('#modalc'+i))$('#modalc'+i).innerHTML=controls(get(i),pairRoot);if(el)el.innerHTML=controls(get(i));head()}
let guidePosition=0
const follow={
 Breakfast:['Something to sip?','Coffee & tea','Shakes & smoothies','Bakery'],
 'Coffee & tea':['A bite with your coffee?','Bakery','Cakes','Snacks'],
 'Shakes & smoothies':['Fancy a savoury bite?','Snacks','Burgers & wraps','Combos'],
 Cakes:['Coffee with your cake?','Coffee & tea','Bakery','Shakes & smoothies'],
 Bakery:['What’s in your cup?','Coffee & tea','Shakes & smoothies','Cakes'],
 Mains:['Room for dessert?','Cakes','Shakes & smoothies','Bakery'],
 'Burgers & wraps':['Make it a meal','Fries & sides','Shakes & smoothies','Combos'],
 Snacks:['Stay for lunch?','Mains','Burgers & wraps','Combos'],
 'Fries & sides':['Pick a main','Burgers & wraps','Mains','Pasta'],
 Pasta:['Something sweet?','Cakes','Shakes & smoothies','Bakery'],
 Coolers:['Something to share?','Snacks','Combos','Mains'],
 Combos:['A sweet finish?','Cakes','Bakery','Shakes & smoothies']
}
function guide(c){return follow[c]||['What looks good?','Breakfast','Mains','Cakes']}
function journeyEnd(){
 if(!shown.length||input.value.trim())return ''
 const [prompt,...keys]=guide(cats[cat])
 return '<section class="journey"><h3>'+prompt+'</h3><div>'+keys.filter(c=>cats.includes(c)).map(c=>{
 const item=menu.find(x=>x.cat===c)
 return '<button onclick="choose('+cats.indexOf(c)+')">'+still(item)+'<span>'+c+' →</span></button>'
 }).join('')+'</div></section>'
}
function hideGuide(){const bar=$('#guide');bar.hidden=true;bar.innerHTML=''}
function added(x,root){
 const picks=pairings(x,12).filter(y=>y.id!==itemOf(root).id&&!extrasOf(root).some(k=>itemOf(k).id===y.id))
 guidePosition=window.scrollY;const inside=box.open&&box.querySelector('.closeup')
 const bar=inside?$('#detailGuide'):$('#guide')
 if(!bar)return;bar.classList.remove('tucked')
 
 bar.hidden=false
 bar.innerHTML='<div class="row"><b>✓ '+(extrasOf(root).length?'Paired · KES '+money(mealTotal(root)):'Added to bag')+'</b><button onclick="showBag()">View bag →</button><button aria-label="Keep browsing" onclick="this.closest(\'.guided\').hidden=true">✕</button></div>'+
 '<div class="rollTools"><button class="browseMore" onclick="buildMeal(\''+root+'\')">Browse & search pairings</button>'+rollButtons()+'</div>'+
 '<div class="suggest rotating">'+picks.map(y=>'<button onclick="buildMeal(\''+root+'\','+y.id+')">'+still(y,false)+'<span>'+y.n+'</span></button>').join('')+'</div>'
 if(typeof updatePause==="function")updatePause()
 if(inside)bar.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
let pairRoot='',pickerRoot=''
function itemKey(x){return x.id+'-'+(x.p.length===2?size:0)}
function itemOf(key){return get(key.split(':').pop().split('-')[0])}
function priceOf(key){return itemOf(key).p[Number(key.split('-').pop())]}
function labelOf(key){const x=itemOf(key);return x.n+(x.p.length===2?(key.endsWith('-1')?' · Double':' · Small'):'')}
function extrasOf(root){return Object.keys(order).filter(k=>k.startsWith(root+':'))}
function mealTotal(root){return [root,...extrasOf(root)].reduce((sum,k)=>sum+priceOf(k)*(order[k]||0),0)}
function addChoice(root,id){
 if(!root||!itemOf(root).p.length)return inspectDish(id)
 inspectDish(id,false,root)
}
function linkButton(root,x){
 const k=root+':'+itemKey(x)
 if(order[k])return quantity(k)
 return '<button class="red" onclick="adjust(\''+k+'\',1)">'+(order[root]?'＋ Pair with meal':'＋ Add meal')+'</button>'
}
function mealNote(root,x){
 const active=order[root]
 const k=root+':'+itemKey(x)
 const sum=mealTotal(root)+(active?0:priceOf(root))+(order[k]?0:priceOf(k))
 return '<div class="mealNote"><span>'+(order[k]?'Paired with ': 'Pair with ')+labelOf(root)+'</span><b>'+(order[k]?'Meal':'Together')+' · KES '+money(sum)+'</b></div>'
}
function adjust(k,d){if(d>0)Cafe.log("Add",itemOf(k).id)
 const root=k.split(':')[0],before=order[k]||0
 if(!before&&d<0)return
 if(d>0&&k!==root&&!order[root])order[root]=1
 if(k===root&&before===1&&d<0&&extrasOf(root).length){
  if(!confirm('Remove '+labelOf(root)+' and its pairings from your bag?'))return
  for(const extra of extrasOf(root))delete order[extra]
 }
 if(!(order[k]=before+d))delete order[k]
 refresh(itemOf(root).id)
 if(k!==root)refresh(itemOf(k).id)
 if(box.open&&!box.querySelector('.closeup'))return showBag()
 if(!before&&d>0)return added(itemOf(k),root)
 if(box.open&&$('#detailGuide')&&!$('#detailGuide').hidden&&order[k])added(itemOf(k),root)
 if(!order[k]){hideGuide();if($('#detailGuide'))$('#detailGuide').hidden=true}
 if(!box.open)notify(d>0?'Added to bag':'Bag updated')
}
function pickExtra(root){buildMeal(root)}
function bagLine(k){
 const x=itemOf(k)
 return '<div class="line row"><img alt="" src="'+x.f+'"><b>'+labelOf(k)+'<small>KES '+money(priceOf(k)*order[k])+'</small></b>'+quantity(k)+'</div>'
}
function showBag(){
 pickerRoot=''
 let total=0,rows=''
 for(const root of Object.keys(order).filter(k=>!k.includes(':'))){
  const extra=extrasOf(root),subtotal=mealTotal(root)
  total+=subtotal
  rows+='<section class="meal">'+bagLine(root)+'<div class="extras">'+extra.map(bagLine).join('')+'</div>'+
  '<button class="goCat" onclick="pickExtra(\''+root+'\')">＋ '+(extra.length?'Add another pairing':'Add a pairing')+'</button>'+
  (extra.length?'<div class="row mealSum">Meal subtotal <b>KES '+money(subtotal)+'</b></div>':'')+'</section>'
 }
 modal('Your bag · '+branch.name,rows?rows+'<p class=row><b>Total</b><b>KES '+money(total)+'</b></p><div class="paybar"><button onclick="box.close()">Continue browsing</button><button class="red" onclick="Cafe.checkout()">Checkout & pay →</button></div>':'<p>Your bag is empty. Add a dish from the menu.</p>')
}
const drinks=['Coffee & tea','Coolers','Shakes & smoothies']
function pairings(x,limit=6){
 const groups=drinks.includes(x.cat)?['Bakery','Cakes','Snacks','Breakfast']:
 ['Breakfast','Bakery','Cakes'].includes(x.cat)?['Coffee & tea','Shakes & smoothies','Bakery','Snacks','Cakes']:
 ['Coolers','Fries & sides','Shakes & smoothies','Cakes','Coffee & tea']
 const choices=groups.filter(c=>c!==x.cat).map(c=>menu.filter(y=>y.cat===c&&y.p.length&&!/irish coffee|cocktail|mojito/i.test(y.d)))
 const result=[]
 for(let r=0;r<menu.length&&result.length<limit;r++){
  for(const a of choices){
   if(r<a.length)result.push(a[(x.id+r)%a.length])
  }
 }
 return result.slice(0,limit)
}
function still(x,lazy=true){
 return '<img '+(lazy?'loading="lazy" ':'')+'src="'+x.f+'" alt="'+x.n+'" decoding="async">'
}
function poster(x,j){
 return '<article id="p'+x.id+'"><button style="--portrait:url('+x.f+')" class="foodShot '+(x.ar<.77?'tall':'')+'" aria-label="View '+x.n+'" onclick="inspectDish('+x.id+')">'+still(x,j>3)+'</button>'+
 '<button id=h'+x.id+' class="heart '+(likes.has(x.id)?'on':'')+'" aria-label="Save '+x.n+'" aria-pressed="'+likes.has(x.id)+'" onclick="like('+x.id+')">'+icon('heart')+'</button>'+
 '<div class=copy><h2><button onclick="inspectDish('+x.id+')">'+x.n+'</button></h2><div id=c'+x.id+'>'+controls(x)+'</div></div></article>'
}
function tasteTile(x,asPair=false){
 const action=asPair?"addChoice(pairRoot||itemKey(focusDish),"+x.id+")":"inspectDish("+x.id+")"
 return '<button class="taste" aria-label="'+x.n+' · KES '+money(x.p[0])+'" onclick="'+action+'">'+still(x)+'<span>'+x.n+'</span><small>KES '+money(x.p[0])+'</small></button>'
}
function moreToTry(){
 if(cat<0||input.value.trim()||!shown.length)return ''
 const c=cats[cat]
 const picks=[]
 for(const group of new Set([...(c==='Breakfast'?['Burgers & wraps','Mains']:guide(c).slice(1)),'Burgers & wraps','Mains','Combos','Shakes & smoothies','Cakes','Pasta','Breakfast','Snacks','Coffee & tea','Bakery'])){
  if(c===group)continue
  const a=menu.filter(x=>x.cat===group&&x.p.length&&!shown.slice(0,4).includes(x))
  if(a.length)picks.push(a[0])
 }
 if(!picks.length)return ''
 return '<section class="trail"><div class=row><h3>'+(c==='Breakfast'?'Tempted by lunch?':guide(c)[0]==='Room for dessert?'?'A sweet finish?':'You might also like')+'</h3><div class=row><button aria-label="Previous dishes" onclick="slideRail(-1)">←</button>'+pauseButton()+'<button aria-label="More dishes" onclick="slideRail(1)">→</button></div></div><div class="rail rotating">'+picks.map(x=>tasteTile(x)).join('')+'</div></section>'
}
function slideRail(dir){
 const rail=$('.trail .rail')
 rail.scrollBy({left:dir*rail.clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
let focusDish,deck=[],trailHistory=[]
function inspectDish(id,step=false,root=""){
 hideGuide()
 const x=get(id)
 if(!box.open){trailHistory=[];pickerRoot=''}
 if(!step){
  if(box.open&&box.querySelector('.closeup')&&focusDish)trailHistory.push({id:focusDish.id,root:pairRoot,size})
  deck=!inGallery&&shown.includes(x)?shown:menu.filter(y=>y.cat===x.cat)
 }
 if(!step)pairRoot=root
 focusDish=x;Cafe.log("View",id)
 const other=pairings(x).filter(y=>!pairRoot||y.id!==itemOf(pairRoot).id)
 const label=trailHistory.length?'← Back to dish':inGallery?'← Photo menu':'← Back to menu'
 const arrows=deck.length>1?'<button aria-label="Previous dish" onclick="nextDish(-1)">←</button><button aria-label="Next dish" onclick="nextDish(1)">→</button>':''
 const varieties=similar(x)
 const pairs=x.p.length?'builder':''
 const tabs=[['Similar',varieties],['Pair with',pairs],['Details','<p>'+x.d+'</p>']].filter(t=>t[1])
 box.innerHTML='<article class="closeup"><div class="topline row"><button onclick="returnDish()">'+label+'</button>'+arrows+'<button aria-label="Close" onclick="box.close()">✕</button></div>'+
 '<div class="bite"><div class="largeShot">'+still(x,false)+'</div><div><button class="goCat" onclick="choose('+cats.indexOf(x.cat)+')">'+x.cat+' ↗</button><h2>'+x.n+'</h2></div></div>'+
 '<section class="details"><div id="modalc'+id+'">'+controls(x,pairRoot)+'</div><aside class="guided" id="detailGuide" hidden aria-live="polite"></aside>'+
 '<div class="biteTabs">'+tabs.map(([name],i)=>'<button aria-pressed="'+(i===0)+'" onclick="biteTab('+i+')">'+name+'</button>').join('')+'</div>'+
 tabs.map(([,html],i)=>'<div class="bitePanel" '+(i?'hidden':'')+'>'+(html==='builder'?'':html)+'</div>').join('')+'</section></article>'
 if(!box.open)box.showModal()
 box.scrollTop=0
 if(x.p.length&&!pairRoot)box.querySelector('.biteTabs').insertAdjacentHTML('beforebegin','<div class="paybar quick"><button onclick="showBag()">View bag</button><button class="red" onclick="Cafe.buy('+id+')">Order now →</button></div>')
 const shot=box.querySelector('.largeShot')
 let start
 shot.ontouchstart=e=>{start=e.touches[0]}
 shot.ontouchend=e=>{
  if(!start||deck.length<2)return
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)nextDish(dx<0?1:-1)
 }
}
function nextDish(dir){inspectDish(deck[(deck.indexOf(focusDish)+dir+deck.length)%deck.length].id,true)}
function returnDish(){
 if(!trailHistory.length)return inGallery?galleryView(savedFilter,true):box.close()
 const prior=trailHistory.pop(),id=prior.id,x=get(id);pairRoot=prior.root;size=prior.size
 deck=!inGallery&&shown.includes(x)?shown:menu.filter(y=>y.cat===x.cat)
 inspectDish(id,true)
}
box.addEventListener('keydown',e=>{
 if(!box.querySelector('.closeup'))return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();nextDish(e.key==='ArrowRight'?1:-1)}
})
function render(){
 hideGuide()
 const currentCategory=cat>0?cats[cat]:''
 document.querySelectorAll('#choices a').forEach(link=>{
  const slug=link.pathname.split('/')[1]
  const match=currentCategory && catalog[slug]?.includes(currentCategory)
  link.search=match?'?category='+encodeURIComponent(currentCategory):''
  if(!link.hasAttribute('aria-current')){
   link.querySelector('small')?.remove()
   if(currentCategory){
    const note=document.createElement('small')
    note.textContent=match?currentCategory:'Full menu'
    link.append(note)
   }
  }
 })

 head()
 const q=input.value.toLowerCase().trim()
 shown=menu.filter(x=>(cat===0|| (cat===-1?likes.has(x.id):x.cat===cats[cat]))&&[x.n,x.d,x.cat].join(' ').toLowerCase().includes(q))
 if(!cat&&!q){const first=branch.featured;shown.sort((a,b)=>(first.indexOf(a.id)+1||99)-(first.indexOf(b.id)+1||99))}
 $('#tabs').innerHTML=cats.map((c,i)=>'<button class="'+(cat===i?'active':'')+'" onclick="choose('+i+')">'+c+'</button>').join('')
 const active=$('nav .active');if(active)$('#tabs').scrollLeft=active.offsetLeft-3
 $('#info').innerHTML='<b>'+(cat===-1?'Saved':q?'Search results':cats[cat])+'</b><button id="galleryLink" onclick="openGallery()">Photo menu</button>'+(shown.length?'<button onclick="surprise()">'+icon('star')+'Surprise me</button>':'')
 if(typeof window.updateGalleryLink==='function')window.updateGalleryLink()
 $('main').innerHTML=shown.map(poster).join('')+moreToTry()+journeyEnd()||'<div class=empty>'+(cat===-1?'Tap a heart to save a favourite.':'No matching dishes here.')+'<button class=red onclick="choose(0)">See all items</button></div>'
 if(typeof updatePause==="function")updatePause()
 

}
function choose(i){Cafe.log("Category",null,cats[i]);cat=i;input.value='';history.replaceState(null,'',location.pathname+(cat>0?'?category='+encodeURIComponent(cats[cat]):''));box.close();render();window.scrollTo(0,0)}
function favorites(){choose(cat===-1?0:-1)}
input.oninput=()=>{cat=0;history.replaceState(null,'',location.pathname);render()}
function modal(t,content){inGallery=false;hideGuide();box.scrollTop=0;box.innerHTML='<div class=row><h3>'+t+'</h3><button onclick="box.close()" aria-label="Close">✕</button></div>'+content;if(!box.open)box.showModal()}
function categories(){modal('Categories',cats.map((c,i)=>{const a=menu.filter(x=>!i||x.cat===c);return '<button class="line row" onclick="choose('+i+')"><img alt="" src="'+a[0].f+'"><b>'+c+'</b>›</button>'}).join(''))}
let lastPick
function surprise(){const list=shown.filter(x=>x.id!==lastPick);const pick=list[Math.floor(Math.random()*list.length)]||shown[0];lastPick=pick.id;Cafe.reveal(pick)}
const trigger=$('.location'), choices=$('#choices')
function toggleBranch(open){
 choices.hidden=!open
 trigger.setAttribute('aria-expanded',String(open))
}
trigger.onclick=()=>toggleBranch(choices.hidden)
document.addEventListener('click',e=>{
 if(!e.target.closest('.switcher'))toggleBranch(false)
})
document.addEventListener('focusin',e=>{if(!e.target.closest('.switcher'))toggleBranch(false)})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!box.open)hideGuide()
 if(e.key==='Escape'&&!choices.hidden){toggleBranch(false);trigger.focus()}
})
choices.querySelector('[aria-current]').onclick=e=>{e.preventDefault();toggleBranch(false);trigger.focus()}
const query=new URLSearchParams(location.search)
const selected=get(query.get('dish'))
cat=Math.max(0,cats.indexOf(selected?.cat||query.get('category')))

render()
if(selected){
 const target=$('#p'+selected.id)
 $('main').prepend(target)
}
window.addEventListener('scroll',()=>{
 const bar=$('#guide')
 if(!bar.hidden&&Math.abs(window.scrollY-guidePosition)>125&&!bar.contains(document.activeElement))bar.classList.add('tucked')
},{passive:true})

function biteTab(index){
 if(box.querySelectorAll('.biteTabs button')[index].textContent==='Pair with')return buildMeal(pairRoot||itemKey(focusDish))
 box.querySelectorAll('.biteTabs button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
 box.querySelectorAll('.bitePanel').forEach((panel,i)=>panel.hidden=i!==index)
}
function pauseButton(){return '<button class="pauseRoll" aria-label="Pause suggestions" onclick="toggleRoll(this)">Ⅱ</button>'}
function rollButtons(){return '<div class="rollActions"><button aria-label="Previous suggestion" onclick="shiftRoll(this,-1)">‹</button>'+pauseButton()+'<button aria-label="Next suggestion" onclick="shiftRoll(this,1)">›</button></div>'}
