function log(action,id){if(action==='View'&&get(id))stamp(get(id))}
let sending=false
function checkout(){
 if(!bill())return showBag()
 if(sending)return notify('Sending your request…')
 const line=k=>(k.includes(':')?'↳ ':'')+order[k]+' × '+labelOf(k)+' · '+cash(priceOf(k)*order[k])
 const lines=Object.keys(order).filter(k=>!k.includes(':')).flatMap(k=>[line(k),...extrasOf(k).map(line)])
 const summary=lines.map(text=>'<div style="padding:4px 0">'+esc(text)+'</div>').join('')
 const total=bill(),snapshot=JSON.stringify(order)
 panel('Checkout · '+esc(branch.name),`
 <div style="max-height:19dvh;overflow:auto;font-size:14px">${summary}</div>
 <div class="cost"><button class="edit" onclick="showBag()">← Edit bag</button><b>${cash(total)}</b></div>
 <form id="request" method="post" action="/">
 <fieldset><legend>How would you like it?</legend>
 ${['Pickup','Delivery','Dine in'].map((t,i)=>'<label><input type="radio" name="service" value="'+t+'" '+(i?'':'checked')+'>'+t+'</label>').join('')}</fieldset>
 <label id="addressRow" hidden>Delivery address and landmark<input name="address" autocomplete="street-address" maxlength="220" minlength="5"></label>
 <label>Your name<input name="customer" required autocomplete="name" minlength="2" maxlength="80"></label>
 <label>Phone number<input name="phone" type="tel" autocomplete="tel" required maxlength="24" placeholder="07… or +254…"></label>
 <label>Order notes · optional<input name="notes" maxlength="300" placeholder="Special requests or table number"></label>
 <label hidden>Leave blank<input name="bot-field" tabindex="-1" autocomplete="off"></label>
 <small id="terms"></small>
 <small>Your order and contact details go to Enjoy Café through Netlify Forms for fulfilment.</small>
 <button class="red" type="submit">Send order request →</button>
 </form>`)
 const f=$('#request'),fields=f.elements,submit=f.querySelector('[type=submit]'),issue=$('#issue')
 let requestRef
 const update=()=>{
  const delivery=fields.service.value==='Delivery'
  $('#addressRow').hidden=!delivery
  fields.address.disabled=!delivery
  fields.address.required=delivery
  $('#terms').textContent=delivery?'Food subtotal only. The café must confirm availability and the delivery fee with you before dispatch. Pay on delivery.':'Pay at the café. Wait for the team to confirm your order.'
 }
 f.onchange=update;update()
 f.onsubmit=async e=>{
  e.preventDefault()
  if(sending)return
  issue.textContent=''
  const phone=fields.phone.value.replace(/[ ()-]/g,'')
  if(!/^\+?[0-9]{9,15}$/.test(phone)){fields.phone.focus();issue.textContent='Enter a valid phone number.';return}
  if(fields.customer.value.trim().length<2||(!fields.address.disabled&&fields.address.value.trim().length<5)){issue.textContent='Check your name and delivery details.';return}
  if(snapshot!==JSON.stringify(order))return showBag()
  const payload=new URLSearchParams(new FormData(f))
  const ref=requestRef??=slug.toUpperCase()+'-'+crypto.randomUUID().slice(0,8).toUpperCase()
  payload.set('form-name','cafe-orders')
  payload.set('reference',ref)
  payload.set('branch',branch.name)
  payload.set('phone',phone)
  payload.set('items',lines.join('\n'))
  payload.set('food-total',cash(total))
  payload.set('payment',fields.service.value==='Delivery'?'Pay on delivery · fee to confirm':'Pay in person')
  const close=box.querySelector('[aria-label="Close"]')
  const hold=e=>e.preventDefault()
  box.addEventListener('cancel',hold)
  sending=true;close.disabled=true;submit.textContent='Sending…'
  for(const el of box.querySelectorAll('button,input'))el.disabled=true
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),18000)
  try{
   const response=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:payload.toString(),signal:controller.signal})
   if(!response.ok)throw Error('Submission unavailable')
  }catch{
   for(const el of box.querySelectorAll('button,input'))el.disabled=false
   update();submit.textContent='Retry request'
   issue.textContent='We could not verify submission. Your bag is saved. Check with the café before retrying. Reference '+ref
   issue.scrollIntoView({block:'nearest'})
   return
  }finally{
   sending=false;clearTimeout(timer);box.removeEventListener('cancel',hold)
  }
  order={};size=0;render()
  panel('Request sent',`<b>${esc(branch.name)} · ${ref}</b><small>Save this reference. Your request is awaiting café confirmation. No payment has been taken.</small>${summary}<b>Food total · ${cash(total)}</b><button class="red" onclick="box.close()">Continue browsing</button>`)
 }
}
