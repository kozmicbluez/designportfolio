# Портфолио — Дана Толегенова

Статичный сайт (HTML + CSS + немного JS), свёрстан по макету Figma «portfolio / final».

```
index.html            — главная: обо мне, работы (карусель), резюме
kaspi-travel.html     — кейс «Казахстан, Kaspi Travel»
assets/css/style.css  — стили
assets/js/main.js     — карусели и кнопка «наверх»
assets/img/           — экраны и картинки из Figma (WebP, 2x)
assets/icons/         — иконки из Figma (SVG)
assets/video/         — записи экранов для кейса (MP4 + постеры)
```

## Посмотреть локально

Откройте `index.html` двойным кликом. Либо из папки сайта:

```
python3 -m http.server 8000
```

и зайдите на http://localhost:8000

## Резюме

Кнопка «Посмотреть» открывает PDF резюме на Google Drive (ссылка в `index.html`).

## GitHub Pages

1. Создайте репозиторий (например, `username.github.io` — тогда сайт будет на корневом адресе).
2. Загрузите содержимое этой папки в корень репозитория.
3. Settings → Pages → Source: *Deploy from a branch*, ветка `main`, папка `/ (root)`.
4. Через минуту сайт будет доступен по `https://username.github.io/…`.
