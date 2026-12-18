const Cafe=(()=>{
 const slug=branch.slug,key=slug+'Orders',prefs=slug+'Taste'
 const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const cash=n=>'KES '+money(n)
 const orders=()=>JSON.parse(localStorage[key]||'[]')
 const taste=JSON.parse(localStorage[prefs]||'{}')
 let config={},poll,round=[],last=Math.floor(Math.random()*5),current,requestKey,searchTimer
 async function post(route,body={}){
  const r=await fetch('https://enjoy-cafe-operations.onrender.com/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({branch:slug,...body})})
  const data=await r.json()
  if(!r.ok)throw Error(data.error)
  return data
 }
 function log(action,id,category){if(action==='View'&&get(id))stamp(get(id));return post('event',{action,id,category}).catch(()=>{})}
 function panel(title,content){
  clearTimeout(poll)
  modal(title,'<div class="flow">'+content+'<div role="alert" id="issue"></div></div>')
 }
 function error(e){if($('#issue'))$('#issue').textContent=e.message;else notify(e.message)}
 function buy(id){
  const k=itemKey(get(id))
  if(!order[k]){order[k]=1;refresh(id)}
  log('Order now',id);checkout()
 }
 const bill=()=>Object.keys(order).reduce((s,k)=>s+order[k]*priceOf(k),0)
 function checkout(){
  if(!bill())return showBag()
  log('Checkout')
  panel('Checkout · '+branch.name,`<form id="pay">
  <button type="button" class="edit" onclick="showBag()">← Edit bag · ${cash(bill())}</button>
  <fieldset><legend>How would you like it?</legend>${['Pickup','Delivery','Dine in'].map((v,i)=>`<label><input type="radio" name="kind" value="${v}" ${i?'':'checked'}>${v}</label>`).join('')}</fieldset>
  <label id="destination" hidden>Delivery address & landmark<input name="address" minlength="5" maxlength="250" autocomplete="street-address"></label>
  <label>Your name<input name="name" autocomplete="name" minlength="2" maxlength="80" required></label>
  <label>Phone number<input name="phone" type="tel" autocomplete="tel" placeholder="07… or +254…" required></label>
  <label>Order notes <small>optional</small><input name="notes" maxlength="300"></label>
  <label>Payment<select name="method"><option>Pay in person</option>${config.mpesa?'<option>M-PESA</option>':''}</select></label>
  <small id="terms"></small><small>We use these details to fulfil your order. This browser keeps a private tracking link in My orders.</small>
  <button class="red" id="submitOrder"></button></form>`)
  const f=$('#pay')
  const close=box.querySelector('[aria-label="Close"]')
  f.onchange=()=>{
   const delivery=f.elements.kind.value==='Delivery'
   $('#destination').hidden=!delivery;f.elements.address.required=delivery
   $('#terms').textContent=(delivery?'Staff will quote the delivery fee. Accept or decline in My orders before preparation. ':'')+(f.elements.method.value==='M-PESA'?'Payment instructions follow once the total is known.':'Pay the team when you receive your meal.')
   $('#submitOrder').textContent=(delivery?'Request delivery · ':'Place order · ')+cash(bill())
  };f.onchange()
  f.onsubmit=async e=>{
   e.preventDefault();const submit=$('#submitOrder');submit.disabled=true;close.disabled=true
   const hold=e=>e.preventDefault();box.addEventListener('cancel',hold)
   const payload={...Object.fromEntries(new FormData(f)),bag:{...order},expected:bill()}
   payload.phone=payload.phone.replace(/[ ()-]/g,'')
   const snapshot=JSON.stringify(payload)
   if(requestKey?.snapshot!==snapshot)requestKey={snapshot,secret:crypto.randomUUID()+crypto.randomUUID().slice(0,8)}
   const secret=requestKey.secret
   localStorage[key]=JSON.stringify([secret,...orders().filter(s=>s!==secret)].slice(0,20))
   try{
    const o=await post('order',{...payload,secret})
    localStorage[key]=JSON.stringify([secret,...orders().filter(s=>s!==secret)].slice(0,20))
    requestKey=null;order={};size=0;render();receipt(secret,o)
   }catch(e){error(e);submit.disabled=false;close.disabled=false}finally{box.removeEventListener('cancel',hold)}
  }
 }
 async function recent(){
  panel('My orders',orders().length?'Checking orders…':'Orders placed here will appear on this device.')
  const results=await Promise.all(orders().map(secret=>post('track',{secret}).catch(()=>null)))
  if(!box.open||!$('#issue'))return
  panel('My orders',results.map((o,i)=>o?`<button class="ticket" onclick="Cafe.track(${i})">#${esc(o.order_number||o.id.slice(-6).toUpperCase())} · ${esc(o.kind)} · ${esc(o.state)}<small>${new Date(o.time).toLocaleString()} · ${cash(o.food+(o.fee||0))}</small></button>`:'<small>Order unavailable</small>').join('')||'No orders on this device yet.')
 }
 async function track(i){const secret=orders()[i];try{receipt(secret,await post('track',{secret}))}catch(e){error(e)}}
 function receipt(secret,o){
  current={secret,o}
  const dead=o.state==='Cancelled',quote=o.state==='Quoted',done=o.state==='Completed'
  const submitted=o.history.some(h=>h.state==='Payment submitted')
  const number=esc(o.order_number||o.id.slice(-6).toUpperCase())
  const delivery=o.kind==='Delivery',handoff=delivery?'Delivered':o.kind==='Pickup'?'Picked up':'Served'
  const steps=delivery?['Received','Accepted','Preparing','Ready','Out for delivery',handoff]:['Received','Preparing','Ready',handoff]
  const stage=done?steps.length-1:o.state==='Quoted'?0:Math.max(0,steps.indexOf(o.state))
  const message=dead?'Order cancelled':done||o.handoff?'Thank you for choosing us!':quote?'Your delivery quote is ready':o.state==='Received'?delivery?'We’re arranging your delivery':'Your order is in!':o.state==='Preparing'?'Something delicious is cooking':o.state==='Ready'?'Your meal is ready':o.state==='Out for delivery'?'Your meal is on its way':'Your order is confirmed'
  const detail=dead?'See your payment status below.':quote?'Review and accept the total to continue.':delivery&&o.fee===null?'Our team will confirm the delivery fee shortly.':o.handoff?'We hope you enjoyed every bite.':'Follow your order here as it progresses.'
  panel('Your order',`<section class="order-receipt">
   <header class="receipt-hero"><span class="receipt-brand">ENJOY CAFÉ · ${esc(branch.name)}</span><span class="receipt-symbol" aria-hidden="true">${dead?'×':'✓'}</span><h2>${message}</h2><p>${detail}</p><strong class="receipt-number">#${number}</strong><small>${esc(o.kind)} · ${new Date(o.time||Date.now()).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</small></header>
   ${dead?'':`<section class="receipt-card"><div class="receipt-heading">Order progress <span>${esc(o.state)}</span></div><ol class="receipt-steps">${steps.map((step,i)=>`<li class="${i<stage?'past':i===stage?'active':''}" ${i===stage?'aria-current="step"':''}><i>${i<stage?'✓':i+1}</i><span>${step==='Accepted'?'Confirmed':step==='Out for delivery'?'On the way':step}</span></li>`).join('')}</ol>${o.due&&o.state==='Preparing'?`<small>Estimated ready time: ${new Date(o.due).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</small>`:''}</section>`}
   <section class="receipt-card"><div class="receipt-heading">Your delicious choices</div>${o.items.map(a=>{const dish=get(Number(a.key.split(':').pop().split('-')[0]));return `<div class="receipt-item">${dish?`<img src="${esc(dish.f)}" alt="" loading="lazy">`:''}<div><strong>${esc(a.dish)}</strong><small>${a.key.includes(':')?'Pairing · ':''}Qty ${a.n}</small></div><b>${cash(a.n*a.price)}</b></div>`}).join('')}
   <div class="cost">Food subtotal <b>${cash(o.food)}</b></div>${delivery?`<div class="cost">Delivery <b>${o.fee===null?'Awaiting quote':cash(o.fee)}</b></div>`:''}<div class="receipt-total cost"><b>${o.fee===null?'Current subtotal':'Total'}</b><b>${cash(o.food+(o.fee||0))}</b></div>
   <small>${dead?(o.refunded?'Refund recorded':o.paid?'Refund pending':'Cancelled · Unpaid'):o.paid?'Payment confirmed ✓':submitted?'Awaiting payment verification':esc(o.method||'Pay in person')+' · Unpaid'}</small></section>
   ${!dead&&quote?'<button class="red" onclick="Cafe.act(\'accept\')">Accept delivery total</button>':!dead&&!o.paid&&o.fee!==null&&o.method==='M-PESA'&&!submitted?`<section class="receipt-card"><p>${esc(config.mpesa||'')}</p><input id="ref" placeholder="M-PESA transaction code" maxlength="24"><button class="red" onclick="Cafe.act('reference')">Submit reference</button></section>`:''}
   ${o.handoff?'<button class="edit" id="afterMeal">How was your '+(delivery?'delivery':o.kind==='Pickup'?'pickup':'meal')+'? →</button>':''}
   <details class="receipt-history"><summary>Order activity</summary>${o.history.map(h=>`<div class="cost"><small>${new Date(h.time).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</small><small>${esc(h.state)}</small></div>`).join('')}</details>
   <button class="red receipt-continue" onclick="box.close()">Continue exploring the menu</button>${!o.paid&&(quote||o.state==='Received')?'<button class="receipt-cancel" onclick="Cafe.act(\'decline\')">Cancel order</button>':''}<small class="receipt-sync" id="sync">${dead||done?'Order history':'Live order updates'}</small></section>`)
  async function tick(){
   if(!box.open||!$('#sync')||current.o!==o)return
   try{const next=await post('track',{secret})
    if(!box.open||!$('#sync')||current.o!==o)return
    if(next.history.length!==o.history.length){const scroll=box.scrollTop;receipt(secret,next);box.scrollTop=scroll;return}
    $('#sync').textContent='Up to date'
   }catch{if($('#sync'))$('#sync').textContent='Reconnecting…'}
   poll=setTimeout(tick,6000)
  }
  if((!dead||o.paid&&!o.refunded)&&!done)poll=setTimeout(tick,6000)
  if(o.handoff){
   localStorage['asked'+o.id]='1'
   $('#afterMeal').onclick=()=>review(o)
  }
 }
 async function act(route){
  if(route==='decline'&&!confirm('Cancel this order?'))return
  const {secret,o}=current
  try{receipt(secret,await post(route,{secret,fee:o.fee,reference:$('#ref')?.value}))}catch(e){error(e)}
 }
 const labels=['Have you tried our','How about','Would you go for','In the mood for','Could we tempt you with']
 function play(category=cats[cat]){
  const pool=menu.filter(x=>x.p.length)
  const same=pool.filter(x=>x.cat===category)
  round=(same.length?same:pool).map(x=>({x,weight:Math.random()+Number(likes.has(x.id))*.5+(taste[x.id]||0)*.45})).sort((a,b)=>b.weight-a.weight).map(v=>v.x)
  next()
 }
 function next(){
  if(!round.length)return panel('Your next bite',`<button class="red" onclick="Cafe.play('All items')">Explore another flavour</button><button onclick="box.close()">See menu</button>`)
  current=null
  const x=round.shift()
  last=(last+1+Math.floor(Math.random()*(labels.length-1)))%labels.length
  log('Taste prompt',x.id)
  panel('Taste match',`<div class="match"><img alt="" src="${x.f}"><div>${esc(x.cat)} · ${cash(x.p[0])}<h2>${labels[last]} ${esc(x.n)}?</h2></div></div>
  <div class="paybar"><button onclick="Cafe.vote(${x.id},-1)">Skip</button><button class="red" onclick="Cafe.vote(${x.id},1)">♡ My kind of dish</button></div>
  <button class="edit" onclick="inspectDish(${x.id})">See dish & order →</button>
  ${round.length?'<small>More to try</small><div class="matches">'+round.slice(0,4).map(tile).join('')+'</div>':''}<button onclick="box.close()">Browse menu</button>`)
 }
 function tile(x){return `<button onclick="inspectDish(${x.id})">${still(x)}${esc(x.n)}</button>`}
 function vote(id,v){
  const x=get(id)
  taste[id]=v*3
  if(v>0){likes.add(id);localStorage[slug+'Likes']=JSON.stringify([...likes]);head();$('#h'+id)?.classList.add('on')}
  log(v>0?'Like':'Pass',id)
  const words=y=>new Set((y.n+' '+y.d).toLowerCase().match(/[a-z]{5,}/g))
  const traits=words(x)
  for(const y of round){
   const overlap=[...words(y)].filter(t=>traits.has(t)).length
   taste[y.id]=Math.max(-3,Math.min(3,(taste[y.id]||0)+v*(Math.min(overlap,4)*.25+(y.cat===x.cat?.25:0))))
  }
  localStorage[prefs]=JSON.stringify(taste)
  round.sort((a,b)=>(taste[b.id]||0)-(taste[a.id]||0))
  if(v>0)panel('Saved to favourites',`<div class="match">${still(x)}<div><h2>${esc(x.n)}</h2></div></div><button class="red" onclick="inspectDish(${id})">Choose & order</button><button onclick="Cafe.next()">Find another match →</button><div class="matches">${round.slice(0,4).map(tile).join('')}</div>`)
  else next()
 }
 async function hot(auto=false){
  try{config=await post('config')}catch(e){if(!auto)error(e);return}
  const top=config.hot.map(get).filter(Boolean)
  if(auto&&(box.open||editor.open||!$('#guide').hidden||!top.length||input.value||document.hidden))return
  if(auto){
   if(sessionStorage[slug+'Trending'])return
   sessionStorage[slug+'Trending']='1'
   const n=document.createElement('aside');n.id='trending'
   n.innerHTML=`<button onclick="this.parentNode.remove();Cafe.hot()">${still(top[0])}<span>Most viewed this week<br><b>${esc(top[0].n)}</b></span></button><button aria-label="Dismiss" onclick="this.parentNode.remove()">×</button>`
   document.body.append(n);setTimeout(()=>n.remove(),7300);return
  }
  panel('Trending at '+branch.name,top.length?'<small>Most viewed over the past week</small><div class="matches">'+top.map(tile).join('')+'</div>':'<p>Discover a favourite from our menu.</p><button class="red" onclick="Cafe.play()">Taste match</button>')
 }
 function review(context){
  panel('Your experience',`<form id="survey"><label>Have you visited one of our cafés?<select name="visited"><option>Yes</option><option>No</option></select></label>
  <label>Which branch?<select name="branch">${Object.keys(catalog).map(k=>`<option value="${k}" ${k===slug?'selected':''}>${k[0].toUpperCase()+k.slice(1)}</option>`).join('')}</select></label>
  <label id="service">How was the service?<select name="service"><option>Excellent</option><option>Good</option><option>Fair</option><option>Poor</option></select></label>
  <label id="thought"><span>What stood out or could be better?</span><textarea name="comment" maxlength="500"></textarea></label>
  <button class="red" type="submit">Send feedback</button>
  <div id="starsArea" ${config.google?'':'hidden'}><p>Sign in with Google to rate this branch</p><div id="googleLogin"></div><div id="stars" hidden></div></div></form>`)
  const form=$('#survey')
  if(context){
   form.elements.visited.closest('label').hidden=true
   form.elements.branch.disabled=true
   $('#service').firstChild.textContent=context.kind==='Delivery'?'How was your delivery?':context.kind==='Pickup'?'How was pickup?':'How was your visit?'
  }
  form.elements.visited.onchange=()=>{
   const no=form.elements.visited.value==='No'
   $('#service').hidden=no;$('#starsArea').hidden=no||!config.google
   $('#thought span').textContent=no?'What would make you visit us?':'What stood out or could be better?'
  }
  async function send(credential,stars){
   const data=Object.fromEntries(new FormData(form))
   if(context){data.branch=slug;data.comment=('['+context.kind+(context.id?' #'+context.id.slice(-6):'')+'] '+data.comment).slice(0,500)}
   if(data.visited==='No')data.service=''
   try{await post(stars?'rating':'feedback',{...data,credential,stars,branch:data.branch})
    panel('Asante!',`<p>Your ${stars?'rating':'feedback'} has reached the team.</p><button class="red" onclick="box.close()">Back to menu</button>`)
   }catch(e){error(e)}
  }
  form.onsubmit=e=>{e.preventDefault();send()}
  if(context)form.elements.comment.maxLength=465
  if(!config.google)return
  function init(){
   if(!$('#googleLogin'))return
   google.accounts.id.initialize({client_id:config.google,callback:({credential})=>{
    if(!$('#stars'))return
    $('#googleLogin').hidden=true;$('#stars').hidden=false
    $('#stars').innerHTML='<label>Your rating<select id="score">'+[5,4,3,2,1].map(i=>'<option value="'+i+'">'+'★'.repeat(i)+'</option>').join('')+'</select></label><button type="button" class="red">Submit rating & feedback</button>'
    $('#stars button').onclick=()=>send(credential,Number($('#score').value))
   }})
   google.accounts.id.renderButton($('#googleLogin'),{theme:'outline',size:'large'})
  }
  if(window.google?.accounts)init()
  else{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=init;s.onerror=()=>error(Error('Unable to load Google sign-in.'));document.head.append(s)}
 }
 log('Visit',null,cats[cat])
 if(query.get('category'))log('Category',null,cats[cat])
 input.addEventListener('input',()=>{clearTimeout(searchTimer);if(input.value)searchTimer=setTimeout(()=>log('Search'),750)})
 post('config').then(c=>config=c).catch(()=>{})
 if(query.has('match')){history.replaceState(null,'',location.pathname+'?category='+encodeURIComponent(cats[cat]));play()}
 const today=()=>new Date(Date.now()+10800000).toISOString().slice(0,10)
 const wallet=slug+'Passport'
 const book=()=>JSON.parse(localStorage[wallet]||'{}')
 function balance(){
  const pts=Object.values(book()).reduce((a,b)=>a+b,0)
  $('#passport').textContent='✦ '+pts+' pts · Play'
  return pts
 }
 function award(k,n){
  const b=book()
  if(b[k])return false
  b[k]=n;localStorage[wallet]=JSON.stringify(b);balance();return true
 }
 function stamp(x){
  if(award('Dish · '+x.id,1))notify('+1 point · '+x.n)
  award('Category · '+x.cat,2)
 }
 function reveal(x){
  panel('Surprise me',`<section class="reveal"><img src="${esc(x.f)}" alt="${esc(x.n)}"><div><small>${esc(x.cat)} · ${x.p.length>1?'From ':''}${cash(Math.min(...x.p))}</small><h2>${esc(x.n)}</h2><p>${esc(x.d||'')}</p>
  <button class="red" onclick="inspectDish(${x.id})">See dish & pairings →</button>
  ${shown.length>1?'<button onclick="surprise()">✦ Surprise me again</button>':''}
  <button onclick="box.close()">Back to menu</button></div></section>`)
 }
 function games(){
  const b=book(),stamps=Object.keys(b).filter(k=>k.startsWith('Category · '))
  panel('My points · '+esc(branch.name),`<section class="passport"><small>MENU PASSPORT</small><h2>${balance()} points</h2>
  <p>${stamps.length>=3?'Explorer badge earned ✓':'Explore three categories to earn the Explorer badge.'}</p>
  <progress max="3" value="${Math.min(stamps.length,3)}"></progress>
  <p>${stamps.map(s=>esc(s.slice(11))).join(' • ')}</p></section>
  <button class="red" onclick="Cafe.quiz()">Guess the dish · ${b['Quiz '+today()]?'Play for fun':'Win 5 points today'}</button>
  <button onclick="Cafe.play('All items')">Taste match · Find a favourite</button>
  <p>Open a new dish for 1 point and earn 2 extra for each new category. Points stay in this browser for this branch and have no cash value.</p>
  <button id="quiet"></button><button onclick="box.close()">Back to menu</button>`)
  const label=()=>$('#quiet').textContent=localStorage.cafeQuiet?'Turn on suggestions':'Mute suggestions'
  $('#quiet').onclick=()=>{if(localStorage.cafeQuiet)delete localStorage.cafeQuiet;else localStorage.cafeQuiet='1';label()}
  label()
 }
 function quiz(){
  const pool=menu.filter(x=>x.f&&x.p.length),choices=[]
  while(pool.length&&choices.length<3){
   const x=pool.splice(Math.floor(Math.random()*pool.length),1)[0]
   if(!choices.some(y=>y.f===x.f||y.n===x.n))choices.push(x)
  }
  const x=choices[Math.floor(Math.random()*choices.length)]
  panel('Guess the dish',`<img class="quizPhoto" src="${esc(x.f)}" alt="Mystery dish"><div id="answers">${choices.map(y=>'<button>'+esc(y.n)+'</button>').join('')}</div><button onclick="Cafe.games()">My points</button>`)
  $('#answers').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
   const result=x===choices[i]?(award('Quiz '+today(),5)?'Correct! +5 points':'Correct! Daily points already earned.'):'It was '+esc(x.n)+'.'
   $('#answers').innerHTML=`<p role="status">${result}</p><button class="red" onclick="inspectDish(${x.id})">Explore ${esc(x.n)}</button><button onclick="Cafe.quiz()">Play again</button>`
  })
 }
 balance()
 if(query.has('surprise')&&shown.length){history.replaceState(null,'',location.pathname+'?category='+encodeURIComponent(cats[cat]));surprise()}
 const visit=query.get('visit')==='1'
 let checks=0
 const busy=()=>document.hidden||box.open||editor.open||!$('#guide').hidden||!$('#peek').hidden||input.value||document.activeElement===input||$('#trending')||Object.keys(order).length
 async function suggest(){
  if(localStorage.cafeQuiet||++checks>60)return
  const later=()=>setTimeout(suggest,30000)
  if(busy())return later()
  let msg,action,photo,record
  for(const secret of orders().slice(0,3)){
   const o=await post('track',{secret}).catch(()=>null)
   if(o?.handoff&&Date.now()-o.handoff<86400000&&!localStorage['asked'+o.id]){
    record=o;msg=o.kind==='Delivery'?'How was your delivery?':o.kind==='Pickup'?'How was pickup?':'How was your meal?';action=()=>review(o);break
   }
  }
  if(busy()||localStorage.cafeQuiet)return later()
  if(Date.now()-Number(sessionStorage.cafeLast||0)<120000)return later()
  if(!record){
   if(sessionStorage.cafeHint)return orders().length?later():undefined
   const top=config.hot?.map(get).find(Boolean)
   const turn=Number(localStorage.cafeTurn||0)%3
   if(visit){msg='How was your visit to '+branch.name+'?';action=()=>review({kind:'Visit'})}
   else if(turn===0&&top){msg='Trending · '+top.n;photo=still(top);action=()=>hot()}
   else if(turn===1&&shown.length){msg='Ready for a surprise?';action=surprise}
   else{msg='Guess the dish · Play for points';action=games}
   localStorage.cafeTurn=turn+1;sessionStorage.cafeHint='1'
  }else localStorage['asked'+record.id]='1'
  sessionStorage.cafeLast=Date.now()
  const n=document.createElement('aside');n.id='trending'
  n.innerHTML=`<button>${photo||'✦ '}<span>${esc(msg)}</span></button><button aria-label="Dismiss">×</button>`
  n.firstChild.onclick=()=>{n.remove();action()};n.lastChild.onclick=()=>n.remove()
  document.body.append(n);setTimeout(()=>n.remove(),7300)
  if(orders().length)later()
 }
 setTimeout(suggest,visit?60000:16000)

 return {games,reveal,quiz,play,next,vote,buy,checkout,hot,review,log,act,recent,track}
})()
