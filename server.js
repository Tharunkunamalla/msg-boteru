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
const {claimBottle,countAdrift,myBottles,purgeExpired,unexpired} = require('./discover.mjs');
const run=(sql,...args)=>db.prepare(sql).run(...args);
const get=(sql,...args)=>db.prepare(sql).get(...args);
db.prepare(purgeExpired).run();
setInterval(() => db.prepare(purgeExpired).run(), 60000).unref();
http.createServer(async(req,res)=>{
 const url=req.url.split('?')[0];
 const files={'/':['index.html','text/html'],'/app.js':['dist/app.js','text/javascript'],'/style.css':['style.css','text/css']};
 if(Object.hasOwn(files,url)){const [file,type]=files[url];res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});return res.end(fs.readFileSync(path.join(__dirname,file)));}
 if(url==='/api/count' && req.method==='GET'){
   const total=db.prepare(countAdrift).get(Date.now());
   res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'public, max-age=30'});
   return res.end(JSON.stringify(total));
 }
 let person=(req.headers.cookie||'').match(/(?:^|; )drift=([a-f0-9-]{36})(?:;|$)/)?.[1];
 if(!person){person=randomUUID();res.setHeader('Set-Cookie','drift='+person+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000');}
 const send=(code,value)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
 try{
 if(url==='/api/me'&&req.method==='GET')return send(200,db.prepare(myBottles).all(person));
 if(req.method!=='POST'||!['/api/cast','/api/find','/api/reply','/api/release'].includes(url))return send(404,{});
 let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>10000)return send(413,{});}
 const {body,id}=JSON.parse(raw||'{}');const now=Date.now();
 if(url==='/api/cast'||url==='/api/reply'){if(typeof body!=='string'||!body.trim()||body.trim().length>1000)return send(400,{error:'Write between 1 and 1,000 characters.'});}
 if(url==='/api/cast'){run('INSERT INTO bottles(id,author,body) VALUES(?,?,?)',randomUUID(),person,body.trim());return send(201,{});}
 if(url==='/api/find'){
 const item=db.prepare(claimBottle).get({'1':person,'2':now,'3':randomUUID(),'4':now+3600000});
 return send(200,item||null);}
 if(!get('SELECT id FROM bottles WHERE id=? AND holder=? AND until>? AND reply IS NULL AND '+unexpired,id,person,now))return send(409,{error:'This bottle has drifted away.'});
 if(url==='/api/reply')run('UPDATE bottles SET reply=?,holder=NULL WHERE id=?',body.trim(),id);
 else{run('INSERT OR IGNORE INTO skips VALUES(?,?)',id,person);run('UPDATE bottles SET holder=NULL WHERE id=?',id);}
 send(200,{});
 }catch{send(400,{error:'The request could not be completed.'});}
}).listen(process.env.PORT||3000);

