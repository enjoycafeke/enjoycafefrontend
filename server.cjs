const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {DatabaseSync}=require('node:sqlite')
const root=path.join(__dirname,'dist'),branches=require('./branches.json')
const menus=new Map(branches.map(b=>[b.slug,JSON.parse(fs.readFileSync(path.join(root,b.slug,'menu.js'),'utf8').split(/=(.*)/s)[1])]))
const data=process.env.CAFE_DATA||path.join(__dirname,'private')
fs.mkdirSync(data,{recursive:true,mode:0o700})
const db=new DatabaseSync(path.join(data,'cafe.sqlite'))
db.exec(`CREATE TABLE IF NOT EXISTS records(k TEXT PRIMARY KEY,t TEXT,b TEXT,stamp INTEGER,v TEXT);
CREATE INDEX IF NOT EXISTS dated ON records(t,stamp);`)
const token=()=>crypto.randomBytes(24).toString('hex'),hash=x=>crypto.createHash('sha256').update(x).digest('hex')
const file=path.join(data,'admin-key.txt')
if(!fs.existsSync(file))fs.writeFileSync(file,token(),{mode:0o600})
const password=process.env.CAFE_ADMIN_KEY||fs.readFileSync(file,'utf8').trim()
if(password.length<16)throw Error('Use a longer admin key')
const settings=path.join(data,'settings.json')
if(!fs.existsSync(settings))fs.writeFileSync(settings,JSON.stringify({googleClientId:'',mpesaInstructions:''},null,2))
const config=JSON.parse(fs.readFileSync(settings,'utf8'))
const google=process.env.GOOGLE_CLIENT_ID||config.googleClientId||'',mpesa=process.env.MPESA_INSTRUCTIONS||config.mpesaInstructions||''
const sessions=new Map(),limits=new Map()
function check(ok,msg='Check your details',code=400){if(!ok)throw Object.assign(Error(msg),{codeHTTP:code})}
function str(x,max=180,min=0){check(typeof x==='string'&&x.trim().length>=min&&x.length<=max);return x.trim()}
const read=k=>JSON.parse(db.prepare('SELECT v FROM records WHERE k=?').get(k)?.v||'null')
function save(t,b,k,v){
 v.branch=b;v.time??=Date.now()
 db.prepare('INSERT OR REPLACE INTO records VALUES(?,?,?,?,?)').run(k,t,b,v.time,JSON.stringify(v))
 return v
}
const list=(t,from=0)=>db.prepare('SELECT v FROM records WHERE t=? AND stamp>=? ORDER BY stamp DESC').all(t,from).map(x=>JSON.parse(x.v))
const day=86400000
function trim(){db.prepare("DELETE FROM records WHERE t='event' AND stamp<?").run(Date.now()-90*day)
 for(const [k,end] of sessions)if(end.expires<Date.now())sessions.delete(k)
 limits.clear()}
