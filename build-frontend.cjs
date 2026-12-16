const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm')
const root=path.join(__dirname,'dist'),out=path.join(__dirname,'netlify-public')
const read=f=>fs.readFileSync(path.join(root,f),'utf8')
const emit=(f,data)=>{
 const dest=path.join(out,f)
 fs.mkdirSync(path.dirname(dest),{recursive:true})
 if(f.endsWith('.js'))new vm.Script(data.toString(),{filename:f})
 fs.writeFileSync(dest,data)
}
const copy=f=>emit(f,fs.readFileSync(path.join(root,f)))
fs.rmSync(out,{recursive:true,force:true})
for(const f of ['index.html','style.css','landing.css','gallery.css','cafe.css','builder.js','gallery.js','dm-sans.txt','fraunces.txt','brand.jpg','400Regular_Italic.woff','700Bold.woff','DMSans400.woff','DMSans700.woff','Fraunces400.woff'])copy(f)
for(const {slug} of require('./branches.json')){
 assert(/^[a-z0-9-]+$/.test(slug)&&!['admin','api','private'].includes(slug))
 const f=slug+'/index.html',menu=slug+'/menu.js'
 const html=read(f).replace(/<button[^>]*onclick="Cafe\.(?:recent|review|hot)\(\)"[^>]*>[^<]*<\/button>/g,'')
 assert(!/Cafe\.(recent|review|hot)\(/.test(html))
 emit(f,html);copy(menu)
 for(const x of JSON.parse(read(menu).split(/=(.*)/s)[1])){
  assert(x.f.startsWith(slug+'/')&&/^[a-z0-9-]+\/[\w.-]+\.(webp|png|jpg|jpeg|jfif)$/i.test(x.f))
  copy(x.f)
 }
}
const registration=`<form name="cafe-orders" method="POST" data-netlify="true" netlify-honeypot="bot-field" hidden>
 <input name="bot-field"><input name="reference"><input name="branch"><input name="service">
 <input name="customer"><input name="phone" type="tel"><input name="address"><textarea name="items"></textarea>
 <input name="food-total"><input name="payment"><textarea name="notes"></textarea>
</form>`
emit('index.html',read('index.html').replace('</body>',registration+'</body>'))
const app=read('app.js').replace('Checkout & pay →','Checkout →')
 .replace('View bag →</button>', 'View bag</button><button class="red" onclick="Cafe.checkout()">Checkout</button>')
 .replace('class="paybar"><button onclick="box.close()">Continue browsing','class="paybar" style="position:sticky;bottom:0;background:#faf8f4;padding:6px 0"><button onclick="box.close()">Continue browsing')
assert(app.includes('Checkout →'))
emit('app.js',app)
const source=read('cafe.js')
function section(start,end){
 const a=source.indexOf(start),b=source.indexOf(end,a+1)
 assert(a>=0&&b>a,'Missing frontend section '+start)
 return source.slice(a,b)
}
const cafe=section('const Cafe=', ' async function post(').replace(/ const orders=.*\n/,'')+
 section(' function panel(', ' function error(')+
 section(' function buy(', ' function checkout(')+
 fs.readFileSync(path.join(__dirname,'checkout.js'),'utf8')+
 section(' const labels=', ' async function hot(').replace('See dish & order','See dish & pairings').replace('Choose & order','Choose this dish')+
 section(" if(query.has('match'))"," const visit=")+
 section(' let checks=', '  for(const secret of orders()')+
 `
  if(sessionStorage.cafeHint)return
  if(Date.now()-Number(sessionStorage.cafeLast||0)<120000)return later()
  if(shown.length&&Math.random()<.5){msg='Ready for a surprise?';action=surprise}
  else{msg='Guess the dish · Play for points';action=games}
  sessionStorage.cafeHint='1'
 `+section('  sessionStorage.cafeLast=Date.now()', '  if(orders().length)later()')+
 `
 }
 setTimeout(suggest,16000)
 return {games,reveal,quiz,play,next,vote,buy,checkout,log}
})()
`
assert(!/\/api\/|post\(|Checkout & pay|googleLogin/.test(cafe))
emit('cafe.js',cafe)
emit('404.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Enjoy Café</title><body style="background:#fffaf2;text-align:center;margin:15vh auto;font:20px Georgia"><img src="/brand.jpg" width="130" alt="Enjoy Café"><h1>Looking for the menu?</h1><a style="color:#b10d35" href="/">Choose a branch →</a></body></html>')
console.log('Customer menu built in netlify-public')
emit('cafe.css',read('cafe.css')+'\n.guided .row{flex-wrap:wrap}.guided .row b{min-width:50px;flex:1}.guided .row .red{color:white}#request button.red{position:sticky;bottom:0}#request input{min-width:0}\n')
