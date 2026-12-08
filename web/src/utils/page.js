import { fmtTitle } from '@/utils/fmtRouterTitle'
import { applicationTitle } from '@/starter/branding'
export default function getPageTitle(pageTitle, route) {
  if (pageTitle) {
    const title = fmtTitle(pageTitle, route)
    return applicationTitle(title)
  }
  return applicationTitle('')
}
