# QUIRKS.md — платформенные грабли

## Bitrix

- Админка в iframe и с динамическим меню — probe может не видеть элементы до раскрытия меню.
- CSS-классы меняются между обновлениями — в manifest только testid или role/text через custom driver.
- Сессия живёт в cookie + `bitrix_sessid` — session-login.mjs подходит, но `readySelector`
  подбирайте по факту (например `.adm-header` или уникальный блок контента).
- Долгие страницы: контент-редактор грузится асинхронно — `waitFor` обязателен.

## Laravel (Filament / Nova / самописная)

- Filament/Nova: testid обычно нет — либо просить разработчиков добавить, либо
  custom driver с role/text-селекторами.
- Livewire: действия идут через fetch — после click ждите `waitFor` на изменение DOM,
  а не `wait` по таймеру.
- Сессия в cookie — session-login.mjs работает как есть.

## Общее

- Маскировка приватных данных: `redact` в manifest — обязательно для форм с
  логинами, email, токенами. Список — в manual.yaml проекта.
- Часы/случайные данные на скриншотах: `bootstrap.clock` / `disableAnimations` в manual.yaml.
- Toast-уведомления исчезают — `waitFor` на семантический сигнал, не фиксированный wait.
