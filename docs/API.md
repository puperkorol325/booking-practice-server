# API бронирования отелей — описание для мобильного клиента

Базовый URL (локально): `http://<host>:1234`  
Сейчас сервер слушает `localhost:1234`. С эмулятора Android обычно `http://10.0.2.2:1234`, с устройства в той же сети — IP компьютера.

Мобильное приложение **не ходит в PocketBase**. Все запросы только на этот Express API. Авторизация — JWT, который выдаёт API.

`Content-Type` для тел запросов: `application/json`.

---

## Формат ответа

Успех:

```json
{
  "status": 200,
  "data": {}
}
```

Ошибка с телом:

```json
{
  "status": 400,
  "data": {},
  "error": {
    "name": "Bad Request",
    "text": "Проверьте логин и пароль!"
  }
}
```

Иногда сервер отдаёт **только HTTP-код без JSON**: `401`, `403`, `404`, `500` (`res.sendStatus`). Клиент должен уметь оба варианта.

| Код | Когда |
|---|---|
| 200 | Успех |
| 201 | Создано (регистрация, бронь, отзыв) |
| 400 | Невалидные данные |
| 401 | Нет заголовка `Authorization` |
| 403 | Токен битый/просроченный, чужой профиль/бронь |
| 404 | Запись не найдена |
| 500 | Внутренняя ошибка |

---

## JWT

После `POST /auth/reg` или `POST /auth/login` сохраните:

- `ACCESS_TOKEN` — живёт **30 минут**
- `REFRESH_TOKEN` — без срока в JWT, хранится на сервере
- `userId` — id пользователя (15 символов, как в PocketBase)

Защищённые маршруты:

```http
Authorization: Bearer <ACCESS_TOKEN>
```

Без заголовка → **401**. Просроченный/битый access → **403**. Тогда `POST /token` с refresh и новый access.

Access-токен **не** кладите в query. Refresh **не** используйте как Bearer.

---

## Авторизация

### `POST /auth/reg`

Регистрация. JWT сразу в ответе (можно не логиниться повторно).

Тело:

| Поле | Тип | Обязательно |
|---|---|---|
| `email` | string | да |
| `password` | string | да, минимум 8 символов |
| `name` | string | да, ФИО |
| `phoneNumber` | string | нет, до 16 символов |

```json
{
  "email": "user@example.com",
  "password": "test12345",
  "name": "Иван Иванов",
  "phoneNumber": "+79001234567"
}
```

Ответ **201**:

```json
{
  "status": 201,
  "data": {
    "ACCESS_TOKEN": "eyJ...",
    "REFRESH_TOKEN": "eyJ...",
    "userId": "g8ifvul5sdayddd"
  }
}
```

**400** — нет email/password/name. **500** — email уже занят или ошибка БД.

Сразу после регистрации `login` иногда даёт 500 (гонка PocketBase). Берите токены из ответа `reg` или повторите login через 1–2 секунды.

Вход по **email + password** (отдельного логина в БД нет).

---

### `POST /auth/login`

Тело:

```json
{
  "email": "anna.ivanova@example.com",
  "password": "test12345"
}
```

Ответ **200** — тот же `data`, что у регистрации.

**400** — неверный email/пароль.

Тестовый пользователь: `anna.ivanova@example.com` / `test12345`.

---

### `POST /token`

Обновить access. JWT **не нужен**.

Тело:

```json
{
  "REFRESH_TOKEN": "eyJ..."
}
```

Ответ **200**:

```json
{
  "status": 200,
  "data": {
    "accessToken": "eyJ..."
  }
}
```

Имя поля другое: `accessToken`, не `ACCESS_TOKEN`.

**400** — нет `REFRESH_TOKEN`. **403** — токен невалидный или отозван.

---

## Профиль (JWT)

`:id` в URL = `userId` из логина. Чужой id → **403**.

### `GET /users/:id`

Ответ **200**:

```json
{
  "status": 200,
  "data": {
    "id": "g8ifvul5sdayddd",
    "email": "anna.ivanova@example.com",
    "name": "Anna Ivanova",
    "phoneNumber": "+79001234567",
    "avatarURL": "http://127.0.0.1:8084/api/files/...",
    "createdAt": "2026-12-09T10:19:54.249Z"
  }
}
```

