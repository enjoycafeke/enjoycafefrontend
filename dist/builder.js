const editor=document.createElement('dialog')
editor.id='mealBuilder'
editor.setAttribute('aria-label','Build your meal')
document.body.append(editor)
const field=s=>editor.querySelector(s)
let mealKey,draft,filterCat='',recommended=[]
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
let stopped=reduceMotion.matches
function updatePause(){
 document.querySelectorAll('.pauseRoll').forEach(b=>{
  b.textContent=stopped?'▶':'Ⅱ'
  b.setAttribute('aria-label',stopped?'Play suggestions':'Pause suggestions')
 })
}
function toggleRoll(){stopped=!stopped;updatePause()}
function shiftRoll(button,direction){
 const container=button.closest('.guided,.recommend')
 rotate(container.querySelector('.rotating'),direction)
}
function rotate(track,d){
 if(!track?.firstElementChild)return
 const width=track.firstElementChild.getBoundingClientRect().width+parseFloat(getComputedStyle(track).columnGap||0)
 const max=track.scrollWidth-track.clientWidth
 let left=track.scrollLeft+d*width
 if(d>0&&track.scrollLeft>=max-2)left=0
 if(d<0&&track.scrollLeft<=2)left=max
 track.scrollTo({left,behavior:reduceMotion.matches?'instant':'smooth'})
}
let holdUntil=0
document.addEventListener('pointerdown',e=>{if(e.target.closest('.rotating'))holdUntil=Date.now()+6500})
setInterval(()=>{
 if(stopped||document.hidden||Date.now()<holdUntil)return
 document.querySelectorAll('.rotating').forEach(track=>{
  if(track.closest('dialog')!==(editor.open?editor:box.open?box:null))return
  const r=track.getBoundingClientRect()
  if(!r.width||r.bottom<0||r.top>innerHeight||track.matches(':hover,:focus-within'))return
  rotate(track,1)
 })
},3400)
function buildMeal(root,first){
 if(!itemOf(root).p.length)return
 mealKey=root
 draft={}
 for(const key of extrasOf(root))draft[key.split(':')[1]]=order[key]
 filterCat=''
 recommended=pairings(itemOf(root),15).filter(y=>y.id!==itemOf(root).id)
 if(first){
  const x=get(first)
  recommended=[x,...recommended.filter(y=>y!==x)]
  if(x.p.length===1&&!draft[first+'-0'])draft[first+'-0']=1
 }
 editor.innerHTML='<div class="buildHead"><img src="'+itemOf(root).f+'" alt=""><div><small>Build your meal</small><h3>'+labelOf(root)+'</h3></div><button aria-label="Cancel changes" onclick="editor.close()">✕</button></div>'+
 '<div class="recommend"><div class="rollTools"><strong>Goes well with</strong>'+rollButtons()+'</div><div class="rotating">'+recommended.map(x=>'<button data-dish="'+x.id+'" onclick="suggestPick('+x.id+')">'+still(x)+'<span>'+x.n+'</span><small>KES '+money(x.p[0])+(x.p.length>1?' · Sizes':'')+'</small></button>').join('')+'</div></div>'+
 '<div class="findPair"><input type="search" placeholder="Search the full menu" aria-label="Search pairings"><select aria-label="Browse category"><option value="">All categories</option>'+cats.slice(1).map(c=>'<option>'+c+'</option>').join('')+'</select></div>'+
 '<div class="selection" aria-label="Selected pairings"></div><div class="pairList"></div>'+
 '<div class="buildFoot"><div aria-live="polite"><small>Meal total</small><b></b></div><button class="red" onclick="saveMeal()">'+(order[root]?'Save meal':'Add meal')+'</button></div>'
 field('input').oninput=()=>{if(field('input').value)field('select').value='';filterResults()}
 field('select').onchange=()=>{field('input').value='';filterResults()}
 editor.showModal()
 editor.scrollTop=0
 updatePause()
 filterResults()
 drawSelection()
 if(first&&get(first).p.length>1)suggestPick(first)
}
function suggestPick(id){
 const x=get(id)
 if(x.p.length>1){
  field('input').value=x.n;field('select').value='';filterResults()
  return
 }
 const k=id+'-0'
 changePair(k,draft[k]?-draft[k]:1)
}
function filterResults(){
 const q=field('input').value.trim().toLowerCase()
 filterCat=field('select').value
 field('.recommend').hidden=!!(q||filterCat)
 const rows=menu.filter(x=>(!filterCat||filterCat===x.cat)&&(!q||[x.n,x.cat,x.d].join(' ').toLowerCase().includes(q)))
 field('.pairList').innerHTML=rows.map(x=>x.p.length?x.p.map((p,i)=>{
 const k=x.id+'-'+i
 return '<div class="pairRow">'+still(x)+'<div><b>'+labelOf(k)+'</b><small>KES '+money(p)+'</small></div><div data-key="'+k+'">'+stepper(k)+'</div></div>'
 }).join(''):'<div class="pairRow">'+still(x)+'<div>'+x.n+'<small>Ask our team for the price</small></div></div>').join('')||'<p>No matches. Try another dish.</p>'
 field('.pairList').scrollTop=0
}
function stepper(k){
 return (draft[k]?'<button aria-label="Remove one '+labelOf(k)+'" onclick="changePair(\''+k+'\',-1)">−</button><b>'+draft[k]+'</b>':'')+'<button aria-label="Add '+labelOf(k)+'" onclick="changePair(\''+k+'\',1)">+</button>'
}
function changePair(k,d){
 const n=(draft[k]||0)+d
 if(n>0)draft[k]=n
 else delete draft[k]
 const row=field('[data-key="'+k+'"]')
 if(row)row.innerHTML=stepper(k)
 drawSelection()
}
function drawSelection(){
 let total=(order[mealKey]||1)*priceOf(mealKey)
 field('.selection').innerHTML=Object.entries(draft).map(([k,n])=>{
 total+=priceOf(k)*n
 return '<button aria-label="Remove '+labelOf(k)+'" onclick="changePair(\''+k+'\',-'+n+')">'+(n>1?n+' × ':'')+labelOf(k)+' ×</button>'
 }).join('')
 editor.querySelectorAll('[data-dish]').forEach(b=>b.setAttribute('aria-pressed',String(Object.keys(draft).some(k=>k.split('-')[0]===b.dataset.dish))))
 field('.buildFoot b').textContent='KES '+money(total)
}
function saveMeal(){
 if(!order[mealKey])Cafe.log("Add",itemOf(mealKey).id);for(const k of Object.keys(draft))if(draft[k]>(order[mealKey+":"+k]||0))Cafe.log("Pair",itemOf(k).id)
 if(!order[mealKey])order[mealKey]=1
 for(const key of extrasOf(mealKey))delete order[key]
 for(const [k,n] of Object.entries(draft))order[mealKey+':'+k]=n
 refresh(itemOf(mealKey).id)
 editor.close()
 showBag()
}
updatePause()
