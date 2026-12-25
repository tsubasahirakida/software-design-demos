// 組織サービス。社員と上長の表を持ち、変わったら出来事を出す
import { Hono } from 'hono'
import { openDatabase } from '../../platform/database.js'
import { createOutbox } from '../../platform/outbox.js'
import { createSender } from '../../platform/sender.js'
import { listen } from '../../platform/serve.js'
import { toEmployeeChanged, type Employee } from './published.js'

const db = openDatabase('organization')
db.exec(`
  CREATE TABLE IF NOT EXISTS organization_employees (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, supervisor_id TEXT,
    revision INTEGER NOT NULL
  );
  INSERT OR IGNORE INTO organization_employees VALUES
    ('suzuki', '鈴木', NULL, 1), ('sato', '佐藤', 'suzuki', 1),
    ('tanaka', '田中', 'suzuki', 1);
`)
const outbox = createOutbox(db, 'organization_outbox')
outbox.startRelay(createSender('organization'))
const selectAll = db.prepare('SELECT * FROM organization_employees')

function employees(): Employee[] {
  return selectAll.all().map((row) => ({
    id: String(row.id),
    name: String(row.name),
    supervisorId:
      typeof row.supervisor_id === 'string' ? row.supervisor_id : null,
    revision: Number(row.revision),
  }))
}

const update = db.prepare(
  `UPDATE organization_employees
   SET name = ?, supervisor_id = ?, revision = revision + 1 WHERE id = ?`,
)
const find = (id: string) => employees().find((e) => e.id === id)

const publish = (employee: Employee) =>
  outbox.add({
    topic: 'organization.employee_changed',
    body: toEmployeeChanged(employee),
  })

// 社員の更新と、知らせの記録を、1つのトランザクションで確定する
function change(current: Employee, changes: Partial<Employee>) {
  db.exec('BEGIN IMMEDIATE')
  try {
    update.run(
      changes.name ?? current.name,
      changes.supervisorId ?? current.supervisorId,
      current.id,
    )
    publish(find(current.id)!)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

const app = new Hono()

// 改名や異動。デモ用なので、認証は省く
app.post('/employees/:id', async (c) => {
  const current = find(c.req.param('id'))
  if (!current) return c.json({ error: '社員がいません' }, 404)
  change(current, await c.req.json<Partial<Employee>>())
  return c.json(find(current.id))
})

// 写しを持つ側が、最初の取り込みや入れ直しに使う
app.post('/resync', (c) => {
  const all = employees()
  for (const employee of all) publish(employee)
  return c.json({ published: all.length })
})

listen(app)
