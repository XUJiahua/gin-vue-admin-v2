export function invalidResponse() { return Object.assign(new Error('invalid business response'), { invalidResponse: true }) }
export function readPage(response, { limit = 20, offset = 0 } = {}) {
  const meta = response?.meta
  if (!Array.isArray(response?.data) || !meta || meta.limit !== limit || meta.offset !== offset || typeof meta.hasMore !== 'boolean' || response.data.length > limit) throw invalidResponse()
  // count is display-only and optional (lists without listquery metadata omit it).
  const counted = meta.count !== undefined || meta.countCapped !== undefined
  if (counted && (!Number.isSafeInteger(meta.count) || meta.count < 0 || typeof meta.countCapped !== 'boolean')) throw invalidResponse()
  return { rows: response.data, hasMore: meta.hasMore, count: counted ? { value: meta.count, capped: meta.countCapped } : null }
}

// Owner display is optional; when present it is exactly { name: string, former: boolean } and
// a former member never carries a name. Anything else is an invalid response.
export function ownerValue(row) {
  if (row?.owner === undefined) return row
  const owner = row.owner
  if (!owner || typeof owner.name !== 'string' || typeof owner.former !== 'boolean' || Object.keys(owner).length !== 2 || (owner.former && owner.name)) throw invalidResponse()
  return row
}

// Presentation guard only; the service independently validates every resource ID.
export const validRecordId = id => typeof id === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id) && id !== '00000000-0000-0000-0000-000000000000'
