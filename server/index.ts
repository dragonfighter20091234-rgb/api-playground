import { createDemoApi } from './demo-api.ts'

const port = Number(process.env.PORT ?? 3003)
const { app } = createDemoApi()
app.listen(port, '127.0.0.1', () => console.log(`Apiary Demo API listening on http://127.0.0.1:${port}`))

