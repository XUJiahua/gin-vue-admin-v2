import request from '@/api/starter/client'
const path = (tenant, id) => `/starter/tenants/${encodeURIComponent(tenant)}/attachments${id ? '/' + encodeURIComponent(id) : ''}`
export const listAttachments = (tenant, offset = 0, query = {}) => request({ url: path(tenant), method: 'get', params: { limit: 20, offset, ...query } })
export const uploadAttachment = (tenant, file, onProgress) => {
  const data = new FormData()
  data.append('file', file)
  return request({ url: path(tenant), method: 'post', data, headers: { 'Content-Type': undefined }, onUploadProgress: onProgress && ((event) => event.total && onProgress(event.loaded / event.total)) })
}
// Preview bytes are returned only for server-detected images and PDF; the token stays in a header.
export const previewAttachment = (tenant, row) => request({ url: path(tenant, row.id) + '/preview', method: 'get', responseType: 'blob' })
export const downloadAttachment = (tenant, row) => request({ url: path(tenant, row.id) + '/content', method: 'get', responseType: 'blob' })
export const renameAttachment = (tenant, row, name) => request({ url: path(tenant, row.id), method: 'patch', data: { name, version: row.version } })
export const deleteAttachment = (tenant, row) => request({ url: path(tenant, row.id), method: 'delete', data: { version: row.version } })

export const get = (tenant, id) => request({ url: path(tenant, id), method: 'get' })
export const list = listAttachments
export const update = (tenant, row, values) => renameAttachment(tenant, row, values.name)
export const remove = deleteAttachment
