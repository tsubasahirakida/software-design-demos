// CSV を変えた before 版。失敗することを demo で見せるので、npm test には含めない
import { spec } from '../spec.js'
import { beforeCsvChanged } from '../subjects.js'

spec('before（CSV を変えたあと）', beforeCsvChanged)
