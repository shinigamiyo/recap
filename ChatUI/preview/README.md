# Recap · Локальный пример

Встроенный интерфейс приложения и демонстрация используют один и тот же код SolidJS, Kobalte и Lucide. Данные и обработчики демонстрации подключаются только в момент сборки примера.

## Что открыть

- `out/preview/Recap.html` работает локально в браузере без сервера.
- `out/mac-preview/Recap Preview.app` предназначен для Mac с чипом Apple и macOS 15 или новее. Использует SwiftUI и WKWebView со своим идентификатором приложения. Сборка подписана локально без нотариального заверения Apple. Если система ограничивает запуск, используйте HTML.

## Что попробовать

1. На экране «Сегодня» подготовьте запись ближайшего созвона. Поставьте её на паузу, добавьте метку и личную заметку.
2. Откройте «Запуск личного кабинета», нажмите «Спросить Recap» и введите «Когда подключим оплату?». Откройте «Источники», выберите 04:53 и затем «К реплике».
3. В итогах встречи отредактируйте задачу, подтвердите итоги и проверьте текст для команды. Личные заметки остаются отдельно.
4. В «Идее для первого письма» включите встроенный звуковой пример. Чтобы найти другие встречи, нажмите ⌘K. Внизу слева можно переключить тему.
5. В разделе «Все встречи» выберите вид «Сетка» и нажмите «Показать все». Откройте папку «Продукт» и посмотрите, о чём договорились на разных созвонах.
6. На экране «Сегодня» откройте «Весь месяц». Выберите 13 ноября и перейдите к записи интервью.

Здесь вымышленные встречи и расписание. Ответы подготовлены для демонстрации. Микрофон, календарь и модели распознавания не подключаются. После перезагрузки правки сбрасываются. Библиотека Recap на Mac остаётся без изменений.

Лендинг берёт тот же интерфейс из `Sources/Shini/Web/chat.js`. Команды приложения обрабатываются в памяти. Окно календаря в macOS реализовано на SwiftUI, а для браузера его поведение повторяет `agenda.js`. Встреча на странице и в приложении использует один набор примеров из `launch.json`.

## Сборка из корня этой копии

```sh
(cd ChatUI && npm ci --no-fund --no-audit && npm run build)
bash ChatUI/preview/mac.sh
```

Для отдельного HTML после сборки интерфейса достаточно `node ChatUI/preview/build.mjs`. При отсутствии примера звука скрипт создаёт короткую русскую заметку с помощью системного голоса Milena и afconvert. Сборка для Mac требует Swift и SDK macOS 15. Скрипт создаёт только пример в `out` и не устанавливает его.

## Графика

Оригинальный персонаж для обложки создан с помощью GPT Image (image_gen). Рабочий файл в этом проекте находится в `ChatUI/studio/shini.png`. Волна рисуется векторно. Использован значок из самого проекта.

<details>
<summary>Запрос для иллюстрации</summary>

Use case: stylized-concept. A single isolated, original product mascot cutout for a refined macOS voice notes app. A tiny fluffy vivid cornflower-blue, gently rounded, slightly squashed spherical creature, a little wider than tall, with one understated soft upward tuft. Just two glossy dark navy vertical pill-shaped eyes with tiny white studio highlights. No mouth, no nose, no blush, no arms or legs. It wears premium oversized over-ear studio headphones with a clean continuous pale frost-white headband, softly cushioned deep midnight-blue earpads and beautiful pearlescent white and satin silver earcups with realistic beveled rims, light cool blue reflections. Attentive, listening. The head is slightly tilted, turned three-quarters towards the viewer's LEFT, one earcup prominent on image right, both eyes clearly visible. Premium collectible 3D product render, incredibly fine soft blue plush hair, crisp minimalist silhouette, clean playful industrial design, luxurious and tactile, soft studio key from upper left, restrained rim light, cobalt-blue shaded underside. Strong saturated blue, not pastel. Centered and filling most of a square composition, all edges visible and clear, generous 8% margin around. Genuine transparent alpha all around the character for placement over both white and charcoal. No scene, no floor, no gradient background, no cast shadow, no tile, no pedestal, no music notes, no secondary props, no cables, no lettering or logos anywhere.

</details>
