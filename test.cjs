const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cafe-test-'))
const server=require('node:child_process').spawn(process.execPath,['server.cjs'],{env:{...process.env,CAFE_DATA:dir,CAFE_PORT:'0',CAFE_ORIGIN:'',CAFE_ADMIN_KEY:'',MPESA_INSTRUCTIONS:'Test merchant'}})
server.stderr.pipe(process.stderr)
server.stdout.once('data',async line=>{
 try{
 const url=line.toString().match(/http:\/\/127.0.0.1:\d+/)[0]
 let cookie=''
 async function post(route,data={},status=200){
 const r=await fetch(url+'/api/'+route,{method:'POST',headers:{Origin:url,'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify({branch:'karen',...data})})
 const result=await r.json()
 assert.equal(r.status,status,route+JSON.stringify(result).slice(0,170))
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
 return result
 }
 for(const file of ['/','/karen/','/haile/','/admin','/cafe.js','/admin.js'])assert.equal((await fetch(url+file)).status,200)
 assert.equal((await fetch(url+'/private/admin-key.txt')).status,404)
 await post('dashboard',{},401)
 await post('login',{key:fs.readFileSync(path.join(dir,'admin-key.txt'),'utf8')})
 await post('team',{name:'Owner Test'})
 const master=cookie
 const staff=await post('team',{name:'Cashier Test'})
 await post('login',staff)
 const personal=cookie
 await post('team',{name:'No permission'},403)
 let secret='x'.repeat(43)
 const x={secret,kind:'Delivery',phone:'0700000000',name:'Customer',address:'Delivery Street',method:'M-PESA',bag:{'15-0':1,'15-0:59-1':2},food:1}
 await post('order',{...x,bag:{'15-0:59-1':1}},400)
 const o=await post('order',x)
 assert.equal(o.food,1530);assert.equal(o.phone,undefined)
 assert.equal((await post('order',x)).id,o.id)
 const manage=(action,version,fee,status)=>post('manage',{id:o.id,action,version,fee},status)
 await manage('Paid',1,0,400)
 await manage('Quoted',1,150)
 await manage('Preparing',2,0,400)
 await post('accept',{secret,fee:1},400)
 await post('accept',{secret,fee:150})
 await post('reference',{secret,reference:'TXTEST987'})
 assert(!(await post('track',{secret})).paid)
 await post('manage',{id:o.id,version:4,action:'Preparing',minutes:20,assigned:'Chef Test'})
 await manage('Ready',4,0,400)
 await manage('Ready',5)
 await post('manage',{id:o.id,version:6,action:'Out for delivery',rider:'Test Courier'})
 await manage('Completed',7,0,400)
 await post('manage',{id:o.id,version:7,action:'Delivered',recipient:'Test customer'})
 await manage('Completed',8,0,400)
 const payment={id:o.id,action:'Paid',version:8,method:'M-PESA',amount:1680,receivedBy:'Front counter',code:'TXTEST987'}
 await post('manage',{...payment,amount:1},400)
 await post('manage',payment)
 await manage('Completed',9)
 const result=await post('track',{secret})
 assert(!JSON.stringify(result).includes('Cashier Test'))
 assert(!result.payment&&!result.rider&&!result.recipient)
 const record=(await post('dashboard')).orders[0]
 assert.equal(record.payment.actor,'Cashier Test')
 assert.equal(record.payment.code,'TXTEST987')
 assert.equal(record.due-record.started,1200000)
 assert(record.completed>=record.handoff&&record.handoff>=record.ready)
 assert.equal((await post('track',{secret})).state,'Completed')
 await post('track',{secret,branch:'haile'},404)
 for(const kind of ['Pickup','Dine in']){
 const body={...x,branch:'haile',kind,method:'Pay in person',secret:kind+secret,bag:{'21-0':2}}
 const r=await post('order',body);assert.equal(r.food,700)
 await post('decline',body)
 }
 await post('event',{action:'View',id:15})
 assert.deepEqual((await post('config')).hot,[15])
 await post('feedback',{visited:'Yes',service:'Good',comment:'Lovely'})
 await post('rating',{visited:'Yes',stars:5,credential:'x'.repeat(50)},401)
 const db=await post('dashboard')
 assert.equal(db.orders.length,3);assert.equal(db.orders.filter(y=>y.paid).length,1)
 assert.equal(db.feedback.length,1)
 for(const kind of ['Pickup','Dine in','Refund']){
 const placed=await post('order',{...x,secret:kind+secret+'test',kind:kind==='Refund'?'Pickup':kind,method:'Pay in person'})
 const id=placed.id
 await post('manage',{...payment,id,amount:1530,version:1},400)
 await post('manage',{...payment,id,amount:1530,version:1,method:'Cash',code:''})
 if(kind==='Refund'){
 await post('manage',{id,action:'Cancelled',note:'Guest requested',version:2})
 await post('manage',{id,action:'Refunded',code:'REF1234',version:3})
 await post('manage',{id,action:'Refunded',code:'REF1235',version:4},400)
 continue
 }
 await post('manage',{id,action:'Priority',note:'Rush request',version:2})
 await post('manage',{id,action:'Preparing',version:3})
 await post('manage',{id,action:'Ready',version:4})
 await post('manage',{id,action:kind==='Pickup'?'Picked up':'Served',recipient:'Guest',version:5})
 await post('manage',{id,action:'Completed',version:6})
 }
 cookie=master
 const dashboard=await post('dashboard')
 await post('team',{revoke:dashboard.staff[0].uid})
 cookie=personal;await post('dashboard',{},401)
 cookie=master
 const ops=require('./dist/workflow.js')
 assert.equal(ops.payment(dashboard.orders.find(x=>x.refund)),'Refunded')
 assert.deepEqual([{started:5},{started:3},{started:6,priority:true}].sort(ops.queue).map(x=>x.started),[6,3,5])
 await post('logout');await post('dashboard',{},401)
 console.log('Order, delivery, payment, tracking, analytics and access checks passed')
 }catch(e){console.error(e);process.exitCode=1}finally{server.kill()}
})
server.on('exit',()=>fs.rmSync(dir,{recursive:true,force:true}))
