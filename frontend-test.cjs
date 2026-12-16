const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const out=path.join(__dirname,'netlify-public')
const read=f=>fs.readFileSync(path.join(out,f),'utf8')
const files=fs.readdirSync(out,{recursive:true})
for(const file of files){
 assert(!/admin|operations|workflow|private|\.sqlite|\.env|\.cjs|settings\.json/i.test(file),file)
 if(/\.(html|js)$/.test(file)){
 const text=read(file)
 assert(!/\/api\/|fetch\(|Checkout & pay|googleLogin|Cafe\.(recent|hot|review)\(/.test(text),file)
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
 const context={branch,menu,localStorage:{},sessionStorage:{},order:{[key]:1,[extra]:2},likes:new Set(),get:i=>menu.find(x=>x.id===i),money:String,notify(){},query:new URLSearchParams('match=1'),history:{replaceState(){}},location:{pathname:'/'},cats:[a.cat],cat:0,still:x=>x.f,$:()=>({}),modal:(title,text)=>output=title+text,setTimeout(){},clearTimeout(){},extrasOf:()=>[extra],labelOf:k=>k===key?a.n:b.n,priceOf:k=>k===key?a.p[0]:b.p[0]}
 const ctx=vm.createContext(context)
 vm.runInContext(read('cafe.js'),ctx)
 assert(output.includes('Taste match'))
 vm.runInContext('Cafe.checkout()',ctx)
 assert(output.includes('Pay at the café')&&output.includes('KES '+(a.p[0]+2*b.p[0]))&&output.includes('↳ 2 ×'))
 vm.runInContext('Cafe.games()',ctx)
 assert(output.includes('My points'))
 console.log(branch.name+' menu, images, points, pairing total and customer-only build verified')
}
