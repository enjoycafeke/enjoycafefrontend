const teaser=document.getElementById('peek')
const prefersStill=matchMedia('(prefers-reduced-motion: reduce)')
let savedPage=0, savedFilter=0, inGallery=false
const favourites=branch.featured.map(get).filter(Boolean)
const mix=[...new Set([...favourites,...cats.slice(1).map(c=>menu.find(x=>x.cat===c)),...menu])]
const highlights=mix.filter(x=>x.cat!==cats[cat]).slice(0,3)
window.updateGalleryLink=()=>document.getElementById('galleryLink').innerHTML='<span>'+highlights.map(x=>still(x,false)).join('')+'</span>Photo menu'
window.updateGalleryLink()
function tuck(){teaser.hidden=true}
function peek(){
 if(localStorage.cafeQuiet||box.open||!$('#guide').hidden||document.hidden||input.value||window.scrollY>80||document.activeElement===input||!choices.hidden)return
 teaser.innerHTML='<button class="peekOpen" onclick="openGallery()"><span>'+highlights.map(x=>still(x,false)).join('')+'</span><b>Catch your eye? <em>See it all →</em></b></button><button class="dismissPeek" aria-label="Dismiss" onclick="tuck()">✕</button>'
 teaser.hidden=false
 sessionStorage[branch.slug+'Peek']='yes'
 let wait
 function schedule(){clearTimeout(wait);wait=setTimeout(()=>{if(!teaser.matches(':focus-within,:hover'))tuck()},3600)}
 teaser.onmouseleave=schedule
 teaser.onfocusout=schedule
 schedule()
}
if(!sessionStorage[branch.slug+'Peek']&&!selected&&!prefersStill.matches)setTimeout(peek,950)
window.addEventListener('scroll',tuck,{passive:true})
document.addEventListener('pointerdown',e=>{if(!teaser.contains(e.target))tuck()})
document.addEventListener('keydown',e=>{if(e.key==='Escape')tuck()})
function openGallery(){
 pickerRoot=""
 tuck()
 hideGuide()
 savedPage=0
 savedFilter=0
 galleryView()
}
function galleryView(filter=savedFilter,restore=false){
 savedFilter=filter
 inGallery=true
 const list=(filter?menu.filter(x=>x.cat===cats[filter]):mix).filter(x=>!pickerRoot||x.p.length)
 box.innerHTML='<section class="look"><div class="lookHeader"><div class="row"><h3>'+(pickerRoot?'Pair with '+labelOf(pickerRoot):branch.name+' · Photo menu')+'</h3><button aria-label="Back to menu" onclick="box.close()">✕</button></div><div class="lookFilters">'+cats.map((c,i)=>'<button aria-pressed="'+(i===filter)+'" onclick="galleryView('+i+')">'+c+'</button>').join('')+'</div></div><div class="lookGrid">'+list.map(x=>'<button onclick="galleryDish('+x.id+')">'+still(x)+'<span>'+x.n+'</span><small>'+(x.p.length?'KES '+money(x.p[0]):'Ask our team')+'</small></button>').join('')+'</div></section>'
 if(!box.open)box.showModal()
 const button=box.querySelector('[aria-pressed=true]')
 button.focus({preventScroll:true})
 button.parentElement.scrollLeft=button.offsetLeft-10
 box.scrollTop=restore?savedPage:0
}
function galleryDish(id){
 savedPage=box.scrollTop
 trailHistory=[]
 inspectDish(id,false,pickerRoot)
}
function similar(x){
 const list=menu.filter(y=>y.cat===x.cat&&y.id!==x.id)
 return list.length?'<div class="siblings"><h3>More '+x.cat.toLowerCase()+'</h3><div class="rail">'+list.map(y=>'<button class="taste" onclick="inspectDish('+y.id+',true)">'+still(y)+'<span>'+y.n+'</span><small>'+(y.p.length?'KES '+money(y.p[0]):'Ask our team')+'</small></button>').join('')+'</div></div>':''
}
box.addEventListener('close',()=>{if(!box.open){inGallery=false;pickerRoot='';pairRoot=''}})
