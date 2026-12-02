import express, { type Request, type Response } from 'express'

export interface DemoTask {
  id: string
  title: string
  completed: boolean
  priority: 'low' | 'normal' | 'high'
  createdAt: string
}

const initialTasks: DemoTask[] = [
  { id: 'tsk_01', title: 'Map the onboarding journey', completed: false, priority: 'high', createdAt: '2026-12-01T09:30:00.000Z' },
  { id: 'tsk_02', title: 'Review API response patterns', completed: true, priority: 'normal', createdAt: '2026-12-01T08:15:00.000Z' },
  { id: 'tsk_03', title: 'Prepare launch checklist', completed: false, priority: 'low', createdAt: '2026-11-30T14:20:00.000Z' },
]

export function createDemoApi() {
  const app = express()
  app.use(express.json({ limit: '32kb' }))
  let tasks = structuredClone(initialTasks)
  let sequence = 4

  app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'Apiary Demo API' }))
  app.all('/api/demo/tasks', (req: Request, res: Response) => {
    if (req.method === 'GET') return res.json({ data: tasks, count: tasks.length })
    if (req.method === 'POST') {
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : ''
      if (!title || title.length > 120) return res.status(400).json({ error: 'title must be 1–120 characters' })
      const priority = ['low', 'normal', 'high'].includes(req.body?.priority) ? req.body.priority : 'normal'
      const task: DemoTask = { id: `tsk_${String(sequence++).padStart(2, '0')}`, title, completed: Boolean(req.body?.completed), priority, createdAt: new Date().toISOString() }
      tasks = [task, ...tasks]
      return res.status(201).json({ data: task })
    }
    return res.status(405).json({ error: 'Method not allowed for the collection route' })
  })
  app.all('/api/demo/tasks/:id', (req: Request, res: Response) => {
    const index = tasks.findIndex((task) => task.id === req.params.id)
    if (index < 0) return res.status(404).json({ error: 'Task not found', id: req.params.id })
    if (req.method === 'GET') return res.json({ data: tasks[index] })
    if (req.method === 'DELETE') {
      const [deleted] = tasks.splice(index, 1)
      return res.json({ data: deleted, deleted: true })
    }
    if (req.method === 'PUT' || req.method === 'PATCH') {
      const current = tasks[index]
      const title = req.body?.title === undefined ? current.title : String(req.body.title).trim()
      if (!title || title.length > 120) return res.status(400).json({ error: 'title must be 1–120 characters' })
      const next: DemoTask = {
        ...current,
        ...(req.method === 'PUT' ? { completed: false, priority: 'normal' as const } : {}),
        title,
        ...(req.body?.completed === undefined ? {} : { completed: Boolean(req.body.completed) }),
        ...(req.body?.priority && ['low', 'normal', 'high'].includes(req.body.priority) ? { priority: req.body.priority } : {}),
      }
      tasks[index] = next
      return res.json({ data: next })
    }
    return res.status(405).json({ error: 'Method not allowed for a task route' })
  })
  app.all('/api/demo/profile', (req: Request, res: Response) => {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
    if (req.get('authorization') !== 'Bearer demo-token') return res.status(401).json({ error: 'Authentication required', hint: 'Use the local demo token: demo-token' })
    return res.json({ data: { id: 'usr_demo', name: 'Taylor Morgan', role: 'workspace-admin', plan: 'Developer' } })
  })
  app.all('/api/demo/echo', (req: Request, res: Response) => {
    if (!['POST', 'PUT', 'PATCH'].includes(req.method)) return res.status(405).json({ error: 'Use POST, PUT or PATCH' })
    return res.json({ method: req.method, headers: { 'content-type': req.get('content-type') ?? null, 'x-workspace': req.get('x-workspace') ?? null }, received: req.body ?? null, timestamp: new Date().toISOString() })
  })
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Unknown local demo endpoint' }))
  return { app, reset: () => { tasks = structuredClone(initialTasks); sequence = 4 } }
}

