// 組織サービス。社員と上長の表を持ち、変わったら出来事を出す
import { Hono } from 'hono'
import { createCaller } from '../../platform/call.js'
import { openDatabase } from '../../platform/database.js'
import { listen } from '../../platform/serve.js'
import { toEmployeeChanged, type Employee } from './published.js'

const db = openDatabase('organization')
db.exec(`
  CREATE TABLE IF NOT EXISTS organization_employees (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, supervisor_id TEXT,
    revision INTEGER NOT NULL
  );
  INSERT OR IGNORE INTO organization_employees VALUES
    ('suzuki', '鈴木', NULL, 1), ('yamada', '山田', NULL, 1),
    ('sato', '佐藤', 'suzuki', 1), ('tanaka', '田中', 'suzuki', 1),
    ('ito', '伊藤', 'suzuki', 1), ('kato', '加藤', 'suzuki', 1),
    ('sasaki', '佐々木', 'suzuki', 1);
`)
const select = db.prepare('SELECT * FROM organization_employees WHERE id = ?')
const selectAll = db.prepare('SELECT * FROM organization_employees')
const update = db.prepare(`
  UPDATE organization_employees
  SET name = ?, supervisor_id = ?, revision = revision + 1 WHERE id = ?
`)

function find(id: string): Employee | undefined {
  const row = select.get(id)
  if (!row) return undefined
  return {
    id,
    name: String(row.name),
    supervisorId:
      typeof row.supervisor_id === 'string' ? row.supervisor_id : null,
    revision: Number(row.revision),
  }
}

const broker = createCaller('organization', 1000)
const publish = (employee: Employee) =>
  broker(
    'broker',
    'POST',
    '/topics/organization.employee_changed/messages',
    toEmployeeChanged(employee),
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

const selectSupervisor = db.prepare(
  'SELECT supervisor_id FROM organization_employees WHERE id = ?',
)

app.get('/employees/:id/supervisor', (c) => {
  const supervisor = selectSupervisor.get(c.req.param('id'))?.supervisor_id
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

// 改名や異動。デモ用なので、認証は省く
app.post('/employees/:id', async (c) => {
  const id = c.req.param('id')
  const current = find(id)
  if (!current) return c.json({ error: '社員がいません' }, 404)
  const changes = await c.req.json<Partial<Employee>>()
  update.run(
    changes.name ?? current.name,
    changes.supervisorId ?? current.supervisorId,
    id,
  )
  // 保存と送信は別の操作。ここにも二重書き込みがある
  await publish(find(id)!)
  return c.json(find(id))
})

// 写しを持つ側が、最初の取り込みや入れ直しに使う
app.post('/resync', async (c) => {
  const ids = selectAll.all().map((row) => String(row.id))
  for (const id of ids) await publish(find(id)!)
  return c.json({ published: ids.length })
})

listen(app)
