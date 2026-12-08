import {privateRoot} from './core.mjs'
// Native Playwright only. Backend/Vite and embedded/CDP retain their own env.
export async function nativeBrowserTemp(root,datasetDirectory){
 await privateRoot(datasetDirectory)
 return datasetDirectory
}