trim();setInterval(trim,60000).unref()
let keys=[],expires=0
async function identity(jwt){
 const [a,b,c,...rest]=str(jwt,6000,40).split('.')
 const decode=s=>JSON.parse(Buffer.from(s,'base64url'))
 try{
 const h=decode(a),p=decode(b)
 check(google&&h.alg==='RS256'&&p.aud===google&&['accounts.google.com','https://accounts.google.com'].includes(p.iss)&&p.exp>Date.now()/1000&&p.email_verified===true&&p.sub)
 if(Date.now()>expires){
 const r=await fetch('https://www.googleapis.com/oauth2/v3/certs',{signal:AbortSignal.timeout(6000)})
 keys=(await r.json()).keys;expires=Date.now()+1000*Number(r.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1]||300)
 }
 const key=keys.find(k=>k.kid===h.kid)
 check(!rest.length&&key&&crypto.verify('RSA-SHA256',Buffer.from(a+'.'+b),crypto.createPublicKey({key,format:'jwk'}),Buffer.from(c,'base64url')))
 return hash(p.sub)
 }catch{check(false,'Google could not verify this account. Please sign in again.',401)}
}
const total=o=>o.food+(o.fee||0)
const Ops=require('./dist/workflow.js')
db.exec('CREATE TABLE IF NOT EXISTS queue_seq(seq INTEGER PRIMARY KEY AUTOINCREMENT)')
function publicOrder(o){
 const {name,phone,address,notes,reference,payment,refund,priority,assigned,rider,recipient,...safe}=o
 return {...safe,refunded:!!refund,history:o.history.map(({state,time})=>({state,time}))}
}
function advance(o,state,actor='Guest',detail=''){
 o.state=state;o.history.push({state,time:Date.now(),actor,detail})
 return save('order',o.branch,o.id,o)
}
const team=()=>list('staff')
function manage(o,x,actor){
 const now=Date.now(),a=x.action
 function event(state,detail=''){
  o.history.push({state,time:now,actor,detail})
  return save('order',o.branch,o.id,o)
 }
 function code(v){
  const ref=str(v,48,4).toUpperCase()
  check(/^[A-Z0-9][A-Z0-9._/-]+$/.test(ref),'Use a valid transaction reference')
  check(!list('order').some(p=>p.payment?.code===ref||p.refund?.code===ref||(p.id!==o.id&&p.reference===ref)),'Reference already recorded')
  return ref
 }
 if(a==='Refunded'){
  check(Ops.payment(o)==='Refund due')
  o.refund={time:now,actor,code:code(x.code),amount:total(o)}
  return event('Refunded',o.refund.code)
 }
 check(!Ops.terminal(o),'Order already closed')
 if(a==='Paid'){
  check(!o.paid&&o.state!=='Quoted'&&o.fee!==null)
  check(['Cash','M-PESA','Card','Transfer'].includes(x.method),'Choose payment method')
  check(x.amount===total(o),'Amount must match the order total')
  const ref=x.method==='Cash'&&!x.code?code('CASH-'+o.id):code(x.code)
  if(x.method==='M-PESA')check(/^[A-Z0-9]{6,24}$/.test(ref),'Enter the M-PESA transaction code')
  const note=x.method==='M-PESA'&&o.reference&&ref!==o.reference?str(x.note,180,4):''
  o.paid=now
  o.payment={time:now,method:x.method,amount:total(o),code:ref,actor,receivedBy:str(x.receivedBy,80,2)}
  return event('Payment confirmed',[x.method,ref,'Received by '+o.payment.receivedBy,note].filter(Boolean).join(' · '))
 }
 if(a==='Cancelled'){
  check(!Ops.handed(o),'Already handed over')
  return advance(o,a,actor,str(x.note,180,3))
 }
 if(a==='Priority'){
  check(!Ops.handed(o))
  o.priority=!o.priority
  return event(o.priority?'Priority raised':'Normal priority',str(x.note,180,3))
 }
 if(a==='Assign'){
  o.assigned=str(x.assigned,80,2)
  return event('Assigned',o.assigned)
 }
 if(a==='Estimate'||a==='Preparing'){
  check(o.state==='Preparing'||a==='Preparing')
  if(x.minutes!=null){
   check(Number.isInteger(x.minutes)&&x.minutes>0&&x.minutes<=720,'Enter 1–720 minutes')
   o.due=now+x.minutes*60000
  }else delete o.due
  if(a==='Estimate')return event('Estimate updated',o.due?x.minutes+' min':'Cleared')
 }
 check(a&&Ops.next(o)===a,'Order cannot move to this stage')
 let detail=''
 if(a==='Quoted'){check(Number.isInteger(x.fee)&&x.fee>=0&&x.fee<=100000);o.fee=x.fee;detail='KES '+x.fee}
 if(a==='Preparing'){
  o.started=now;o.sequence=db.prepare('INSERT INTO queue_seq DEFAULT VALUES').run().lastInsertRowid
  o.assigned=str(x.assigned||actor,80,2)
  detail=o.assigned+(o.due?' · '+x.minutes+' min':'')
 }
 if(a==='Ready')o.ready=now
 if(a==='Out for delivery'){o.rider=str(x.rider,80,2);detail=o.rider}
 if(['Picked up','Delivered','Served'].includes(a)){
  o.handoff=now;o.recipient=str(x.recipient,80,2);detail=o.recipient
 }
 if(a==='Completed')o.completed=now
 return advance(o,a,actor,detail)
}
async function api(req,res,route,x){
 const b=x.branch,m=menus.get(b),ip=req.socket.remoteAddress
 const sid=(req.headers.cookie||'').match(/(?:^|; )cafe=([a-f0-9]+)/)?.[1]
 const limit=(key,n)=>{key+=ip;limits.set(key,(limits.get(key)||0)+1);check(limits.get(key)<=n,'Please wait a minute.',429)}
 limit('all',900)
 if(route==='login'){
 limit('login',10)
 const candidate=hash(str(x.key,256))
 const owner=crypto.timingSafeEqual(Buffer.from(candidate),Buffer.from(hash(password)))
 const member=owner?null:read('staff-'+candidate)
 check(owner||member?.active,'Invalid access key',401)
 const id=token();sessions.set(id,{expires:Date.now()+8*3600000,user:owner?'owner':'staff-'+candidate})
 res.setHeader('Set-Cookie','cafe='+id+'; HttpOnly; SameSite=Strict; Path=/api; Max-Age=28800'+(process.env.CAFE_ORIGIN?.startsWith('https:')?'; Secure':''))
 return {}
 }
 if(route==='logout'){sessions.delete(sid);return {}}
 if(['dashboard','manage','team'].includes(route)){
 const session=sessions.get(sid)
 check(session?.expires>Date.now(),'Sign in again',401)
 const owner=session.user==='owner',profile=read(session.user)
 check(owner||profile?.active,'Access disabled',401)
 const actor=profile?.name
 if(route==='team'){
  check(owner,'Owner access required',403)
  if(x.revoke){
   const member=team().find(s=>s.uid===x.revoke)
   check(member?.active)
   member.active=false;save('staff','',member.key,member);return {}
  }
  const name=str(x.name,60,2)
  check(![...team(),profile].some(s=>s?.name.toLowerCase()===name.toLowerCase()),'Use a unique staff name')
  if(!actor){save('owner','','owner',{name});return {}}
  const key=token(),k='staff-'+hash(key)
  save('staff','',k,{name,key:k,uid:token(),active:true})
  return {key}
 }
 if(route==='dashboard')return {owner,actor,staff:owner?team().map(({uid,name,active})=>({uid,name,active})):[],branches,orders:list('order'),events:list('event'),ratings:list('rating'),feedback:list('feedback')}
 check(actor,'Set your name under Staff first')
 const o=read(str(x.id,32,12));check(o?.state&&x.version===o.history.length,'Order changed. Refresh and retry.')
 return manage(o,x,actor)
 }
 check(m,'Unknown branch')
 if(route==='config'){
 const hits={}
 for(const e of list('event',Date.now()-7*day))if(e.branch===b&&e.action==='View')hits[e.id]=(hits[e.id]||0)+1
 return {google,mpesa,hot:Object.keys(hits).sort((a,b)=>hits[b]-hits[a]).slice(0,5).map(Number)}
 }
 if(route==='event'){
 check(['View','Taste prompt','Add','Like','Pass','Category','Checkout','Pair','Visit','Search','Order now'].includes(x.action))
 const dish=m.find(y=>y.id===x.id)
 check(dish||['Category','Checkout','Search','Visit'].includes(x.action))
 save('event',b,token(),{action:x.action,id:dish?.id,dish:dish?.n,category:dish?.cat||str(x.category||'',70)})
 return {}
 }
 if(route==='feedback'||route==='rating'){
 limit('feedback',15)
 const rated=route==='rating'
 const key=rated?'rating-'+b+await identity(x.credential):token()
 check(['Yes','No'].includes(x.visited))
 if(rated)check(Number.isInteger(x.stars)&&x.stars>=1&&x.stars<=5)
 save(route,b,key,{visited:x.visited,stars:rated?x.stars:null,service:str(x.service,60),comment:str(x.comment,500)})
 return {}
 }
 const secret=str(x.secret,64,40),id=hash(b+secret).slice(0,20)
 const existing=read(id)
 if(route==='order'&&!existing){
 limit('order',30)
 const lines=Object.entries(x.bag||{});check(lines.length&&lines.length<=500)
 let food=0
 const items=lines.map(([key,n])=>{
 check(/^\d+-[01](:\d+-[01])?$/.test(key)&&Number.isInteger(n)&&n>0&&n<=999&&Object.hasOwn(x.bag,key.split(':')[0]))
 const [i,s]=key.split(':').pop().split('-'),y=m.find(z=>z.id===Number(i))
 check(y?.p[s],'Item unavailable')
 food+=n*y.p[s]
 return {key,n,dish:y.n+(y.p.length===2?(s==='1'?' · Double':' · Small'):''),price:y.p[s]}
 })
 const kind=x.kind,phone=str(x.phone,22,9)
 check(['Delivery','Pickup','Dine in'].includes(kind)&&/^\+?\d{9,15}$/.test(phone),'Check your phone number')
 check(x.method==='Pay in person'||(mpesa&&x.method==='M-PESA'))
 const o={id,kind,phone,name:str(x.name,80,2),notes:str(x.notes||'',300),address:kind==='Delivery'?str(x.address,250,5):'',method:x.method,items,food,fee:kind==='Delivery'?null:0,history:[],branch:b}
 return publicOrder(advance(o,'Received'))
 }
 check(existing?.branch===b,'Order not found',404)
 const o=existing
 if(route==='accept'){check(o.state==='Quoted'&&x.fee===o.fee);advance(o,'Accepted')}
 else if(route==='decline'){check(['Quoted','Received'].includes(o.state)&&!o.paid);advance(o,'Cancelled')}
 else if(route==='reference'){
 check(o.method==='M-PESA'&&o.fee!==null&&!o.paid&&!o.reference&&!['Quoted','Cancelled'].includes(o.state))
 o.reference=str(x.reference,24,6).toUpperCase();check(/^[A-Z0-9]+$/.test(o.reference))
 check(!list('order').some(y=>y.reference===o.reference||y.payment?.code===o.reference||y.refund?.code===o.reference),'Reference already submitted')
 o.history.push({state:'Payment submitted',actor:'Guest',time:Date.now()});save('order',b,id,o)
 }else check(['track','order'].includes(route))
 return publicOrder(o)
}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.jpeg':'image/jpeg','.jpg':'image/jpeg','.jfif':'image/jpeg','.png':'image/png','.woff':'font/woff','.txt':'text/plain'}
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin')
 try{
 let url=new URL(req.url,'http://localhost'),p=decodeURIComponent(url.pathname)
 if(p.startsWith('/api/')){
 res.setHeader('Content-Type','application/json')
 check(req.method==='POST'&&req.headers['content-type']==='application/json','Invalid request',403)
 const origin=process.env.CAFE_ORIGIN
 check(origin?req.headers.origin===origin:['127.0.0.1','localhost'].some(host=>req.headers.origin==='http://'+host+':'+server.address().port),'Invalid origin',403)
 let raw='';req.setEncoding('utf8')
 for await(const chunk of req){raw+=chunk;check(raw.length<=36000)}
 const out=await api(req,res,p.slice(5),JSON.parse(raw))
 return res.end(JSON.stringify(out))
 }
 if(p==='/admin'||p==='/admin/')p='/admin.html'
 let f=path.resolve(root,'.'+p)
 check(f===root||f.startsWith(root+path.sep))
 if(fs.statSync(f).isDirectory())f=path.join(f,'index.html')
 const bytes=fs.readFileSync(f)
 res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream')
 res.end(bytes)
 }catch(e){res.statusCode=e.codeHTTP||(req.method==='GET'?404:400);res.end(JSON.stringify({error:e.codeHTTP?e.message:'Request unavailable'}))}
})
server.listen(Number(process.env.CAFE_PORT||8085),'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+server.address().port+'/';
 console.log("Admin  "+url+"admin   Access key in "+file)
 console.log('Enjoy Cafe running at '+url+'   Press Ctrl+C to stop.');
 if(process.platform==='win32' && process.argv.includes('--open'))require('node:child_process').spawn('explorer.exe',[url],{stdio:'ignore'}).unref();
});
