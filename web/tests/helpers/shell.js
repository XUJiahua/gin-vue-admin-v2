import { readFileSync } from 'node:fs'
// The open-page tabs bar is an application option (web/application.json navigation.openPageTabs), off by default.
const application = JSON.parse(readFileSync(new URL('../../application.json', import.meta.url), 'utf8'))
export const openPageTabs = application.navigation?.openPageTabs === true
