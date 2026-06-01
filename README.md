# Workout Tracker API

Практична робота 5, частина 1: проєктування та реалізація RESTful API з OpenAPI 3.0 специфікацією.

Обраний варіант: **Варіант 4 — Workout Tracker API**.

## Можливості API

- створення, перегляд, оновлення та видалення тренувань;
- додавання вправ до тренування;
- перегляд каталогу вправ;
- перегляд статистики за період;
- пагінація списку тренувань;
- валідація вхідних даних;
- стандартний формат помилок;
- Swagger UI документація.

## Запуск проєкту

```bash
npm install
npm start
```

Сервер запускається за адресою:

```text
http://localhost:3000
```

Swagger UI:

```text
http://localhost:3000/api-docs
```

## Основні ендпоінти

| Метод | URL | Опис |
|---|---|---|
| GET | `/workouts` | список тренувань |
| POST | `/workouts` | створити тренування |
| GET | `/workouts/:id` | отримати тренування за id |
| PUT | `/workouts/:id` | оновити тренування |
| DELETE | `/workouts/:id` | видалити тренування |
| POST | `/workouts/:id/exercises` | додати вправу |
| GET | `/exercises` | каталог вправ |
| GET | `/stats/summary?period=week` | статистика |

## Приклади curl

### 1. Отримати список тренувань

```bash
curl http://localhost:3000/workouts
```

### 2. Отримати список з пагінацією

```bash
curl "http://localhost:3000/workouts?page=1&limit=2"
```

### 3. Створити тренування

```bash
curl -X POST http://localhost:3000/workouts ^
-H "Content-Type: application/json" ^
-d "{\"date\":\"2026-06-05\",\"duration\":40,\"type\":\"strength\",\"notes\":\"Leg day\",\"exercises\":[{\"exerciseId\":4,\"sets\":4,\"reps\":12,\"weight\":20}]}"
```

Для Git Bash / macOS / Linux:

```bash
curl -X POST http://localhost:3000/workouts \
-H "Content-Type: application/json" \
-d '{"date":"2026-06-05","duration":40,"type":"strength","notes":"Leg day","exercises":[{"exerciseId":4,"sets":4,"reps":12,"weight":20}]}'
```

### 4. Отримати тренування за id

```bash
curl http://localhost:3000/workouts/1
```

### 5. Оновити тренування

```bash
curl -X PUT http://localhost:3000/workouts/1 ^
-H "Content-Type: application/json" ^
-d "{\"duration\":60,\"notes\":\"Updated workout\"}"
```

### 6. Додати вправу до тренування

```bash
curl -X POST http://localhost:3000/workouts/1/exercises ^
-H "Content-Type: application/json" ^
-d "{\"exerciseId\":3,\"sets\":3,\"reps\":1,\"weight\":0}"
```

### 7. Переглянути каталог вправ

```bash
curl http://localhost:3000/exercises
```

### 8. Переглянути статистику

```bash
curl "http://localhost:3000/stats/summary?period=week"
```

### 9. Приклад помилки 404

```bash
curl http://localhost:3000/workouts/999
```

Відповідь:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Workout not found"
  }
}
```

### 10. Приклад помилки валідації

```bash
curl -X POST http://localhost:3000/workouts ^
-H "Content-Type: application/json" ^
-d "{\"date\":\"bad-date\",\"duration\":-5,\"type\":\"wrong\"}"
```

## Структура відповіді

Список:

```json
{
  "data": [],
  "meta": {
    "total": 100,
    "page": 1,
    "limit": 20,
    "totalPages": 5
  }
}
```

Один ресурс:

```json
{
  "data": {
    "id": 1
  }
}
```

Помилка:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Resource not found"
  }
}
```
