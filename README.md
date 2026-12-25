# Кинезиолог в Алматы

Сайт с интерактивной 3D-анатомией и записью на приём. Сборка не нужна.

- Имя, WhatsApp, адрес и цена: `js/config.js`
- Зоны боли и словарь мышц: `js/data.js`
- Локальный просмотр: `node tools/serve.mjs`, затем http://localhost:4180
- 3D-модель и three.js сайт берёт с jsDelivr по закреплённому коммиту. Если меняете `assets/body.bin` или `lib/three.module.js`, обновите хеш коммита в `index.html`.

## Лицензии

3D-модель `assets/body.bin` сделана из Écorché (BodyParts3D, © The Database Center for Life Science, CC BY 4.0; Z-Anatomy, CC BY-SA 4.0) и распространяется по [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Авторы и изменения: `assets/ATTRIBUTION.md`. Дополнительно удалена правая половина (зеркалится в браузере), данные перекодированы.

three.js: MIT, `lib/THREE-LICENSE`.
