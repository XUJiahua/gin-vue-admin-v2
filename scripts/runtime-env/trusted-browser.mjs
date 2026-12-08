// Dedicated test browser: normal CA/NSS trust only inside this owned container.
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {createServer} from 'node:net'
import {startOwned,inspectOwned} from './containers.mjs'
import {write,run,fail,uuid} from './core.mjs'
export async function startTrustedBrowser(manager,d,evidence){
 if(d.mode!=='test'||d.tls?.state!=='prepared')fail('owned TLS test Environment required')
 const port=d.tls.cdpPort
 await new Promise((yes,no)=>{const server=createServer();server.once('error',()=>no(new Error('owned browser CDP port occupied')));server.listen(port,'127.0.0.1',()=>server.close(yes))})
 const artifacts=join(evidence,'cdp-artifacts');await fs.mkdir(artifacts,{mode:0o700})
 const uid=process.getuid(),gid=process.getgid()
 const script=`set -eu
cp /tls/ca.crt /usr/local/share/ca-certificates/starter-private.crt
update-ca-certificates >/dev/null
apt-get -o Acquire::http::Proxy=false -o Acquire::https::Proxy=false update -qq >/dev/null
apt-get -o Acquire::http::Proxy=false -o Acquire::https::Proxy=false install -y -qq libnss3-tools util-linux >/dev/null
unset HTTP_PROXY HTTPS_PROXY ALL_PROXY http_proxy https_proxy all_proxy
export HOME=/tmp/starter-browser-home
mkdir -p "$HOME/.pki/nssdb"
certutil -N -d "sql:$HOME/.pki/nssdb" --empty-password
certutil -A -d "sql:$HOME/.pki/nssdb" -n starter-private -t 'C,,' -i /tls/ca.crt
chown -R ${uid}:${gid} "$HOME"
if command -v google-chrome >/dev/null; then chrome=$(command -v google-chrome); else chrome=$(find /ms-playwright -maxdepth 4 -name chrome -type f -print -quit); fi
test -n "$chrome"
exec setpriv --reuid=${uid} --regid=${gid} --clear-groups "$chrome" --headless --enable-automation --no-proxy-server --no-sandbox --disable-dev-shm-usage --remote-debugging-port=${port} --remote-debugging-address=127.0.0.1 --host-resolver-rules='MAP unlisted.preview.invalid 127.0.0.1, EXCLUDE localhost' --user-data-dir="$HOME/profile" about:blank`
 const image=process.env.STARTER_PREVIEW_BROWSER_IMAGE||'mcr.microsoft.com/playwright@sha256:cf0daee9b994042e011bc29f20cdff1a9f682a039b43fcd738f7d8a9d3bcd9d6'
 if(!/^[a-z0-9][a-z0-9._:/-]*(?:@sha256:[a-f0-9]{64})?$/.test(image)||image.length>256)fail('explicit credential-free browser image reference required')
 const ref=await startOwned({name:'starter-browser-'+d.instanceId+'-'+uuid(),allocationId:d.allocationId,managerId:d.managerId,task:d.task,args:['--network','host','--memory=1g','--cpus=1','--pids-limit=512','--shm-size=256m','-v',join(d.tls.directory,'ca.crt')+':/tls/ca.crt:ro','-v',artifacts+':'+artifacts,'--entrypoint','sh',image,'-c',script],env:process.env,record:async resource=>{d.testResources||=[];const existing=d.testResources.findIndex(r=>r.resource.name===resource.name);const value={kind:'trusted-browser',resource};if(existing<0)d.testResources.push(value);else d.testResources[existing]=value;await manager.save(d)}})
 for(let n=0;n<240;n++){
  const c=await inspectOwned(ref);if(!c.State.Running)fail('owned browser setup exited; raw logs retained by Environment cleanup')
  try{const response=await fetch(`http://127.0.0.1:${port}/json/version`,{signal:AbortSignal.timeout(1000)});if(response.status===200){
   const version=await response.json(),imageInfo=JSON.parse(await run('docker',['image','inspect','--format','{{json .RepoDigests}}',c.Image]))
   const provenance={reference:image,imageId:c.Image,repositoryDigests:(imageInfo||[]).filter(value=>value.startsWith('mcr.microsoft.com/playwright@sha256:')),browserVersion:version.Browser,protocolVersion:version['Protocol-Version'],source:process.env.STARTER_PREVIEW_BROWSER_IMAGE?'explicit pre-existing local image; build recipe not provided':'official MCR Playwright image reference'}
   if(typeof provenance.browserVersion!=='string'||!/^HeadlessChrome\/|^Chrome\//.test(provenance.browserVersion))fail('actual Chrome version unavailable')
   Object.assign(ref,{imageId:c.Image,provenance});await manager.save(d)
   return {endpoint:`http://127.0.0.1:${port}`,artifacts,provenance}
  }}catch{}
  await new Promise(r=>setTimeout(r,500))
 }
 fail('owned browser readiness timeout')
}
