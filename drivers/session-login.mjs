// session-login.mjs — custom driver для web-приложений, требующих входа по форме
// (Laravel, Bitrix, самописные админки). Подключается через app.mode: custom.
//
// manual.yaml:
//   app:
//     mode: custom
//     custom:
//       driver: ../../drivers/session-login.mjs
//       loginUrl: https://stage.example.com/login
//       homeUrl: https://stage.example.com/admin   # куда попасть после логина
//       userSelector: 'input[name="login"]'
//       passSelector: 'input[name="password"]'
//       submitSelector: 'button[type="submit"]'
//       readySelector: '.admin-layout'             # сигнал «мы внутри»
//
// Секреты НЕ в manual.yaml: логин/пароль берутся из config.json (gitignored)
// или переменных окружения MANUAL_USER / MANUAL_PASS.
//
// playwright резолвится из engine/auto-manual-gen — createRequire якорится туда,
// чтобы driver работал из любого projects/<name>/.

import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const enginePkg = path.resolve(here, '../engine/auto-manual-gen/packages/auto-manual-gen/package.json')
const require = createRequire(enginePkg)
const { chromium } = require('playwright')

function storageInitScript(kv) {
  const entries = JSON.stringify(Object.entries(kv))
  return `for (const [k, v] of ${entries}) { try { localStorage.setItem(k, v) } catch {} }`
}

export default function createDriver(ctx) {
  const cfg = { ...(ctx.app.custom ?? {}) }
  const loginUrl = cfg.loginUrl
  const homeUrl = cfg.homeUrl ?? loginUrl
  const userSelector = cfg.userSelector ?? 'input[type="email"], input[name*="login" i], input[name*="user" i]'
  const passSelector = cfg.passSelector ?? 'input[type="password"]'
  const submitSelector = cfg.submitSelector ?? 'button[type="submit"], input[type="submit"]'
  const readySelector = cfg.readySelector ?? null

  let browser
  let context
  let page
  const pendingStorage = {}

  return {
    async launch() {
      const { width, height, deviceScaleFactor = 2 } = ctx.viewport
      browser = await chromium.launch()
      context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor })

      if (Object.keys(pendingStorage).length > 0) {
        await context.addInitScript(storageInitScript(pendingStorage))
      }

      // Секреты: config.json → app.custom.user/password, затем env.
      const user = cfg.user ?? process.env.MANUAL_USER
      const pass = cfg.password ?? process.env.MANUAL_PASS
      if (!user || !pass) {
        throw new Error(
          'session-login: нет учётных данных. Задайте app.custom.user/password в config.json ' +
            '(gitignored) или переменные MANUAL_USER / MANUAL_PASS.',
        )
      }

      page = await context.newPage()
      await page.goto(loginUrl, { waitUntil: 'domcontentloaded' })
      await page.fill(userSelector, user)
      await page.fill(passSelector, pass)
      await Promise.all([
        page.waitForLoadState('domcontentloaded'),
        page.click(submitSelector),
      ])
      if (readySelector) {
        await page.waitForSelector(readySelector, { timeout: 30000 })
      } else {
        // Фолбэк: ждём ухода с loginUrl
        await page.waitForURL((u) => !u.href.startsWith(loginUrl), { timeout: 30000 })
      }
      if (homeUrl && !page.url().startsWith(homeUrl)) {
        await page.goto(homeUrl, { waitUntil: 'domcontentloaded' })
      }
      return page
    },

    async setStorage(kv) {
      Object.assign(pendingStorage, kv)
      if (!context || !page) return
      await context.addInitScript(storageInitScript(kv))
      await page.reload({ waitUntil: 'domcontentloaded' })
    },

    async resize(width, height) {
      await page.setViewportSize({ width, height })
    },

    async close() {
      await context?.close()
      await browser?.close()
      context = undefined
      browser = undefined
      page = undefined
    },
  }
}
