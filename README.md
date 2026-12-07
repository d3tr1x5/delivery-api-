# Delivery REST API

REST API для системы управления заказами службы доставки. Проект разработан на Node.js с использованием Express, PostgreSQL и Prisma ORM.

## 1. Технологии

- Node.js
- Express.js
- PostgreSQL
- Prisma ORM
- JWT (JSON Web Token)
- bcryptjs

## 2. Функциональные возможности

- Регистрация и авторизация пользователей
- Аутентификация с помощью JWT
- Ролевая модель доступа (CUSTOMER, COURIER, ADMIN)
- Создание, просмотр, изменение и удаление заказов
- Назначение курьеров на заказы
- Изменение статусов доставки
- Сохранение истории изменения статусов
- Проверка прав доступа пользователей

## 3. Установка и запуск

### Клонирование репозитория

```bash
git clone https://github.com/d3tr1x5/delivery-api-.git
cd delivery-api-
```

### Установка зависимостей

```bash
npm install
```

### Настройка переменных окружения

Создайте файл `.env` в корне проекта на основе `.env.example`:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/delivery_db"
JWT_SECRET="YOUR_SECRET_KEY"
PORT=3000
```

Укажите свои параметры подключения к PostgreSQL и секретный ключ JWT.

### Подготовка базы данных

Создайте базу данных `delivery_db` в PostgreSQL и выполните миграции:

```bash
npx prisma migrate deploy
```

При необходимости сгенерируйте Prisma Client:

```bash
npx prisma generate
```

### Запуск сервера

```bash
npm run dev
```

После запуска API доступен по адресу:

`http://localhost:3000`

Проверка работоспособности:

```bash
curl http://localhost:3000/
```

Ожидаемый ответ:

```json
{
  "message": "Delivery REST API работает!"
}
```

## 4. Структура проекта

