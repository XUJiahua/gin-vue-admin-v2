// One bounded request in a child with process-local NODE_EXTRA_CA_CERTS; no host trust changes.
let input='';for await(const chunk of process.stdin){input+=chunk;if(input.length>1024*1024)throw new Error('request too large')}
const request=JSON.parse(input),expectedStatus=request.expectedStatus??200
if(!Number.isInteger(expectedStatus)||expectedStatus<200||expectedStatus>599||Boolean(request.expectEmpty)!==(expectedStatus===204))throw new Error('invalid expected response contract')
const response=await fetch(request.url,{...request.options,redirect:'error',signal:AbortSignal.timeout(5000)})
if(response.status!==expectedStatus)throw new Error('unexpected HTTP status: '+response.status)
const chunks=[];let size=0;if(response.body)for await(const chunk of response.body){size+=chunk.length;if(size>2*1024*1024)throw new Error('response too large');chunks.push(chunk)}
// Only explicitly declared bodyless writes accept 204. Fetch exposes a null
// body for 204, so reject framing that declares content as well as actual bytes.
if(request.expectEmpty&&(size!==0||response.headers.has('transfer-encoding')||Number(response.headers.get('content-length')||0)!==0))throw new Error('expected empty HTTP response')
console.log(JSON.stringify({status:response.status,body:request.expectEmpty?null:JSON.parse(Buffer.concat(chunks).toString())}))
