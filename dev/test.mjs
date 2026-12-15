import {strict as assert} from 'node:assert'
import {createCipheriv, createHash, createHmac, randomBytes} from 'node:crypto'
import {createRequire} from 'node:module'
import {mkdir} from 'node:fs/promises'
import {setTimeout as delay} from 'node:timers/promises'

const {BASE_URL: base, ADMIN_TOKEN: admin, LNBITS_CORE_PATH: core} = process.env
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(base))
const {chromium} = createRequire(core + '/package.json')('playwright')
const api = '/api/v1/ext/offlinepos'
const devices = api + '/devices'
async function call(path, token, method = 'GET', body, expected = 200, apiKey) {
  const url = new URL(path, base)
  assert.equal(url.origin, base)
  const headers = {'content-type': 'application/json'}
  if (token) headers.authorization = 'Bearer ' + token
  if (apiKey) headers['X-Api-Key'] = apiKey
  const r = await fetch(url, {headers, method, body: JSON.stringify(body)})
  assert.ok(
    [expected].flat().includes(r.status),
    method + ' ' + url.pathname + ' returned ' + r.status
  )
  return r.json()
}

// Encode test messages independently from the Rust decoder.
function encrypt(key) {
  const salt = randomBytes(8)
  const chunks = []
  for (let i = 0; i < 3; i++) {
    chunks.push(
      createHash('md5')
        .update(chunks.at(-1) || '')
        .update(key)
        .update(salt)
        .digest()
    )
  }
  const cipher = createCipheriv(
    'aes-256-cbc',
    Buffer.concat(chunks.slice(0, 2)),
    chunks[2]
  )
  return Buffer.concat([
    Buffer.from('Salted__'),
    salt,
    cipher.update('1234:500'),
    cipher.final()
  ]).toString('base64url')
}
function legacy(key) {
  const nonce = randomBytes(8)
  const hmac = (text, buf) =>
    createHmac('sha256', key).update(text).update(buf).digest()
  const mask = hmac('Round secret:', nonce)
  const data = Buffer.from([253, 210, 4, 253, 244, 1]).map(
    (b, i) => b ^ mask[i]
  )
  const payload = Buffer.concat([
    Buffer.from([1, 8]),
    nonce,
    Buffer.from([data.length]),
    data
  ])
  return Buffer.concat([
    payload,
    hmac('Data:', payload).subarray(0, 8)
  ]).toString('base64url')
}

const password = randomBytes(20).toString('hex')
await call('/users/api/v1/user', admin, 'POST', {
  username: 'offline_buyer',
  password,
  password_repeat: password
})
const {access_token: customer} = await call('/api/v1/auth', null, 'POST', {
  username: 'offline_buyer',
  password
})
await call('/api/v1/extension/offlinepos/enable', customer, 'PUT')
const receiver = await call(
  '/api/v1/wallet',
  admin,
  'POST',
  {name: 'Counter'},
  [200, 201]
)
const payer = await call(
  '/api/v1/wallet',
  customer,
  'POST',
  {name: 'Buyer'},
  [200, 201]
)
await call('/users/api/v1/balance', admin, 'PUT', {id: payer.id, amount: 5000})
const empty = await call(
  '/api/v1/wallet',
  customer,
  'POST',
  {name: 'Empty'},
  [200, 201]
)
const settings = {
  title: 'Coffee',
  wallet: receiver.id,
  origin: base,
  currency: 'sat',
  profit: 10
}
await call(devices, null, 'GET', undefined, [401, 403])
await call(devices, customer, 'POST', settings, 400)
const d = await call(devices, admin, 'POST', settings)
assert.equal(d.key.length, 16)
assert.equal((await call(devices, customer)).total, 0)
const path = devices + '/' + d.id
for (const method of ['GET', 'PUT', 'DELETE'])
  await call(
    path,
    customer,
    method,
    method === 'PUT' ? {...settings, wallet: payer.id} : undefined,
    400
  )
assert.equal((await call(path, admin)).wallet, receiver.id)
assert.equal(
  (await call(path, admin, 'PUT', {...settings, title: 'Espresso'})).key,
  d.key
)

// The test server aborts the first invoice binding transaction after
// the wallet call. Retrying this exact challenge must not issue another.
const interrupted = await call(api + '/v2/lnurl/' + d.id + '?p=' + encrypt(d.key))
const retry = interrupted.callback + '?amount=' + interrupted.minSendable
assert.equal(new URL(retry).origin, base)
const failedBinding = await fetch(retry)
assert.ok(!failedBinding.ok)
const refused = await call(retry)
assert.equal(refused.status, 'ERROR')
assert.match(refused.reason, /outcome unknown/i)
assert.equal(refused.pr, undefined)

