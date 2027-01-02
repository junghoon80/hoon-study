import {audit} from './gate.mjs'
import {input} from './extensions.mjs'
import {writeFileSync} from 'node:fs'
const items=audit.filter(r=>r.fix).map(({t,fix})=>input({...t,a:fix.value}))
writeFileSync(new URL('../../dual/recheck.json',import.meta.url),JSON.stringify(items,null,1))
