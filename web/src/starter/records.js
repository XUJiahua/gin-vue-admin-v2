export function invalidResponse() { return Object.assign(new Error('invalid business response'), { invalidResponse: true }) }
export function readPage(response, { limit = 20, offset = 0 } = {}) {
  const meta = response?.meta
  if (!Array.isArray(response?.data) || !meta || meta.limit !== limit || meta.offset !== offset || typeof meta.hasMore !== 'boolean' || response.data.length > limit) throw invalidResponse()
  return { rows: response.data, hasMore: meta.hasMore }
}

// Presentation guard only; the service independently validates every resource ID.
export const validRecordId = id => typeof id === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id) && id !== '00000000-0000-0000-0000-000000000000'