`avatarURL` может отсутствовать.

---

### `PATCH /users/:id`

Можно передать одно или оба поля:

```json
{
  "name": "Анна Иванова",
  "phoneNumber": "+79001112233"
}
```

Ответ **200** — тот же объект, что у GET. **400** — пустое тело.

---

## Справочники (без JWT)

Нужны для фильтров поиска. Id из этих списков передаются в query отелей и в бронь.

### `GET /countries`

```json
{
  "status": 200,
  "data": [
    { "id": "...", "name": "Russia", "collectionId": "...", "collectionName": "Country" }
  ]
}
```

Клиенту нужны `id` и `name`. Служебные `collectionId` / `collectionName` можно игнорировать.

### `GET /cities`

Query (необязательно): `country` — id **или** имя страны (`Russia`).

```
GET /cities
GET /cities?country=Russia
```

Элемент:

```json
{
  "id": "...",
  "city": "Moscow",
  "country": "<id страны>",
  "expand": {
    "country": { "id": "...", "name": "Russia" }
  }
}
```

### `GET /hotel-types`

```json
{ "id": "...", "type": "Hotel" }
```

Значения: Hotel, Resort, Boutique, Hostel.

### `GET /features`

Услуги отеля / доп. опции брони.

```json
{
  "id": "...",
  "title": "Breakfast",
  "isExtra": true
}
```

`isExtra` — пометка «дополнительная услуга». **Цены у услуг в БД нет.**

---

## Отели (без JWT)

### `GET /hotels`

Поиск. Все query необязательны, комбинируются через И.

| Параметр | Пример | Смысл |
|---|---|---|
| `city` | id или `Moscow` | город |
| `country` | id или `Russia` | страна |
| `type` | id или `Hotel` | тип жилья |
| `minRating` / `maxRating` | `4` | рейтинг отеля 0–6 |
| `feature` | id из `/features` | отель с этой услугой |
| `guests` | `2` | есть категория с `capacity >= guests` |
| `minPrice` / `maxPrice` | `10000` | цена категории за ночь |

```
GET /hotels?city=Moscow&minRating=4&guests=2
```

Элемент списка:

```json
{
  "id": "cduw48t2bigpi9v",
  "name": "Hotel Metropol",
  "description": "...",
  "address": "Teatralny Proezd 2",
  "rating": 4.7,
  "city": {
    "id": "...",
    "city": "Moscow",
    "country": { "id": "...", "name": "Russia" }
  },
  "type": { "id": "...", "type": "Hotel" }
}
```

---

### `GET /hotels/:id`

Карточка: фото, услуги, средний рейтинг по отзывам.

```json
{
  "status": 200,
  "data": {
    "id": "...",
    "name": "Hotel Metropol",
    "description": "...",
    "address": "...",
    "rating": 4.7,
    "city": { },
    "type": { },
    "photos": [
      { "id": "...", "title": "Main facade", "url": "http://127.0.0.1:8084/api/files/..." }
    ],
    "features": [
      { "id": "...", "title": "Wi-Fi", "isExtra": false }
    ],
    "reviewsAverage": 4.67
  }
}
```

`reviewsAverage` может быть `null`, если отзывов нет. **404** — нет отеля.

Картинки грузятся по `url` (файлы PocketBase).

---

### `GET /hotels/:id/rooms`

Категории и номера. **В бронь уходит id категории (`roomType`), не id конкретного номера.** Бронь в БД привязана только к отелю.

```json
{
  "status": 200,
  "data": [
    {
      "id": "hzctysfn4iktwqv",
      "title": "Standard",
      "capacity": 2,
      "price": 12000,
      "rooms": [
        { "id": "...", "roomNumber": 101, "isAvaible": true }
      ]
    }
  ]
}
```

`price` — за ночь, без доп. услуг. Поле `isAvaible` — опечатка в БД, так и приходит.

Описания номера в БД нет: показывайте `title`, `capacity`, `price`.

---

### `GET /hotels/:id/reviews`

