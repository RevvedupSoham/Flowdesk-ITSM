import {types,statuses,priorities,categories,defaults,hour,transition,autoClose} from './shared.ts'
const subjects=['VPN connection fails for remote users','Access to Salesforce CRM','Outlook keeps crashing on startup','Production database latency spike','New laptop for onboarding','Unable to connect to office Wi-Fi','Password reset for employee portal','Upgrade core network switches','Shared drive permissions missing','Microsoft Teams audio issues','Recurring DNS resolution failures','Install Adobe Creative Cloud','Printer unavailable on third floor','Email delivery delayed','Configure multi-factor authentication','Deploy payroll application update','Monitor flickering after login','Restore deleted project folder','Intermittent storage outages','Replace faulty docking station','HR portal returns error 500','Provision staging environment','Update firewall rules','Calendar sync failure','Request second monitor','Cannot open encrypted email','Backup job failed','Phone extension setup','Recurring API timeout','Install security updates','Wireless mouse replacement','Slow file transfers','Add user to design group','Laptop battery replacement','Configure conference room display','Desktop login issue']
const response=(data:any,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const fail=(error:string)=>response({error},400)
async function context({email,name,db}:any){
 const get=async()=>Object.fromEntries((await db.prepare('SELECT * FROM settings').all()).results.map((x:any)=>[x.key,x.value]))
 let s=await get()
 if(!s.owner&&!s.initialized){
 const batch=subjects.map((title,i)=>{
 const p=[0,2,1,0,3,1,2,1,2,3][i%10],created=Date.now()-hour*([1.6,2,7.35,4.6,5,6.8,9,10][i]??(i-6)*6)
 const status=statuses[i>=12&&i%3!==0?3:[1,0,2,1,0,1,2,0,1,1][i%10]]
 const t={title,created,type:types[[0,1,0,0,1,0,1,3,0,0,2,1,0,0,1,3,0,1,2,1,0,1,3,0,1,0,0,1,2,3,1,0,1,1,1,0][i]],category:categories[[0,1,4,5,2,0,1,0,1,3,0,3,2,4,1,3,2,5,5,2,3,5,0,4,2,4,5,6,5,3,2,0,1,2,2,1][i]],priority:priorities[p],status,agent:i%6===1?'':defaults.agents[i%5],requester:['Jordan Lee','Ananya Roy','Sam Taylor','Oliver Chen'][i%4],description:title+'. Please investigate and confirm once complete.',due:created+hour*defaults.hours[p],...(status==="Resolved"?{resolvedBy:defaults.agents[i%5],resolutionCode:"Permanent fix",resolutionNotes:"Service restored and checked with the support team.",confirmation:"Awaiting confirmation",closeAt:created+171*hour}:{}),resolved:status==='Resolved'?created+hour*3:0,history:[{at:created,by:'Sample data',text:'Ticket created'}]}
 return db.prepare("INSERT OR IGNORE INTO tickets(id,data,sample) SELECT ?,?,1 WHERE NOT EXISTS(SELECT 1 FROM settings WHERE key IN ('owner','initialized'))").bind(1048-i,JSON.stringify(t))
 })
 await db.batch([...batch,db.prepare("INSERT OR IGNORE INTO settings VALUES('initialized','1')")])
 s=await get()
 }
 const {hours,agents,closeDays}=JSON.parse(s.config||'{}')
 const config={hours:hours??defaults.hours,agents:agents??defaults.agents,closeDays:closeDays??defaults.closeDays}
 const now=Date.now()
 const expired=(await db.prepare("SELECT id,version,data FROM tickets WHERE json_extract(data,'$.status')='Resolved' AND json_extract(data,'$.closeAt') BETWEEN 1 AND ?").bind(now).all()).results
 for(let i=0;i<expired.length;i+=40){
 await db.batch(expired.slice(i,i+40).map((r:any)=>db.prepare('UPDATE tickets SET data=?,version=version+1 WHERE id=? AND version=?').bind(JSON.stringify(autoClose(JSON.parse(r.data),now)),r.id,r.version)))
 }
 return {db,config,email,name}
}
export async function GET(user:any){
 const c=await context(user);if(!c)return response({error:'Sign in required'},401)
 const {db,config,email,name}=c
 const rows=(await db.prepare("SELECT * FROM tickets ORDER BY id DESC").all()).results
 return response({name,email,config,tickets:rows.map(({data,...r})=>({...JSON.parse(data),...r}))})
}
export async function POST(req:Request,user:any){
 if(req.headers.get('content-type')!=='application/json'||req.headers.get('sec-fetch-site')==='cross-site')return fail('Invalid request')
 const c=await context(user);if(!c)return response({},401)
 const {db,config,email,name}=c, b:any=await req.json(),now=Date.now()
 if(b.action==='clear'){await db.prepare('DELETE FROM tickets WHERE sample=1').run();return response({ok:true})}
 const valid=(v:any,n=100)=>typeof v==='string'&&v.trim()&&v.length<=n
 if(b.action==='config'){
 const {hours,agents,closeDays}=b
 if(!Number.isInteger(closeDays)||closeDays<0||closeDays>365)return fail("Choose 0 to 365 days.")
 if(!Array.isArray(hours)||hours.length!==4||!hours.every(v=>Number.isInteger(v)&&v>0&&v<=8760)||!Array.isArray(agents)||!agents.every(v=>valid(v)))return fail('Check service targets and team details')
 await db.prepare("INSERT OR REPLACE INTO settings VALUES('config',?)").bind(JSON.stringify({hours,agents,closeDays})).run()
 return response({ok:true})
 }
 const {id,version,note='',title,type,priority,category,status,agent,description,requester}=b
 if(!valid(title,160)||!valid(requester,150)||typeof description!=='string'||description.length>5000||typeof note!=='string'||note.length>3000||!types.includes(type)||!priorities.includes(priority)||!categories.includes(category)||!statuses.includes(status)||typeof agent!=='string'||agent.length>100)return fail('Check all ticket fields')
 const old=id?await db.prepare('SELECT data FROM tickets WHERE id=? AND version=?').bind(id,version).first():null
 if(old&&JSON.parse(old.data).type!==type)return fail('Ticket type is fixed after creation')
 if(id&&!old)return fail('Ticket changed. Refresh and retry.')
 const prev=old?JSON.parse(old.data):null
 let record:string
 try{record=JSON.stringify(transition(prev,{...b,note},c,now))}catch(e:any){return fail(e.message)}
 const result=id?await db.prepare('UPDATE tickets SET data=?,version=version+1 WHERE id=? AND version=?').bind(record,id,version).run():await db.prepare('INSERT INTO tickets(data) VALUES(?)').bind(record).run()
 return result.meta.changes?response({id:id||result.meta.last_row_id}):fail('Refresh to see newer changes')
}
