const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {randomUUID} = require('node:crypto');
const {DatabaseSync} = require('node:sqlite');
const db = new DatabaseSync(path.join(__dirname,'ocean.sqlite'));
db.exec("CREATE TABLE IF NOT EXISTS bottles(id TEXT PRIMARY KEY, author TEXT, body TEXT, holder TEXT, until INTEGER, reply TEXT); CREATE TABLE IF NOT EXISTS skips(id TEXT,person TEXT, PRIMARY KEY(id,person))");
const run=(sql,...args)=>db.prepare(sql).run(...args);
const get=(sql,...args)=>db.prepare(sql).get(...args);
http.createServer(async(req,res)=>{
 const url=req.url.split('?')[0];
 const files={'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/style.css':['style.css','text/css'],'/sea.js':['sea.js','text/javascript']};
 if(Object.hasOwn(files,url)){const [file,type]=files[url];res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});return res.end(fs.readFileSync(path.join(__dirname,file)));}
 let person=(req.headers.cookie||'').match(/(?:^|; )drift=([a-f0-9-]{36})(?:;|$)/)?.[1];
 if(!person){person=randomUUID();res.setHeader('Set-Cookie','drift='+person+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000');}
 const send=(code,value)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
 try{
 if(url==='/api/me'&&req.method==='GET')return send(200,db.prepare('SELECT body,reply FROM bottles WHERE author=? ORDER BY rowid DESC').all(person));
 if(req.method!=='POST'||!['/api/cast','/api/find','/api/reply','/api/release'].includes(url))return send(404,{});
 let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>10000)return send(413,{});}
 const {body,id}=JSON.parse(raw||'{}');const now=Date.now();
 if(url==='/api/cast'||url==='/api/reply'){if(typeof body!=='string'||!body.trim()||body.trim().length>1000)return send(400,{error:'Write between 1 and 1,000 characters.'});}
 if(url==='/api/cast'){run('INSERT INTO bottles(id,author,body) VALUES(?,?,?)',randomUUID(),person,body.trim());return send(201,{});}
 if(url==='/api/find'){
 const item=get('SELECT id,body FROM bottles WHERE holder=? AND until>? AND reply IS NULL',person,now)||get('SELECT id,body FROM bottles WHERE author!=? AND (holder IS NULL OR until<=?) AND reply IS NULL AND id NOT IN(SELECT id FROM skips WHERE person=?) ORDER BY random() LIMIT 1',person,now,person);
 if(item)run('UPDATE bottles SET holder=?,until=? WHERE id=?',person,now+3600000,item.id);
 return send(200,item||null);}
 if(!get('SELECT id FROM bottles WHERE id=? AND holder=? AND until>? AND reply IS NULL',id,person,now))return send(409,{error:'This bottle has drifted away.'});
 if(url==='/api/reply')run('UPDATE bottles SET reply=?,holder=NULL WHERE id=?',body.trim(),id);
 else{run('INSERT OR IGNORE INTO skips VALUES(?,?)',id,person);run('UPDATE bottles SET holder=NULL WHERE id=?',id);}
 send(200,{});
 }catch{send(400,{error:'The request could not be completed.'});}
}).listen(process.env.PORT||3000);
