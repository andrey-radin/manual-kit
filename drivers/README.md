# drivers/

Custom drivers для `app.mode: custom` в `manual.yaml`. Драйвер — ES-модуль `.mjs`
с `export default function (ctx) => AppDriver` (`launch / setStorage / resize / close`).

## session-login.mjs

Универсальный драйвер «форма логина → сессия» для Laravel / Bitrix / самописных админок.

Подключение в `projects/<name>/manual.yaml`:

```yaml
app:
  mode: custom
  custom:
    driver: ../../drivers/session-login.mjs   # путь от корня manual-проекта
    loginUrl: https://stage.example.com/login
    homeUrl: https://stage.example.com/admin
    userSelector: 'input[name="login"]'
    passSelector: 'input[name="password"]'
    submitSelector: 'button[type="submit"]'
    readySelector: '.admin-layout'            # что появляется после входа
```

Секреты — в `projects/<name>/config.json` (gitignored):

```json
{ "app": { "custom": { "user": "editor", "password": "..." } } }
```

или переменные окружения `MANUAL_USER` / `MANUAL_PASS`.

Селекторы по умолчанию покрывают типовые формы; для Bitrix (iframe, динамическое меню)
уточняйте `userSelector`/`submitSelector` по факту — `probe` показывает DOM.

## Когда писать свой драйвер

- SSO/внешняя аутентификация, капча, двухфакторка;
- приложение нельзя открыть по прямому URL (desktop-обёртка, VPN-only с особыми заголовками);
- нужно перехватить API (`page.route`) для детерминированных данных на скриншотах —
  образец: `engine/auto-manual-gen` демо-проект, `apps/demo-stream-app`.
