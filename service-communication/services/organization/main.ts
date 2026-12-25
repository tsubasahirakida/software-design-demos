// 組織サービス。社員と上長の表を持つ
import { Hono } from 'hono'
import { DatabaseSync } from 'node:sqlite'
import { listen } from '../../platform/serve.js'

const db = new DatabaseSync(':memory:')
db.exec(`
  CREATE TABLE organization_employees (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, supervisor_id TEXT
  );
  INSERT INTO organization_employees VALUES
    ('suzuki', '鈴木', NULL), ('sato', '佐藤', 'suzuki');
`)
const select = db.prepare(
  'SELECT supervisor_id FROM organization_employees WHERE id = ?',
)

// わざと壊すためのスイッチ。POST /_fault で切り替える
const fault = { delayMs: 0, failTimes: 0 }

const app = new Hono()

app.post('/_fault', async (c) => {
  Object.assign(fault, await c.req.json())
  return c.json(fault)
})

app.use('/employees/*', async (c, next) => {
  if (fault.failTimes > 0) {
    fault.failTimes--
    return c.json({ error: '一時的な失敗' }, 503)
  }
  await new Promise((resolve) => setTimeout(resolve, fault.delayMs))
  return next()
})

app.get('/employees/:id/supervisor', (c) => {
  const supervisor = select.get(c.req.param('id'))?.supervisor_id
  return c.json({
    supervisorId: typeof supervisor === 'string' ? supervisor : null,
  })
})

app.get('/employees', (c) => {
  const ids = (c.req.query('ids') ?? '').split(',')
  // 人数分の ? を並べて、1本の SQL でまとめて引く
  const marks = ids.map(() => '?').join(', ')
  const rows = db
    .prepare(
      `SELECT id, name FROM organization_employees WHERE id IN (${marks})`,
    )
    .all(...ids)
  return c.json(
    rows.map((row) => ({ id: String(row.id), name: String(row.name) })),
  )
})

listen(app)
