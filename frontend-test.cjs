const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const out=path.join(__dirname,'netlify-public'),read=f=>fs.readFileSync(path.join(out,f),'utf8')
const files=fs.readdirSync(out,{recursive:true})
for(const f of files)assert(!/admin|operations|workflow|private|\.sqlite|\.env|\.cjs|settings\.json/i.test(f),f)
async function test(){
for(const branch of require('./branches.json')){
 const html=read(branch.slug+'/index.html');for(const name of ['recent','hot','review'])assert(html.includes('Cafe.'+name+'()'))
 const menu=JSON.parse(read(branch.slug+'/menu.js').split(/=(.*)/s)[1]);for(const x of menu)assert(files.includes(path.normalize(x.f)),x.f)
 const [a,b]=menu.filter(x=>x.p.length),key=a.id+'-0',extra=key+':'+b.id+'-0';let visible='',sent=[],ok=false
 const fields={kind:{value:'Pickup'},address:{value:''},name:{value:'Test Guest'},phone:{value:'0700000000'},notes:{value:''},method:{value:'Pay in person'}}
 const form={elements:fields},button={},nodes={'#pay':form,'#submitOrder':button,'#destination':{},'#terms':{},'#issue':{},'#passport':{},'#quiet':{}}
 const context={branch,menu,localStorage:{},sessionStorage:{},order:{[key]:1,[extra]:2},likes:new Set(),get:i=>menu.find(x=>x.id===i),money:String,notify(){},query:new URLSearchParams(),history:{replaceState(){}},location:{pathname:'/'},cats:[a.cat],cat:0,still:x=>x.f,$:s=>nodes[s],modal:(title,text)=>{visible=title+text},setTimeout(){},clearTimeout(){},extrasOf:()=>[extra],labelOf:k=>k===key?a.n:b.n,priceOf:k=>k===key?a.p[0]:b.p[0],input:{addEventListener(){}},crypto,render(){},box:{querySelector:()=>({}),addEventListener(){},removeEventListener(){}},FormData:class{constructor(){return Object.entries(fields).map(([k,v])=>[k,v.value])}},fetch:async(url,opts)=>{assert(url.startsWith('https://enjoy-cafe-operations.onrender.com/api/'));const body=JSON.parse(opts.body);if(url.endsWith('/order')){sent.push(body);return {ok,json:async()=>ok?{id:'12345678901234567890',kind:body.kind,state:'Received',items:[{key,n:1,dish:a.n,price:a.p[0]},{key:extra,n:2,dish:b.n,price:b.p[0]}],food:body.expected,fee:0,history:[]}: {error:'Unavailable'}}}return {ok:true,json:async()=>({hot:[]})}}}
 const ctx=vm.createContext(context);vm.runInContext(read('cafe.js'),ctx);vm.runInContext('Cafe.checkout()',ctx);assert(visible.includes('Checkout'))
 await form.onsubmit({preventDefault(){}});assert.equal(sent[0].expected,a.p[0]+2*b.p[0]);assert.equal(sent[0].branch,branch.slug);assert.equal(sent[0].bag[extra],2);assert.equal(context.order[key],1)
 ok=true;await form.onsubmit({preventDefault(){}});assert.equal(sent[0].secret,sent[1].secret);assert.equal(Object.keys(context.order).length,0);assert(visible.includes('Received'));assert(visible.includes('order-receipt'));assert(visible.includes('receipt-steps'));assert(visible.includes('receipt-total'));assert(visible.includes('Continue exploring the menu'));assert(visible.includes(a.f));vm.runInContext('Cafe.games()',ctx);assert(visible.includes('My points'));console.log(branch.name+': menu assets, API checkout, pairing total, retry and points passed')
}}
test().catch(e=>{console.error(e);process.exitCode=1})
