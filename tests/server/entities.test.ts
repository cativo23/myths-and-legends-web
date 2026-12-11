import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { fetch, setup } from '@nuxt/test-utils/e2e'

// A fake API: records every request it receives and answers with whatever the test queued.
const received: string[] = []
let reply = { status: 200, body: {} as unknown }

const fakeApi = createServer((request, response) => {
  received.push(request.url ?? '')
  response.writeHead(reply.status, { 'content-type': 'application/json' })
  response.end(JSON.stringify(reply.body))
})
await new Promise<void>(resolve => fakeApi.listen(0, '127.0.0.1', resolve))
const apiBaseUrl = `http://127.0.0.1:${(fakeApi.address() as AddressInfo).port}`

describe('GET /api/entities', async () => {
  await setup({
    rootDir: fileURLToPath(new URL('../..', import.meta.url)),
    nuxtConfig: { runtimeConfig: { apiBaseUrl } },
  })

  beforeEach(() => {
    received.length = 0
    reply = { status: 200, body: { items: [], total: 0, page: 1, size: 50, pages: 0 } }
  })
  afterAll(() => new Promise(resolve => fakeApi.close(resolve)))

  it('should_return_the_paginated_list_and_forward_q_and_the_filters', async () => {
    const response = await fetch('/api/entities?q=%20Ciguanaba%20&entity_type=CHARACTER&page=2&size=500')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(reply.body)
    const forwarded = new URL(received[0]!, apiBaseUrl)
    expect(forwarded.pathname).toBe('/api/v1/entities/')
    expect(Object.fromEntries(forwarded.searchParams)).toEqual({ q: 'Ciguanaba', entity_type: 'CHARACTER', page: '2', size: '100' })
  })

  it('should_explain_a_q_over_200_characters_without_calling_the_api', async () => {
    const response = await fetch(`/api/entities?q=${'a'.repeat(201)}`)

    expect(response.status).toBe(422)
    expect(await response.json()).toMatchObject({ category: 'validation', fieldErrors: { q: expect.any(String) } })
    expect(received).toEqual([])
  })

  it('should_use_the_first_value_when_a_parameter_is_repeated_and_ignore_unknown_ones', async () => {
    const response = await fetch('/api/entities?q=Cadejo&q=Llorona&is_active=false&unknown=1')

    expect(response.status).toBe(200)
    const forwarded = new URL(received[0]!, apiBaseUrl)
    expect(Object.fromEntries(forwarded.searchParams)).toEqual({ q: 'Cadejo' })
  })

  it('should_map_an_api_failure_without_leaking_its_payload', async () => {
    reply = { status: 500, body: { detail: 'Traceback: secret internals' } }

    const response = await fetch('/api/entities')
    const text = await response.text()

    expect(response.status).toBe(502)
    expect(JSON.parse(text)).toMatchObject({ category: 'server' })
    expect(text).not.toContain('secret internals')
  })
})
