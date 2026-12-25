import { spec } from './spec.js'
import { after, afterCsvChanged, before } from './subjects.js'

spec('before', before)
spec('after', after)
spec('after（CSV を変えたあと）', afterCsvChanged)