```text
delivery-api/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── seed.js
│   └── server.js
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## 5. Роли пользователей

| Роль | Возможности |
|---|---|
| CUSTOMER | Создание, просмотр, изменение и удаление собственных заказов |
| COURIER | Просмотр доступных ему заказов и изменение статусов назначенных заказов |
| ADMIN | Управление заказами и назначение курьеров |

## 6. API Endpoints

Все запросы к `/api/orders` требуют авторизации.

### Авторизация

| Метод | Endpoint | Описание |
|---|---|---|
| POST | `/api/auth/register` | Регистрация пользователя |
| POST | `/api/auth/login` | Авторизация пользователя |

### Работа с заказами

| Метод | Endpoint | Описание |
|---|---|---|
| POST | `/api/orders` | Создание заказа |
| GET | `/api/orders` | Получение списка заказов |
| GET | `/api/orders/:id` | Получение заказа по ID |
| PATCH | `/api/orders/:id` | Изменение заказа |
| DELETE | `/api/orders/:id` | Удаление заказа |
| PATCH | `/api/orders/:id/status` | Изменение статуса заказа |
| PATCH | `/api/orders/:id/assign` | Назначение курьера |

## 7. Практическое использование API

Для выполнения запросов используется `curl`. Сервер должен быть запущен в отдельном окне терминала.

### 7.1. Регистрация пользователя

```bash
curl -X POST http://localhost:3000/api/auth/register \
-H "Content-Type: application/json" \
-d '{
  "name": "Demo Customer",
  "email": "demo@gmail.com",
  "password": "Demo123!"
}'
```

### 7.2. Авторизация

```bash
curl -X POST http://localhost:3000/api/auth/login \
-H "Content-Type: application/json" \
-d '{
  "email": "demo@gmail.com",
  "password": "Demo123!"
}'
```

В ответе сервер возвращает JWT-токен. Сохраните его в переменную:

```bash
CUSTOMER_TOKEN='ВСТАВЬТЕ_JWT_ТОКЕН'
```

Для демонстрации административных и курьерских функций можно использовать тестовые учётные записи, созданные через seed:

**Администратор:**

```text
Email: admin@delivery.local
Password: Admin123!
```

**Курьер:**

```text
Email: courier@delivery.local
Password: Courier123!
```

Авторизуйтесь под каждой учётной записью через `/api/auth/login` и сохраните полученные токены:

```bash
ADMIN_TOKEN='ТОКЕН_АДМИНИСТРАТОРА'
COURIER_TOKEN='ТОКЕН_КУРЬЕРА'
```

### 7.3. Создание заказа (CREATE)

```bash
curl -X POST http://localhost:3000/api/orders \
-H "Content-Type: application/json" \
-H "Authorization: Bearer $CUSTOMER_TOKEN" \
-d '{
  "deliveryAddress": "Almaty, Abay 50",
  "totalPrice": 4500,
  "items": [
    {
      "productName": "Pizza",
      "quantity": 1,
      "price": 4500
    }
  ]
}'
```

В ответе будет созданный заказ. Запомните его `id`.

### 7.4. Получение списка заказов (READ)

```bash
curl http://localhost:3000/api/orders \
-H "Authorization: Bearer $CUSTOMER_TOKEN"
```

### 7.5. Получение заказа по ID (READ)

Вместо `ORDER_ID` укажите ID созданного заказа:

```bash
curl http://localhost:3000/api/orders/ORDER_ID \
-H "Authorization: Bearer $CUSTOMER_TOKEN"
```

### 7.6. Изменение заказа (UPDATE)

```bash
curl -X PATCH http://localhost:3000/api/orders/ORDER_ID \
-H "Content-Type: application/json" \
-H "Authorization: Bearer $CUSTOMER_TOKEN" \
-d '{
  "deliveryAddress": "Almaty, Dostyk 100"
}'
```

### 7.7. Удаление заказа (DELETE)

Удалить можно заказ, который соответствует условиям удаления, например заказ в статусе `CREATED`:

```bash
curl -X DELETE http://localhost:3000/api/orders/ORDER_ID \
-H "Authorization: Bearer $CUSTOMER_TOKEN"
```

## 8. Назначение курьера

Назначение курьера выполняется администратором.

В примере используется ID курьера `3`. Если в вашей базе данных другой ID, замените его.

```bash
curl -X PATCH http://localhost:3000/api/orders/ORDER_ID/assign \
-H "Content-Type: application/json" \
-H "Authorization: Bearer $ADMIN_TOKEN" \
-d '{
  "courierId": 3
}'
```

Ожидаемый результат — сообщение об успешном назначении курьера.

## 9. Проверка разграничения прав доступа

Попробуйте назначить курьера от имени обычного пользователя:

```bash
curl -X PATCH http://localhost:3000/api/orders/ORDER_ID/assign \
-H "Content-Type: application/json" \
-H "Authorization: Bearer $CUSTOMER_TOKEN" \
-d '{"courierId":3}'
```

Ожидаемый ответ:

```json
{
  "message": "Недостаточно прав"
}
```

Проверка запроса без токена:

```bash
curl http://localhost:3000/api/orders
```

Ожидаемый результат:

```json
{
  "message": "Требуется авторизация"
}
```

Таким образом проверяются ответы `403 Forbidden` и `401 Unauthorized`.

## 10. Жизненный цикл доставки

После назначения курьера он может изменять статус своего заказа.

Последовательность статусов:

| Этап доставки | Статус |
|---|---|
| Заказ создан | CREATED |
| Подтверждён | CONFIRMED |
| Готовится | PREPARING |
| Забран курьером | PICKED_UP |
| Находится в пути | DELIVERING |
| Доставлен | DELIVERED |

Пример изменения статуса:

```bash
curl -X PATCH http://localhost:3000/api/orders/ORDER_ID/status \
-H "Content-Type: application/json" \
-H "Authorization: Bearer $COURIER_TOKEN" \
-d '{"status":"CONFIRMED"}'
```

Для дальнейшего изменения статуса повторите запрос, меняя значение `status`:

```json
{"status":"PREPARING"}
```

```json
{"status":"PICKED_UP"}
```

```json
{"status":"DELIVERING"}
```

```json
{"status":"DELIVERED"}
```

Каждый следующий статус должен соответствовать допустимому переходу заказа.

## 11. История изменения статусов

Каждое изменение статуса сохраняется в таблице `OrderStatusHistory`.

Для просмотра истории подключитесь к PostgreSQL:

```bash
psql -U postgres -h localhost -d delivery_db
```

Просмотр таблиц:

```sql
\dt
```

Просмотр пользователей:

```sql
SELECT id, name, email, role FROM "User";
```

Просмотр заказов:

```sql
SELECT * FROM "Order";
```

Просмотр позиций заказов:

```sql
SELECT * FROM "OrderItem";
```

Просмотр истории статусов конкретного заказа:

```sql
SELECT
    "orderId",
    status,
    comment,
    "changedAt"
FROM "OrderStatusHistory"
WHERE "orderId" = 2
ORDER BY "changedAt";
```

Для просмотра истории другого заказа замените `2` на нужный ID.

Выход из PostgreSQL:

```sql
\q
```

## 12. Коды ответов HTTP

| Код | Значение |
|---|---|
| 200 | Запрос успешно выполнен |
| 201 | Ресурс успешно создан |
| 400 | Некорректный запрос |
| 401 | Требуется авторизация |
| 403 | Недостаточно прав |
| 404 | Ресурс не найден |
| 500 | Внутренняя ошибка сервера |

---

## Автор проекта

**Delivery REST API** — учебный проект по разработке REST API для системы управления заказами службы доставки.

GitHub: https://github.com/d3tr1x5/delivery-api-
