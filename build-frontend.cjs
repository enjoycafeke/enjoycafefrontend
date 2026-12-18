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
 copy(f);copy(menu)
 for(const x of JSON.parse(read(menu).split(/=(.*)/s)[1])){
  assert(x.f.startsWith(slug+'/')&&/^[a-z0-9-]+\/[\w.-]+\.(webp|png|jpg|jpeg|jfif)$/i.test(x.f))
  copy(x.f)
 }
}
const app=read('app.js').replace('Checkout & pay →','Checkout →')
 .replace('View bag →</button>', 'View bag</button><button class="red" onclick="Cafe.checkout()">Checkout</button>')
 .replace('class="paybar"><button onclick="box.close()">Continue browsing','class="paybar" style="position:sticky;bottom:0;background:#faf8f4;padding:6px 0"><button onclick="box.close()">Continue browsing')
assert(app.includes('Checkout →'))
emit('app.js',app)
copy('cafe.js')
emit('404.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Enjoy Café</title><body style="background:#fffaf2;text-align:center;margin:15vh auto;font:20px Georgia"><img src="/brand.jpg" width="130" alt="Enjoy Café"><h1>Looking for the menu?</h1><a style="color:#b10d35" href="/">Choose a branch →</a></body></html>')
console.log('Customer menu built in netlify-public')
emit('cafe.css',read('cafe.css')+'\n.guided .row{flex-wrap:wrap}.guided .row b{min-width:50px;flex:1}.guided .row .red{color:white}#request button.red{position:sticky;bottom:0}#request input{min-width:0}\n')
