import {join} from 'node:path'
import {privateRoot,fail} from './core.mjs'
// Native Playwright only. Backend/Vite and embedded/CDP retain their own env.
// Chromium's singleton socket needs space beyond this root. No global fallback.
export async function nativeBrowserTemp(root){
 await privateRoot(root)
 const directory=join(root,'tmp')
 if(Buffer.byteLength(directory)>60)fail('owned native browser temp root exceeds verified socket path budget')
 await privateRoot(directory)
 return directory
}
