import {compile} from '@vue/compiler-dom'
import {readFile, writeFile} from 'node:fs/promises'
const template = await readFile('dev/App.html', 'utf8')
const {code} = compile(template, {mode: 'function', prefixIdentifiers: true})
const app = await readFile('dev/app.js', 'utf8')
await writeFile(
  'static/app.js',
  `// Generated from dev/App.html and dev/app.js
const render = (() => {
${code}
})()
${app}`
)
