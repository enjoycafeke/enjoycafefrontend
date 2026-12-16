const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const out=path.join(__dirname,'netlify-public')
const read=f=>fs.readFileSync(path.join(out,f),'utf8')
const files=fs.readdirSync(out,{recursive:true})
for(const file of files){
 assert(!/admin|operations|workflow|private|\.sqlite|\.env|\.cjs|settings\.json/i.test(file),file)
 if(/\.(html|js)$/.test(file)){
 const text=read(file)
 assert(!/\/api\/|Checkout & pay|googleLogin|Cafe\.(recent|hot|review)\(/.test(text),file)
 if(file.endsWith('.html')){
 for(const [,url] of text.split('<script>')[0].matchAll(/(?:src|href)="([a-z0-9._/-]+)"/gi)){
 const target=path.join(out,url.endsWith('/')?url+'index.html':url)
 assert(fs.existsSync(target),target)
 }
 }
 }
}
for(const branch of require('./branches.json')){
 const menu=JSON.parse(read(branch.slug+'/menu.js').split(/=(.*)/s)[1])
 for(const x of menu)assert(files.includes(path.normalize(x.f)),x.f)
 const [a,b]=menu.filter(x=>x.p.length)
 const key=a.id+'-0',extra=key+':'+b.id+'-0'
 let output=''
 const context={branch,menu,localStorage:{},sessionStorage:{},order:{[key]:1,[extra]:2},likes:new Set(),get:i=>menu.find(x=>x.id===i),money:String,notify(){},query:new URLSearchParams('match=1'),history:{replaceState(){}},location:{pathname:'/'},cats:[a.cat],cat:0,still:x=>x.f,$:s=>s==='#request'?{elements:{service:{value:'Pickup'},address:{}},querySelector:()=>({})}:{},modal:(title,text)=>output=title+text,setTimeout(){},clearTimeout(){},extrasOf:()=>[extra],labelOf:k=>k===key?a.n:b.n,priceOf:k=>k===key?a.p[0]:b.p[0]}
 const ctx=vm.createContext(context)
 vm.runInContext(read('cafe.js'),ctx)
 assert(output.includes('Taste match'))
 vm.runInContext('Cafe.checkout()',ctx)
 assert(output.includes('Send order request')&&output.includes('KES '+(a.p[0]+2*b.p[0]))&&output.includes('↳ 2 ×'))
 vm.runInContext('Cafe.games()',ctx)
 assert(output.includes('My points'))
 console.log(branch.name+' menu, images, points, pairing total and customer-only build verified')
}

assert(read('index.html').includes('name="cafe-orders"'))
assert(read('app.js').includes('Checkout →'))
assert(read('cafe.js').includes("payload.set('form-name','cafe-orders')"))
async function requests(){
 for(const branch of require('./branches.json')){
  for(const kind of ['Pickup','Delivery','Dine in']){
   let sent,visible='',ok=false
   const fields={service:{value:kind},customer:{value:'Test'},phone:{value:'0700000000'},address:{value:'Test road'}}
   const button={},form={elements:fields,querySelector:()=>button}
   const nodes={'#request':form,'#addressRow':{},'#terms':{},'#issue':{scrollIntoView(){}}}
   const context={branch,slug:branch.slug,order:{'1-0':1,'1-0:2-0':2},panel:(title,html)=>visible=title+' '+html,
    crypto,URLSearchParams,AbortController,setTimeout,clearTimeout,render(){},$:s=>nodes[s],bill:()=>500,esc:String,cash:n=>'KES '+n,priceOf:k=>k.includes(':')?100:300,labelOf:k=>k.includes(':')?'Side':'Main',extrasOf:()=>['1-0:2-0'],
    box:{addEventListener(){},removeEventListener(){},querySelector:()=>({}),querySelectorAll:()=>[]},
    FormData:class extends URLSearchParams{constructor(){super();for(const [name,v] of Object.entries(fields))if(!v.disabled)this.set(name,v.value)}},
    fetch:async(url,opts)=>{assert.equal(url,'/');assert.equal(opts.method,'POST');sent=new URLSearchParams(opts.body);return {ok}}}
   vm.runInNewContext(fs.readFileSync(path.join(__dirname,'checkout.js'),'utf8')+'\ncheckout()',context)
   const send=()=>form.onsubmit({preventDefault(){}})
   await send()
   assert(sent&&sent.has('address')===(kind==='Delivery'))
   assert.equal(sent.get('branch'),branch.name)
   assert.equal(sent.get('service'),kind)
   assert.equal(sent.get('food-total'),'KES 500')
   assert(sent.get('items').includes('↳ 2 × Side'))
   assert.equal(context.order['1-0'],1)
   const ref=sent.get('reference')
   ok=true;await send()
   assert(visible.includes('Request sent')&&visible.includes(ref))
   assert.equal(Object.keys(context.order).length,0)
  }
 }
 console.log('Checkout request and retry simulations passed')
}
requests().catch(e=>{console.error(e);process.exitCode=1})
