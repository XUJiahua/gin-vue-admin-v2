export function invalidResponse() { return Object.assign(new Error('invalid business response'), { invalidResponse: true }) }
export function readPage(response, { limit = 20, offset = 0 } = {}) {
  const meta = response?.meta
  if (!Array.isArray(response?.data) || !meta || meta.limit !== limit || meta.offset !== offset || typeof meta.hasMore !== 'boolean' || response.data.length > limit) throw invalidResponse()
  return { rows: response.data, hasMore: meta.hasMore }
}
