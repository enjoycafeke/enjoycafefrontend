const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const el={}
const ctx={document:{getElementById:id=>id==='rows'&&!el.content.innerHTML.includes('id="rows"')?null:el[id]??={value:'',innerHTML:'',showModal(){}}},setInterval(){},console,fetch:()=>new Promise(()=>{}),assert}
vm.runInNewContext(['workflow','operations','admin'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n;\n')+`
const base={id:'112233445566',branch:'karen',kind:'Pickup',name:'Customer',phone:'0700000000',address:'',notes:'',time:Date.now(),items:[{key:'15-0',dish:'Meal',price:750,n:1}],fee:0,food:750,method:'Pay in person'}
db={owner:true,actor:'Mary',staff:[],events:[],feedback:[],ratings:[],orders:stages.map((state,i)=>({...base,state,id:base.id+i,paid:state==='Completed'?Date.now():null,history:[{state,time:Date.now()}]}))}
for(page of ['Overview','Kitchen','Orders','Deliveries','Payments','Staff','Activity','Feedback','Customers','Menu insights']){
 draw()
 if(['Orders','Payments','Kitchen'].includes(page)){
 for(const layer of layers){filters.layer=layer;fillRows();for(let i=0;i<view.length;i++){
 openOrder(i)
 if(view[i].state==='Completed')assert($('drawer').innerHTML.includes('Unrecorded'))
 }}
 }
 console.log('Checked',page)
}
`,ctx)
