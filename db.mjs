import {DatabaseSync} from 'node:sqlite'
import {mkdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
export function connect(dir){
 mkdirSync(dir,{recursive:true})
 const sql=new DatabaseSync(join(dir,'flowdesk.sqlite'))
 sql.exec('PRAGMA busy_timeout=5000;'+readFileSync(new URL('./schema.sql',import.meta.url),'utf8'))
 function prepare(query){
  const statement=sql.prepare(query)
  let args=[]
  return {
   bind(...values){args=values;return this},
   all(){return {results:statement.all(...args)}},
   first(){return statement.get(...args)},
   run(){const {changes,lastInsertRowid}=statement.run(...args);return {meta:{changes,last_row_id:lastInsertRowid}}}
  }
 }
 return {prepare,batch(items){
  sql.exec('BEGIN IMMEDIATE')
  try{const result=items.map(s=>s.run());sql.exec('COMMIT');return result}
  catch(e){sql.exec('ROLLBACK');throw e}
 }}
}
