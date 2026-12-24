import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtempSync,cpSync,writeFileSync,rmSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {issue} from '../accounts.mjs'
test('portable server login, update, restart, logout and session invalidation',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'flowdesk-'))
 const port=32000+Math.floor(Math.random()*10000)
 const origin='http://127.0.0.1:'+port
 const {user,password}=issue('QA','qa@example.test')
 let server,cookie=''
 async function boot(){
 server=spawn(process.execPath,['server.mjs'],{cwd:dir,env:{...process.env,NODE_ENV:'development',PORT:String(port),DATA_DIR:join(dir,'data')},stdio:['ignore','pipe','inherit']})
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Server exited')})])
 }
 async function stop(){if(server&&server.exitCode===null&&!server.killed){const wait=once(server,'exit');server.kill();await wait}}
 function request(path,body){return fetch(origin+path,{method:body?'POST':'GET',redirect:'manual',headers:{origin,cookie,'content-type':path==='/login'?'application/x-www-form-urlencoded':'application/json'},body})}
 async function login(){const r=await request('/login',new URLSearchParams({email:user.email,password}));assert.equal(r.status,303);cookie=r.headers.get('set-cookie').split(';')[0]}
 try{
 for(const file of ['app','public','server.mjs','schema.sql','accounts.mjs','db.mjs','package.json'])cpSync(file,join(dir,file),{recursive:true})
 mkdirSync(join(dir,'data'));writeFileSync(join(dir,'data/accounts.json'),JSON.stringify([user]))
 await boot()
 assert.equal((await request('/api')).status,401)
 await login()
 assert.match(await (await request('/')).text(),/app.js/)
 const {tickets}=await (await request('/api')).json()
 assert.equal(tickets.length,36)
 const updated={...tickets[0],status:'On hold',holdReason:'Awaiting caller',note:'Test'}
 assert.equal((await request('/api',JSON.stringify(updated))).status,200)
 await stop();await boot();await login()
 assert.equal((await (await request('/api')).json()).tickets[0].status,'On hold')
 assert.equal((await request('/logout','logout')).status,303)
 assert.equal((await request('/api')).status,401)
 }finally{await stop();rmSync(dir,{recursive:true,force:true})}
})
