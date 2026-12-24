import {createServer} from 'node:http'
import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {connect} from './db.mjs'
import {addAccount} from './accounts.mjs'
import {GET,POST} from './app/api.ts'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const production=process.env.NODE_ENV==='production'
const port=Number(process.env.PORT||3000)
const host=production?'0.0.0.0':'127.0.0.1'
if(!production&&!existsSync('data/accounts.json')) await addAccount()
if(production&&(!process.env.FLOWDESK_USERS||!process.env.DATA_DIR))throw Error('Set FLOWDESK_USERS and DATA_DIR before deploying.')
const users=JSON.parse(production?process.env.FLOWDESK_USERS:readFileSync('data/accounts.json','utf8'))
if(!Array.isArray(users)||!users.length||users.some(u=>!u.email||!u.name||!u.salt||!/^[0-9a-f]{128}$/.test(u.hash)))throw Error('Invalid account configuration')
const db=connect(process.env.DATA_DIR||'data')
const sessions=new Map(),attempts=new Map()
const cookie=production?'__Host-flowdesk':'flowdesk'
const attributes='; Path=/; HttpOnly; SameSite=Lax'+(production?'; Secure':'')
const page=body=>'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Flowdesk | Service Operations</title><link rel="stylesheet" href="/app.css"></head><body>'+body+'</body></html>'
const login=message=>page(`<article style="max-width:410px;margin:12vh auto;padding:32px"><h1>Flowdesk</h1><p>Sign in to Service Operations</p><form method="post" action="/login"><label>Email<input required type="email" name="email" autocomplete="username"></label><label>Password<input required type="password" name="password" autocomplete="current-password"></label><p class="error" role="alert">${message}</p><button class="primary">Sign in</button></form></article>`)
const assets={'/app.css':['text/css',readFileSync('app/globals.css')],'/app.js':['text/javascript',readFileSync('public/app.js')]}
setInterval(()=>{for(const map of [sessions,attempts])for(const [k,v] of map)if(v.until<Date.now())map.delete(k)},60000).unref()
createServer(async(req,res)=>{
 const path=req.url
 const send=(code,body='',type='text/plain')=>{res.writeHead(code,{'Content-Type':type+'; charset=utf-8'});res.end(body)}
 const redirect=()=>{res.setHeader('Location','/');send(303)}
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
 try{
 if(!production&&!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host))return send(403)
 if(path==='/health')return send(200,'ok')
 if(Object.hasOwn(assets,path))return send(200,assets[path][1],assets[path][0])
 const id=req.headers.cookie?.split(/; */).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)
 const session=sessions.get(id)
 const user=session&&session.until>Date.now()?session.user:null
 if(req.method==='GET'){
  if(path==='/')return send(200,user?page('<div id="root"></div><script src="/app.js" defer></script>'):login(''),'text/html')
  if(path!=='/api')return send(404)
 }else if(req.method==='POST'){
  if(req.headers.origin!==(production?'https://':'http://')+req.headers.host)return send(403,'Invalid origin')
  if(path==='/logout'){
   sessions.delete(id)
   res.setHeader('Set-Cookie',cookie+'=; Max-Age=0'+attributes)
   return redirect()
  }
  if(path!=='/login'&&path!=='/api')return send(404)
 }else return send(405)
 let body=''
 req.setEncoding('utf8')
 for await(const chunk of req){body+=chunk;if(body.length>1000000)return send(413)}
 if(path==='/login'){
  const form=new URLSearchParams(body)
  const account=users.find(u=>u.email===form.get('email')?.trim().toLowerCase())
  const key=account?.email||'unknown'
  let limit=attempts.get(key)
  if(!limit||limit.until<Date.now()){limit={until:Date.now()+60000,n:0};attempts.set(key,limit)}
  if(++limit.n>10)return send(429,login('Try again in one minute.'),'text/html')
  const check=await promisify(scrypt)((form.get('password')||'').slice(0,256),account?.salt||users[0].salt,64)
  if(!account||!timingSafeEqual(check,Buffer.from(account.hash,'hex')))return send(401,login('Check your email and password.'),'text/html')
  attempts.delete(key)
  sessions.delete(id)
  const token=randomBytes(32).toString('hex')
  sessions.set(token,{until:Date.now()+28800000,user:{name:account.name,email:account.email,db}})
  res.setHeader('Set-Cookie',cookie+'='+token+'; Max-Age=28800'+attributes)
  return redirect()
 }
 if(!user)return send(401,'{"error":"Sign in required"}','application/json')
 const response=req.method==='GET'?await GET(user):await POST(new Request('http://localhost/api',{method:'POST',headers:{'content-type':req.headers['content-type']||''},body}),user)
 send(response.status,await response.text(),'application/json')
 }catch(e){console.error(e.message);send(400,'{"error":"Unable to process request"}','application/json')}
}).listen(port,host,()=>console.log(production?'Flowdesk listening on '+port:'Open http://127.0.0.1:'+port+' in your browser. Press Ctrl+C to stop.'))
