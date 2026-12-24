import {randomBytes,scryptSync} from 'node:crypto'
import {writeFileSync,existsSync,mkdirSync,readFileSync} from 'node:fs'
import {createInterface} from 'node:readline/promises'
export function issue(name,email){
 const password=randomBytes(18).toString('base64url')
 const salt=randomBytes(16).toString('hex')
 const hash=scryptSync(password,salt,64).toString('hex')
 return {user:{name,email,salt,hash},password}
}
export async function addAccount(){
 mkdirSync('data',{recursive:true})
 const file='data/accounts.json'
 const users=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):[]
 const rl=createInterface({input:process.stdin,output:process.stdout})
 try{
 const name=(await rl.question('Display name: ')).trim()
 const email=(await rl.question('Email for login: ')).trim().toLowerCase()
 if(!name||name.length>100||email.length>150||!/^\S+@\S+\.\S+$/.test(email))throw Error('Enter a display name and valid email.')
 if(users.some(u=>u.email===email))throw Error('Account already exists.')
 const {user,password}=issue(name,email)
 writeFileSync(file,JSON.stringify([...users,user]),{mode:0o600})
 console.log('Save this generated password now. It is shown only once.\n'+password+'\n')
 }finally{rl.close()}
}
