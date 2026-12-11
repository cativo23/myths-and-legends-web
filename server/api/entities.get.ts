// Public catalog list. Thin adapter: validation lives in catalogQuery, errors in toUserFacingError.
export default defineEventHandler(async (event) => {
  const raw = getQuery(event)
  // A repeated parameter arrives as an array; take the first value and ignore keys the catalog does not know.
  const first = (key: string) => [raw[key]].flat()[0]
  const toNumber = (value: unknown) => (value === undefined ? undefined : Number(value))
  // The browser sends strings; anything the API does not accept comes back as its own 422.
  const input = {
    q: first('q'),
    entity_type: first('entity_type'),
    category: first('category'),
    sort: first('sort'),
    order: first('order'),
    page: toNumber(first('page')),
    size: toNumber(first('size')),
  } as CatalogQuery

  const normalized = normalizeCatalogQuery(input)
  const result = normalized.ok
    ? await createApiClient({ baseUrl: useRuntimeConfig(event).apiBaseUrl }).listEntities(normalized.query)
    : normalized

  if (result.ok) return result.data

  const error = toUserFacingError(result.failure)
  // A broken or unreachable API is a bad gateway for the browser; client mistakes keep their status.
  const status = result.failure.status
  setResponseStatus(event, status !== undefined && status < 500 ? status : 502)
  return error
})
