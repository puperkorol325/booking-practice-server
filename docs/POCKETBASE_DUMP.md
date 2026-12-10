# Дамп PocketBase и как его залить

Снимок учебной базы **группы 4** (порт `8084`): схема коллекций, записи (отели, номера, брони, пользователи) и файлы (фото отелей, аватар).

Админка после восстановления:

- URL: `http://127.0.0.1:8084/_/`
- Суперпользователь: `team4@oat.ru`
- Пароль: `admin12345` (как в `db/docker-compose.yml`; при старте контейнера `entrypoint.sh` снова делает `superuser upsert`)

В образе `pocketbase:oat` **нет** команды `pocketbase restore`. Заливка — распаковать zip (или скопировать `data.db` + `storage`) в каталог данных **на остановленном** инстансе.

## Что лежит в `docs/pocketbase-dump/`

| Файл / папка | Назначение |
|---|---|
| `team4-seed.zip` | Backup PocketBase: внутри `data.db`, `auxiliary.db`, `storage/` |
| `data.db` | SQLite с коллекциями и записями |
| `auxiliary.db` | Служебная БД |
| `storage/` | Файлы полей `file` |

Достаточно **zip**. Остальное — те же данные без архива.

Дамп **перезаписывает** текущие данные team4.

---

## Способ 1. Docker Compose (рекомендуется)

Контейнер `pb-team4`, каталог данных `/pb_data/team4`, volume `db_pb_teams`.

Из **корня репозитория**:

```bash
cd db
docker compose stop team4

DUMP="$(cd ../docs/pocketbase-dump && pwd)"

docker run --rm \
  -v db_pb_teams:/pb_data \
  -v "${DUMP}:/dump:ro" \
  alpine:3.20 \
  sh -c 'rm -rf /pb_data/team4/data.db /pb_data/team4/auxiliary.db /pb_data/team4/storage \
    /pb_data/team4/data.db-wal /pb_data/team4/data.db-shm \
    /pb_data/team4/auxiliary.db-wal /pb_data/team4/auxiliary.db-shm
    unzip -o /dump/team4-seed.zip -d /pb_data/team4'

docker compose start team4
```

Проверка: `http://127.0.0.1:8084/_/` — есть `Hotel`, `users`, `Booking` с тестовыми данными.

Если volume называется иначе: `docker volume ls | grep pb`.

---

## Способ 2. Админка PocketBase

1. Запустите team4.
2. Войдите: `http://127.0.0.1:8084/_/` → `team4@oat.ru` / `admin12345`.
3. Скопируйте zip в backups контейнера:

```bash
docker cp docs/pocketbase-dump/team4-seed.zip pb-team4:/pb_data/team4/backups/team4-seed.zip
```

4. Settings → Backups → восстановите `team4-seed.zip` (если пункт Restore есть в этой версии).

Если Restore в UI нет — используйте способ 1.

---

## Способ 3. Локальный `pocketbase` без Docker

```bash
mkdir -p pb_data
unzip -o docs/pocketbase-dump/team4-seed.zip -d pb_data
./pocketbase serve --http=127.0.0.1:8084 --dir=./pb_data
```

Или без zip:

```bash
mkdir -p pb_data
cp docs/pocketbase-dump/data.db pb_data/
cp docs/pocketbase-dump/auxiliary.db pb_data/
rm -rf pb_data/storage
cp -R docs/pocketbase-dump/storage pb_data/storage
./pocketbase serve --http=127.0.0.1:8084 --dir=./pb_data
```

В `.env` API: `PB_URL=http://127.0.0.1:8084`, `PB_ADMIN_EMAIL` / `PB_ADMIN_PASSWORD` как у team4.

---

## Как снять новый дамп

Файлы каталога данных:

```bash
docker exec pb-team4 sh -c 'cd /pb_data/team4 && tar -cf - data.db auxiliary.db storage' \
  | tar -xf - -C docs/pocketbase-dump
```

Zip из админки: Settings → Backups → New backup, затем:

```bash
docker cp pb-team4:/pb_data/team4/backups/<имя>.zip docs/pocketbase-dump/
```

Не копируйте в git файлы `*.db-wal` и `*.db-shm`.

---

## Замечания

- API Express к файлам дампа не привязан: важен работающий PocketBase на `PB_URL`.
- Пароль админа в учебном снимке тот же, что в `db/README.md`.
- Описание HTTP API для мобилки: [API.md](API.md).
