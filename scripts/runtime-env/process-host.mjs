// Stable process identity across Go/Corepack/shell exec transitions. Children inherit this owned group.
import {spawn} from 'node:child_process'
const input=process.argv.slice(2)
if(input[0]==='--private-files'){process.umask(0o077);input.shift()}
const [command,...args]=input
if(!command)process.exit(2)
const child=spawn(command,args,{stdio:'inherit'})
// stopProcess signals the complete recorded group. Wait for the command to finish before retiring the host.
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>{})
child.once('error',error=>{process.stderr.write('owned command launch failed: '+error.code+'\n');process.exitCode=1})
child.once('close',(code,signal)=>{process.exitCode=code??(signal?1:0)})
