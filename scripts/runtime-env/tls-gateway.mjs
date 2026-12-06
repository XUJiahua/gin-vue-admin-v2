// Task-owned TLS gateway. Never changes host trust or public routing.
import https from 'node:https'
import http from 'node:http'
import { readFileSync } from 'node:fs'
const config=JSON.parse(readFileSync(process.argv[2]))
const server=https.createServer({key:readFileSync(config.key),cert:readFileSync(config.cert)},(req,res)=>{
 const upstream=http.request({hostname:'127.0.0.1',port:config.upstream,method:req.method,path:req.url,headers:{...req.headers,'x-forwarded-proto':'https'}},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res)})
 upstream.on('error',()=>{res.writeHead(502);res.end('unavailable')});req.pipe(upstream)
})
server.listen(config.port,'127.0.0.1')
process.on('SIGTERM',()=>server.close(()=>process.exit(0)))
