import { performance } from 'node:perf_hooks'

// Labels are fixed by callers: never include argv, environment, errors or credentials.
// stderr preserves machine-readable command stdout and existing evidence formats.
export async function timed(stage, category, fn, emit = row => process.stderr.write(JSON.stringify(row)+'\n')) {
 const start=performance.now(),startedAt=new Date().toISOString()
 const base={format:'starter-stage/v1',pid:process.pid,stage,category,startedAt}
 emit({...base,event:'start'})
 let status='failed',exitCode=1
 try {const value=await fn();status='passed';exitCode=0;return value}
 catch(error){exitCode=error.exitCode??1;throw error}
 finally {emit({...base,event:'end',endedAt:new Date().toISOString(),durationMs:Math.round((performance.now()-start)*1000)/1000,status,exitCode})}
}
