import {test} from 'node:test'
import assert from 'node:assert/strict'
import {overlaps,routeSubnets,selectSubnet} from './runtime-env/tunnel-subnets.mjs'
const allocation='11111111-1111-4111-8111-111111111111'
test('finite tunnel subnets exclude Docker and routed networks without treating default as all IPv4',()=>{
 const raw='Iface Destination Gateway Flags RefCnt Use Metric Mask MTU Window IRTT\neth0 00000000 0100000A 0003 0 0 0 00000000 0 0 0\neth0 0000CB0A 00000000 0001 0 0 0 0000FFFF 0 0 0\n'
 assert.deepEqual(routeSubnets(raw),['10.203.0.0/16'])
 assert.deepEqual(routeSubnets(raw.replaceAll('eth0','br-0123abcd')),['10.203.0.0/16'])
 assert.throws(()=>selectSubnet(allocation,routeSubnets(raw)),/exhausted/)
 const first=selectSubnet(allocation,['172.16.0.0/12']),second=selectSubnet(allocation,['172.16.0.0/12',first])
 assert.match(first,/^10\.203\.\d+\.0\/24$/);assert.equal(overlaps(first,second),false)
 assert.equal(overlaps('10.203.7.0/24','10.203.7.128/25'),true)
 assert.equal(overlaps('10.203.7.0/24','10.204.7.0/24'),false)
})
test('invalid inventory and arbitrary allocation hints reject',()=>{
 for(const cidr of ['999.0.0.0/8','10.0.0.0/33','10.0.0.0','::/0'])assert.throws(()=>selectSubnet(allocation,[cidr]))
 assert.throws(()=>selectSubnet('user-cidr',[]))
 assert.throws(()=>routeSubnets('header\neth0 invalid 0 0 0 0 0 0000FFFF 0'))
})