let publicPin
for (const [version, encode] of [
  ['v2', encrypt],
  ['v1', legacy]
]) {
  const endpoint = api + '/' + version + '/lnurl/' + d.id + '?p='
  assert.equal((await call(endpoint + 'broken')).status, 'ERROR')
  const url = endpoint + encode(d.key)
  const [a, b] = await Promise.all([call(url), call(url)])
  assert.deepEqual(a, b)
  assert.equal(a.tag, 'payRequest')
  assert.equal(a.minSendable, 550000)
  assert.equal(a.maxSendable, a.minSendable)
  assert.equal(JSON.parse(a.metadata)[0][1], 'Espresso')
  assert.ok(!JSON.stringify(a).includes(d.key))
  assert.equal((await call(a.callback + '?amount=549999')).status, 'ERROR')
  const cb = a.callback + '?amount=' + a.minSendable
  const [first, second] = await Promise.all([call(cb), call(cb)])
  assert.ok(first.pr?.startsWith('ln'))
  assert.ok(second.pr === first.pr)
  publicPin = new URL(first.successAction.url)
  assert.equal(publicPin.origin, base)
  const pinApi = api + '/pin/' + publicPin.pathname.split('/').pop()
  assert.equal((await call(pinApi)).pin, null)
  const failed = await call(
    '/api/v1/payments',
    null,
    'POST',
    {out: true, bolt11: first.pr},
    520,
    empty.adminkey
  )
  assert.equal(failed.status, 'failed')
  assert.equal((await call(pinApi)).pin, null)
  await call(
    '/api/v1/payments',
    null,
    'POST',
    {out: true, bolt11: first.pr},
    [200, 201],
    payer.adminkey
  )
  for (let i = 0; i < 40 && !(await call(pinApi)).pin; i++) await delay(100)
  assert.equal((await call(pinApi)).pin, 1234)
  assert.equal((await call(cb)).status, 'ERROR')
}
assert.equal(
  (await call('/api/v1/wallet', null, 'GET', undefined, 200, receiver.adminkey))
    .balance,
  1100000
)
await call(path, admin, 'PUT', {...settings, currency: 'USD'})
const fiat = await call(api + '/v2/lnurl/' + d.id + '?p=' + encrypt(d.key))
assert.equal(fiat.minSendable, 5500000)
await call(path, admin, 'DELETE')
assert.equal((await call(fiat.callback + '?amount=5500000')).status, 'ERROR')
assert.equal((await call(devices, admin)).total, 0)
console.log(
  'Verified user isolation, device CRUD, v1 and v2, concurrent requests, FakeWallet settlement and replay'
)

const browser = await chromium.launch()
const errors = []
async function open(path, width, height, authenticated) {
  const context = await browser.newContext({viewport: {width, height}})
  if (authenticated)
    await context.addCookies([
      {name: 'cookie_access_token', value: admin, url: base},
      {name: 'is_lnbits_user_authorized', value: 'true', url: base}
    ])
  const page = await context.newPage()
  page.setDefaultTimeout(15000)
  await page.addInitScript(() => {
    if (window === window.top)
      localStorage.setItem('lnbits.disclaimerShown', 'true')
  })
  // The original Python extension has no optional routes.json.
  // Only collect console errors from pages under test.
  if (!path.startsWith('/lnpos/'))
    page.on('pageerror', err => errors.push(err.message))
  if (!path.startsWith('/lnpos/'))
    page.on('console', msg => {
      if (msg.type() === 'error' || /content security policy/i.test(msg.text()))
        errors.push([
          new URL(page.url()).pathname,
          msg.location().url.split('?')[0],
          msg.text()
        ])
    })
  await page.goto(new URL(path, base).href)
  const frame = page.frameLocator('iframe.wasm-extension-frame')
  return {page, frame, context}
}
try {
  for (const [width, height, dark] of [
    [1440, 960, false],
    [390, 844, true]
  ]) {
    if (process.env.LNPOS_SOURCE) {
      const original = await open('/lnpos/?dark=' + dark, width, height, true)
      await original.page.getByText('No data available').waitFor()
      await original.page.waitForTimeout(500)
      await original.page.screenshot({path: 'dist/original-' + width + '.png'})
      await original.context.close()
    }
    const {page, frame, context} = await open(
      '/ext/offlinepos?dark=' + dark,
      width,
      height,
      true
    )
    await frame.getByText('No data available').waitFor()
    await frame.locator(dark ? 'body.body--dark' : 'body.body--light').waitFor()
    if (process.env.SCREENSHOTS) {
      await mkdir('screenshots', {recursive: true})
      await page.waitForTimeout(500)
      await page.screenshot({path: 'screenshots/devices-' + width + '.png'})
    }
    await frame.getByText('New LNPoS', {exact: true}).click()
    await frame.getByLabel('Title', {exact: true}).fill('Demo terminal')
    await frame.getByLabel('Profit margin').fill('5')
    await frame.getByText('Create LNPoS', {exact: true}).click()
    await frame.getByText('Demo terminal', {exact: true}).waitFor()
    await frame.getByText('Export to CSV', {exact: true}).click()
    await page.getByText('Download CSV?', {exact: true}).waitFor()
    const download = page.waitForEvent('download')
    await page.getByRole('button', {name: 'OK', exact: true}).click()
    assert.equal((await download).suggestedFilename(), 'lnpos.csv')
    await frame.getByPlaceholder('Search').fill('missing')
    await frame
      .getByText('Demo terminal', {exact: true})
      .waitFor({state: 'hidden'})
    await frame.getByPlaceholder('Search').clear()
    await frame.getByText('edit', {exact: true}).click()
    await frame.getByLabel('Title', {exact: true}).fill('Updated terminal')
    await frame.getByText('Update LNPoS', {exact: true}).click()
    await frame.getByText('Updated terminal', {exact: true}).waitFor()
    await frame.getByText('cancel', {exact: true}).click()
    await frame.getByRole('button', {name: 'OK', exact: true}).click()
    await frame.getByText('No data available').waitFor()
    await context.close()
  }
  const {frame, context} = await open(publicPin.pathname, 390, 844, false)
  await frame.getByText('1234', {exact: true}).waitFor()
  await context.close()
  assert.deepEqual(errors, [])
  console.log(
    'Verified Chromium desktop/light, mobile/dark, device CRUD, search, public PIN and CSP'
  )
} finally {
  await browser.close()
}
