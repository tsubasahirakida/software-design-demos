import { DatabaseSync } from 'node:sqlite'
import { compose } from './compose.js'

export const buildApp = (db = new DatabaseSync(':memory:')) => compose(db).app