```json
{
  "status": 200,
  "data": [
    {
      "id": "...",
      "user": "...",
      "userName": "Anna Ivanova",
      "hotel": "...",
      "text": "Quiet rooms.",
      "rating": 5,
      "date": "2026-12-10 13:36:33.220Z"
    }
  ]
}
```

---

## Бронирование (JWT)

Пользователь берётся из токена, в теле `user` не передавать.

### `POST /bookings/quote`

Предварительный расчёт. Тело:

| Поле | Тип | Обязательно |
|---|---|---|
| `hotel` | string (id) | да |
| `roomType` | string (id категории) | да |
| `date_in` | string, дата | да |
| `date_out` | string, дата | да, позже `date_in` |
| `guestsNumber` | number 1–24 | да |
| `features` | string[] id услуг | нет |

```json
{
  "hotel": "cduw48t2bigpi9v",
  "roomType": "hzctysfn4iktwqv",
  "date_in": "2027-08-01",
  "date_out": "2027-08-04",
  "guestsNumber": 2,
  "features": ["2ob1f3tv0u5ma5z"]
}
```

Ответ **200**:

```json
{
  "status": 200,
  "data": {
    "nights": 3,
    "price": 12000,
    "extras": [
      { "id": "...", "title": "Breakfast", "isExtra": true }
    ],
    "discount": 0,
    "total": 36000,
    "guestsNumber": 2,
    "date_in": "2027-08-01",
    "date_out": "2027-08-04",
    "hotel": "...",
    "roomType": "..."
  }
}
```

Формула: `total = nights * price`. **Скидок нет (`discount` всегда 0). Услуги в сумму не входят** — в БД нет цен extras.

**400** — даты, гости, чужая категория, неизвестная услуга.

Способа оплаты и способа связи в API нет.

---

### `POST /bookings`

То же тело, что у quote. Создаёт бронь со статусом `confirmed`.

Ответ **201**:

```json
{
  "status": 201,
  "data": {
    "id": "91xk77h6kvxpkau",
    "user": "g8ifvul5sdayddd",
    "hotel": "cduw48t2bigpi9v",
    "hotelName": "Hotel Metropol",
    "date_in": "2027-08-01 00:00:00.000Z",
    "date_out": "2027-08-04 00:00:00.000Z",
    "guestsNumber": 2,
    "status": "confirmed",
    "total": 36000,
    "dateCreated": "2026-12-10 13:36:33.158Z",
    "features": [{ "id": "...", "title": "Breakfast" }]
  }
}
```

PUSH-уведомлений нет. Статус смотрите в `status`.

---

### `GET /bookings`

Список броней **текущего** пользователя. Массив объектов как выше.

### `GET /bookings/:id`

Одна бронь. Чужая → **403** (`FORBIDDEN`). Нет → **404**.

### `PATCH /bookings/:id`

Отмена. Тело не нужно. `status` станет `cancelled`.

---

## Отзывы (JWT)

### `POST /reviews`

| Поле | Тип | Обязательно |
|---|---|---|
| `hotel` | string id | да |
| `rating` | number 0–6 | да |
| `text` | string | нет |

```json
{
  "hotel": "cduw48t2bigpi9v",
  "text": "Тихие номера, хороший завтрак.",
  "rating": 5
}
```

Ответ **201** — объект отзыва (`id`, `user`, `userName`, `hotel`, `text`, `rating`, `date`).

После отзыва сервер пересчитывает `Hotel.rating`. Список отзывов: `GET /hotels/:id/reviews`.

---

## Рекомендуемый сценарий экранов

1. Справочники: страны → города → типы → услуги (кэшировать).
2. Поиск: `GET /hotels?...`
3. Карточка: `GET /hotels/:id`, комнаты, отзывы.
4. Расчёт: `POST /bookings/quote` с JWT.
5. Подтверждение: `POST /bookings` тем же телом.
6. «Мои брони»: `GET /bookings`, отмена `PATCH`.
7. Отзыв: `POST /reviews`.
8. Профиль: `GET` / `PATCH /users/:userId`.

Если access истёк (403 на защищённом) → `POST /token` → повторить запрос.

