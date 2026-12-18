const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {randomUUID} = require('node:crypto');
const {DatabaseSync} = require('node:sqlite');
const db = new DatabaseSync(path.join(__dirname,'ocean.sqlite'));
db.exec(fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8'));
const columns = db.prepare('PRAGMA table_info(bottles)').all().map(column => column.name);
for (const name of ['country', 'reply_country']) {
  if (!columns.includes(name)) db.exec('ALTER TABLE bottles ADD COLUMN ' + name + ' TEXT');
}
const {findBottle, countAdrift, myBottles, collectReplies, skipBottle, replyToBottle, purgeResponses, purgeExpired} = require('./discover.mjs');
const run=(sql,...args)=>db.prepare(sql).run(...args);
function cleanup() {
  db.prepare(purgeResponses).run();
  db.prepare(purgeExpired).run();
}
cleanup();
setInterval(cleanup, 60000).unref();
http.createServer(async(req,res)=>{
 const url=req.url.split('?')[0];
 const files={'/':['index.html','text/html'],'/app.js':['dist/app.js','text/javascript'],'/style.css':['style.css','text/css']};
 if(Object.hasOwn(files,url)){const [file,type]=files[url];res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});return res.end(fs.readFileSync(path.join(__dirname,file)));}
 if(url==='/api/count' && req.method==='GET'){
   const total=db.prepare(countAdrift).get();
   res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'public, max-age=30'});
   return res.end(JSON.stringify(total));
 }
 let person=(req.headers.cookie||'').match(/(?:^|; )drift=([a-f0-9-]{36})(?:;|$)/)?.[1];
 if(!person && url==='/api/me'){res.setHeader('Cache-Control','no-store');return res.end('[]');}
 if(!person){person=randomUUID();res.setHeader('Set-Cookie','drift='+person+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000');}
 const send=(code,value)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
 try{
 if(url==='/api/me'&&req.method==='GET')return send(200,collectReplies(db.prepare(myBottles).all(person)));
 if(req.method!=='POST'||!['/api/cast','/api/find','/api/reply','/api/release'].includes(url))return send(404,{});
 let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>10000)return send(413,{});}
 const {body,id}=JSON.parse(raw||'{}');
 if(url==='/api/cast'||url==='/api/reply'){if(typeof body!=='string'||!body.trim()||body.trim().length>1000)return send(400,{error:'Write between 1 and 1,000 characters.'});}
 if(url==='/api/cast'){run('INSERT INTO bottles(id,author,body) VALUES(?,?,?)',randomUUID(),person,body.trim());return send(201,{});}
 if(url==='/api/find'){
   return send(200,db.prepare(findBottle).get({'1':person,'2':randomUUID()}) || null);
 }
 if(typeof id !== 'string') return send(400,{});
 const result = url === '/api/reply'
   ? db.prepare(replyToBottle).run({'1':person,'2':id,'3':body.trim(),'4':null})
   : db.prepare(skipBottle).run({'1':person,'2':id});
 if (!result.changes) return send(409,{error:'This bottle has expired or you already responded.'});
 send(200,{});
 }catch{send(400,{error:'The request could not be completed.'});}
}).listen(process.env.PORT||3000);

