export const suites = Object.freeze({
 app:{file:'starter',layer:'live-e2e',kind:'dev-fixture'},
 'frontend-integration':{file:'application',layer:'frontend-integration',kind:'dev-fixture'},
 roles:{file:'roles',layer:'live-e2e',kind:'dev-fixture'},
 members:{file:'members',layer:'live-e2e',kind:'dev-fixture'},
 attachments:{file:'attachments',layer:'live-e2e',kind:'dev-fixture'},
 customers:{file:'customers',layer:'live-e2e',kind:'dev-fixture'},
 provisioning:{file:'provisioning',layer:'live-e2e',kind:'dev-fixture'},
 workorders:{file:'generated',layer:'live-e2e',kind:'dev-fixture'},
 'admin-boundary':{file:'admin-boundary',layer:'live-e2e',kind:'dev-fixture'},
 oidc:{file:'oidc',layer:'oidc-e2e',kind:'dev-fixture'},
 embedded:{file:'delivery',layer:'embedded-e2e',kind:'artifact'},
 downstream:{file:'fresh-application',layer:'downstream-e2e',kind:'artifact'},
 smoke:{file:null,layer:'probe',kind:'artifact'}
})
export function selectSuites(raw) {
 if(typeof raw!=='string'||!raw.length)throw new Error('explicit nonempty --suite required')
 const result=raw.split(',')
 if(new Set(result).size!==result.length||result.some(s=>!Object.hasOwn(suites,s)))throw new Error('unknown, empty or duplicate suite')
 return result
}
