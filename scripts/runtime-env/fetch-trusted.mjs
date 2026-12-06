// One bounded request in a child with process-local NODE_EXTRA_CA_CERTS; no host trust changes.
let input='';for await(const chunk of process.stdin){input+=chunk;if(input.length>1024*1024)throw new Error('request too large')}
const request=JSON.parse(input),response=await fetch(request.url,{...request.options,redirect:'error',signal:AbortSignal.timeout(5000)})
const chunks=[];let size=0;for await(const chunk of response.body){size+=chunk.length;if(size>2*1024*1024)throw new Error('response too large');chunks.push(chunk)}
console.log(JSON.stringify({status:response.status,body:JSON.parse(Buffer.concat(chunks).toString())}))
