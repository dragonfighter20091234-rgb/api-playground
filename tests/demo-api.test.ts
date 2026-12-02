import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createServer, type Server } from 'node:http'
import { createDemoApi } from '../server/demo-api.ts'

const json = async <T,>(response: Response) => await response.json() as T

describe('local demo API', () => {
  const demo = createDemoApi()
  let server: Server
  let baseUrl: string
  beforeAll(async () => {
    server = createServer(demo.app)
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Could not bind test API')
    baseUrl = `http://127.0.0.1:${address.port}`
  })
  beforeEach(() => demo.reset())
  afterAll(async () => new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())))

  it('lists seeded tasks and creates a new task', async () => {
    const list = await fetch(`${baseUrl}/api/demo/tasks`)
    expect(list.status).toBe(200)
    expect((await json<{count: number}>(list)).count).toBe(3)
    const created = await fetch(`${baseUrl}/api/demo/tasks`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Test a route', priority: 'high' }) })
    expect(created.status).toBe(201)
    expect((await json<{data: {title: string}}>(created)).data.title).toBe('Test a route')
  })
  it('updates tasks with PUT and PATCH, then deletes them', async () => {
    const put = await fetch(`${baseUrl}/api/demo/tasks/tsk_01`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Replace task', completed: true }) })
    expect((await json<{data: {title: string; completed: boolean}}>(put)).data).toMatchObject({ title: 'Replace task', completed: true })
    const patch = await fetch(`${baseUrl}/api/demo/tasks/tsk_01`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ completed: false }) })
    expect((await json<{data: {completed: boolean}}>(patch)).data.completed).toBe(false)
    const deleted = await fetch(`${baseUrl}/api/demo/tasks/tsk_01`, { method: 'DELETE' })
    expect((await json<{deleted: boolean}>(deleted)).deleted).toBe(true)
    expect((await fetch(`${baseUrl}/api/demo/tasks/tsk_01`)).status).toBe(404)
  })
  it('validates payloads and protects the local profile route', async () => {
    const invalid = await fetch(`${baseUrl}/api/demo/tasks`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: '' }) })
    expect(invalid.status).toBe(400)
    expect((await fetch(`${baseUrl}/api/demo/profile`)).status).toBe(401)
    const authorized = await fetch(`${baseUrl}/api/demo/profile`, { headers: { authorization: 'Bearer demo-token' } })
    expect((await json<{data: {role: string}}>(authorized)).data.role).toBe('workspace-admin')
  })
  it('echoes request bodies and rejects unknown routes', async () => {
    const echo = await fetch(`${baseUrl}/api/demo/echo`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-workspace': 'test' }, body: JSON.stringify({ hello: 'world' }) })
    expect((await json<{received: {hello: string}; headers: {'x-workspace': string}}>(echo))).toMatchObject({ received: { hello: 'world' }, headers: { 'x-workspace': 'test' } })
    expect((await fetch(`${baseUrl}/api/anything`)).status).toBe(404)
  })
})

