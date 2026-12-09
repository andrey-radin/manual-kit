# manual-kit

Движок генерации пользовательской документации (инструкций для контент-менеджеров и
администраторов) по живому приложению: Playwright-прогон → скриншоты с разметкой →
сборка Word/PDF.

## Состав

- `engine/auto-manual-gen/` — форк [CK642509/auto-manual-gen](https://github.com/CK642509/auto-manual-gen)
  (MIT) с патчами под наш стек:
  - русская локаль `ru` в `init` / `build` (STRINGS: «Рисунок N», «Содержание», легенда) и
    `TERM_PATTERN` в `docs.ts` (названия элементов в «ёлочках»);
  - собран (`npm run cli:build` уже выполнялся, `dist/` в .gitignore — пересобрать после правок src).
- `drivers/` — custom drivers для `app.mode: custom` (логин в сессию, fallback-селекторы
  для приложений без `data-testid`, Bitrix и т.п.).
- `templates/` — шаблон `reference.docx` для ГОСТ-вёрстки (добавляется при первом проекте;
  до этого используется встроенный шаблон движка).
- `agent/` — контекст для агента: правила оформления (STYLE.md), шаблон карты интерфейса
  (UI-MAP.md), замечания по платформам (QUIRKS.md).
- `projects/<name>/` — отдельный ручной проект на каждую админку: `manual.yaml`,
  `manifest/`, `docs/`. `config.json` с доступами — не коммитится.

## Рабочий процесс

```bash
cd engine/auto-manual-gen
npm install
npm run cli:build          # после любых правок src/

# Проверка окружения (node, playwright, pandoc, ffmpeg)
npx auto-manual-gen doctor --json

# Новый проект инструкции:
cd ../../projects/<name>
npx --prefix ../../engine/auto-manual-gen auto-manual-gen init --mode web --url https://stage.example.com/admin --locale ru
```

Дальше агент: `probe` (изучить DOM/testid) → пишет `manifest/*.yaml` и `docs/*.md` →
`run` (снимки) → `validate` (битые ссылки, защищённые блоки) → `build --to docx`.

## Требования к приложению

- Идеально: `data-testid` на интерактивных элементах админки (иначе — custom driver
  из `drivers/` или добавление testid разработчиками).
- Тестовый стенд и отдельный тестовый пользователь; доступы — в `config.json` или env.
- В ТЗ проекта с админкой фиксировать требование про testid.

## Платформы

Linux и Windows: Node 20+, Playwright chromium, pandoc. PDF через Word COM — только
Windows; на Linux — `build --to html --pdf`.