---

## Для приложения «Место» (Expo)

Бэкенд **не подгоняется** под таблицу путей из черновика мобилки. Подключайтесь к этому файлу.

Согласовано: рейтинг **0–6**, регистрация **только email**, производные поля **считает клиент**.

### Соответствие экранов и URL

| В черновике приложения | Реальный запрос |
|---|---|
| `POST /auth/register` | `POST /auth/reg` — тело `email`, `password`, `name`, опционально `phoneNumber` |
| `POST /auth/login` с `login` | `POST /auth/login` — `email`, `password` |
| `{ token, user }` | `{ ACCESS_TOKEN, REFRESH_TOKEN, userId }`. Профиль: `GET /users/:userId` |
| `GET /me` | `GET /users/:userId` + `Authorization: Bearer` |
| `PATCH /me` | `PATCH /users/:userId` — `name`, `phoneNumber` |
| `POST /auth/logout` | Нет. Стереть токены на устройстве |
| `GET /cities` `{ id, name }` | `GET /cities` — имя города в поле **`city`** |
| `GET /hotels/search` | `GET /hotels?city=&country=&type=&minRating=&maxRating=&feature=&guests=&minPrice=&maxPrice=` |
| `POST /bookings/:id/cancel` | `PATCH /bookings/:id` |
| `hotelId` / `roomId` | `hotel` + **`roomType`** (id категории из `/hotels/:id/rooms`, не id комнаты) |
| `checkIn` / `checkOut` | `date_in` / `date_out` (`YYYY-MM-DD`) |
| `comment` | `text` |
| `GET /me/reviews` | `GET /hotels/:id/reviews` (списка «только мои отзывы» нет) |
| `DELETE /reviews/:id` | Нет |
| `POST /uploads/image` | Нет |
| `POST /me/push-token` | Нет |
| `POST /bookings/:id/notify` | Нет |

Обновление access: `POST /token` с `{ "REFRESH_TOKEN": "..." }`, в ответе `data.accessToken` (не `ACCESS_TOKEN`). Срок access — 30 минут. Без Bearer → **401**, просроченный/битый access → **403**.

### Что считать на клиенте

- **`priceFrom`** — минимум `price` из `GET /hotels/:id/rooms`.
- **`nights`** — из `POST /bookings/quote` (`data.nights`) или разница дат.
- **`photos[]`** — `data.photos[].url` с `GET /hotels/:id`.
- **`amenities[]`** — `data.features[].title`.
- **`stars`** — отдельного поля нет; бейдж из `rating` (0–6) или не показывать «★★★★».
- **`distance`** — координат нет, не считать.
- **`imageUrl` брони** — первое фото отеля по `hotel` id.
- Пагинация: `page` / `hasMore` нет, список `GET /hotels` целиком небольшой.
- Logout — локально удалить `ACCESS_TOKEN` и `REFRESH_TOKEN`.

Предпочтения при регистрации (`housingType`, wifi, parking) сервер **не принимает** — не слать или игнорировать.

Способ оплаты (`card` / `sbp`) в бронь не пишется. Сумма extras в `total` не входит (`discount` всегда 0).

---

## Чего в API нет (ограничения БД)

Сейчас:

- Отдельный логин (только email).
- Предпочтения пользователя.
- Описание номера, площадь, фото категории; в брони нет `roomType`.
- Цена extras, скидки, оплата, способ связи.
- Фото в отзыве, загрузка файлов, push.

Это **не добавляем сейчас**. Если позже расширять PocketBase (без смены текущих URL):

- `users`: JSON/поля предпочтений (wifi, parking, тип жилья). Поле `login` не нужно.
- `Hotel`: `district`, если нужен округ («Центр»).
- `RoomType`: `description`, `area`, файл фото.
- `Feature`: `key`, `price`.
- `Booking`: relation на `RoomType`, `paymentMethod` (`card` / `sbp`).
- `Review`: файлы `photos` (до 5). Рейтинг оставить 0–6.
- Коллекция push-токенов: `user` + `token`.

Статусы брони в API: `pending`, `confirmed`, `cancelled`, `completed`.
