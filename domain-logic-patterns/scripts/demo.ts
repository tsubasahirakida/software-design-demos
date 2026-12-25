import { buildApp as scripts } from '../transaction-script/main.js'
import { buildApp as anemic } from '../anemic/main.js'
import { buildApp as model } from '../domain-model/main.js'
import { buildApp as changedScripts } from '../transaction-script-with-change/main.js'
import { buildApp as changedAnemic } from '../anemic-with-change/main.js'
import { buildApp as changedModel } from '../domain-model-with-change/main.js'
import { buildApp as forgotScripts } from '../transaction-script-forgot-reject/main.js'
import { buildApp as forgotAnemic } from '../anemic-forgot-reject/main.js'
import { buildApp as forgotModel } from '../domain-model-forgot-reject/main.js'
import {
  baseline,
  changed,
  rejectAtAccounting,
  withServer,
} from './http-scenarios.js'

for (const [name, before, after, forgot] of [
  ['transaction-script', scripts, changedScripts, forgotScripts],
  ['anemic', anemic, changedAnemic, forgotAnemic],
  ['domain-model', model, changedModel, forgotModel],
] as const) {
  console.log(`\n== ${name} ==`)
  await withServer(before(), baseline)
  console.log(`\n== ${name}-with-change ==`)
  await withServer(after(), changed)
  console.log(`\n== ${name}-with-change の差し戻し ==`)
  await withServer(after(), rejectAtAccounting)
  console.log(`\n== ${name}-forgot-reject の差し戻し ==`)
  await withServer(forgot(), rejectAtAccounting)
}
