# Currency Converter with API Integration

Конвертер валют в браузере. Курсы загружаются из бесплатного Exchange Rate API, история курса — из currency-api на jsDelivr. Работает без сборки и без ключей.

## Возможности

- Конвертация суммы из одной валюты в другую, кнопка обмена валют местами.
- Курсы валют загружаются из API, показывается дата обновления курса.
- История конвертаций (сохраняется в `localStorage`, можно очистить).
- Избранные валюты: быстрый выбор в один клик.
- Сравнение: одна сумма сразу в нескольких валютах.
- График курса за 7 или 30 дней (рисуется на canvas).
- Сообщения о загрузке и ошибках (нет интернета, API не отвечает).
- Если API не отвечает 10 секунд, показывается сообщение об ошибке.
- Подходит для телефона и компьютера.

## Ссылки

- Website: https://kutmankairatov.github.io/currency-converter/
- Figma: https://www.figma.com/design/EZ2G5IaQCu4CpQnZVeyEhc/Currency-Converter
- Figma (prototype): https://www.figma.com/proto/EZ2G5IaQCu4CpQnZVeyEhc/Currency-Converter
- Presentation: https://kutmankairatov.github.io/currency-converter/presentation.pdf

## QR-коды

| Сайт | Макет Figma | Презентация |
|:---:|:---:|:---:|
| <img src="qr-site.png" width="200" alt="QR сайт"> | <img src="qr-figma.png" width="200" alt="QR Figma"> | <img src="qr-presentation.png" width="200" alt="QR презентация"> |

## Автор

Кайратов Кутман, группа SCA-25A.

## Технологии

HTML, CSS, JavaScript (без фреймворков), Exchange Rate API, currency-api (jsDelivr), GitHub Pages.

## Файлы

- `index.html` — структура страницы;
- `normalize.css` — сброс стилей браузера;
- `style.css` — оформление;
- `script.js` — запросы к API, конвертация, история, избранное, сравнение и график;
- `.github/workflows/static.yml` — публикация на GitHub Pages.

## Как работает

1. `getRates()` загружает курсы относительно USD и запоминает их.
2. `loadCurrencies()` заполняет списки валют.
3. `rateBetween()` считает курс между любыми двумя валютами через USD.
4. После конвертации `addHistory()` сохраняет запись в `localStorage`.
5. `toggleFavorite()` и `renderCompareChips()` отвечают за избранное и сравнение.
6. `dayRates()` и `renderChart()` загружают курсы за прошлые дни и рисуют график.

## Внешний API

- `GET https://open.er-api.com/v6/latest/USD` — текущие курсы (ключ не нужен)
- `GET https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@{дата}/v1/currencies/usd.json` — курсы за выбранный день (для графика)

## Установка

Нужен только современный браузер и интернет.

```bash
git clone https://github.com/KutmanKairatov/currency-converter.git
cd currency-converter
```

Без Git: на странице репозитория нажмите **Code → Download ZIP** и распакуйте архив.

## Запуск

Откройте `index.html` в браузере или запустите локальный сервер (нужен Python):

```bash
python -m http.server 8000
```

Затем откройте `http://localhost:8000`.

## Как пользоваться

1. Введите сумму и выберите валюты «Из» и «В».
2. Нажмите кнопку конвертации, результат и курс появятся ниже.
3. Добавляйте валюты в избранное звёздочкой.
4. Используйте сравнение и график курса за 7 или 30 дней.

## Публикация

При каждом изменении ветки `main` GitHub Actions заново публикует сайт на GitHub Pages.
