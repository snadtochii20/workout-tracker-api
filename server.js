const express = require('express');
const cors = require('cors');
const fs = require('fs');
const yaml = require('js-yaml');
const swaggerUi = require('swagger-ui-express');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Swagger UI
const openApiDocument = yaml.load(fs.readFileSync('./openapi.yaml', 'utf8'));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

// In-memory database
let exercises = [
  { id: 1, name: 'Push-ups', muscleGroup: 'chest', caloriesPerMinute: 8 },
  { id: 2, name: 'Running', muscleGroup: 'legs', caloriesPerMinute: 12 },
  { id: 3, name: 'Plank', muscleGroup: 'core', caloriesPerMinute: 5 },
  { id: 4, name: 'Squats', muscleGroup: 'legs', caloriesPerMinute: 9 }
];

let workouts = [
  {
    id: 1,
    date: '2026-06-01',
    duration: 45,
    type: 'strength',
    notes: 'Chest workout',
    exercises: [
      { exerciseId: 1, sets: 4, reps: 15, weight: 0 }
    ]
  },
  {
    id: 2,
    date: '2026-06-02',
    duration: 30,
    type: 'cardio',
    notes: 'Morning run',
    exercises: [
      { exerciseId: 2, sets: 1, reps: 1, weight: 0 }
    ]
  }
];

let nextWorkoutId = 3;

function success(data, meta = undefined) {
  const response = { data };
  if (meta) response.meta = meta;
  return response;
}

function errorResponse(res, status, code, message) {
  return res.status(status).json({
    error: { code, message }
  });
}

function validateWorkout(body, partial = false) {
  const errors = [];

  if (!partial || body.date !== undefined) {
    if (!body.date || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
      errors.push('date must be in YYYY-MM-DD format');
    }
  }

  if (!partial || body.duration !== undefined) {
    if (!Number.isInteger(body.duration) || body.duration <= 0) {
      errors.push('duration must be a positive integer');
    }
  }

  if (!partial || body.type !== undefined) {
    const allowedTypes = ['strength', 'cardio', 'yoga', 'hiit'];
    if (!allowedTypes.includes(body.type)) {
      errors.push('type must be one of: strength, cardio, yoga, hiit');
    }
  }

  if (body.exercises !== undefined) {
    if (!Array.isArray(body.exercises)) {
      errors.push('exercises must be an array');
    } else {
      body.exercises.forEach((item, index) => {
        const exerciseExists = exercises.some(e => e.id === item.exerciseId);
        if (!Number.isInteger(item.exerciseId) || !exerciseExists) {
          errors.push(`exercises[${index}].exerciseId must exist in exercise catalog`);
        }
        if (!Number.isInteger(item.sets) || item.sets < 1) {
          errors.push(`exercises[${index}].sets must be a positive integer`);
        }
        if (!Number.isInteger(item.reps) || item.reps < 1) {
          errors.push(`exercises[${index}].reps must be a positive integer`);
        }
        if (item.weight !== undefined && (typeof item.weight !== 'number' || item.weight < 0)) {
          errors.push(`exercises[${index}].weight must be a non-negative number`);
        }
      });
    }
  }

  return errors;
}

function paginate(items, page, limit) {
  const start = (page - 1) * limit;
  const data = items.slice(start, start + limit);
  return {
    data,
    meta: {
      total: items.length,
      page,
      limit,
      totalPages: Math.ceil(items.length / limit)
    }
  };
}

app.get('/', (req, res) => {
  res.json(success({
    message: 'Workout Tracker API is running',
    docs: `http://localhost:${PORT}/api-docs`
  }));
});

// GET /workouts — list with pagination and filters
app.get('/workouts', (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.max(parseInt(req.query.limit) || 20, 1);
  const type = req.query.type;

  let filtered = workouts;
  if (type) {
    filtered = filtered.filter(w => w.type === type);
  }

  const result = paginate(filtered, page, limit);
  res.json(success(result.data, result.meta));
});

// POST /workouts — create workout
app.post('/workouts', (req, res) => {
  const errors = validateWorkout(req.body);
  if (errors.length) {
    return errorResponse(res, 400, 'VALIDATION_ERROR', errors.join('; '));
  }

  const workout = {
    id: nextWorkoutId++,
    date: req.body.date,
    duration: req.body.duration,
    type: req.body.type,
    notes: req.body.notes || '',
    exercises: req.body.exercises || []
  };

  workouts.push(workout);
  res.status(201).json(success(workout));
});

// GET /workouts/:id — details
app.get('/workouts/:id', (req, res) => {
  const id = Number(req.params.id);
  const workout = workouts.find(w => w.id === id);

  if (!workout) {
    return errorResponse(res, 404, 'NOT_FOUND', 'Workout not found');
  }

  res.json(success(workout));
});

// PUT /workouts/:id — update
app.put('/workouts/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = workouts.findIndex(w => w.id === id);

  if (index === -1) {
    return errorResponse(res, 404, 'NOT_FOUND', 'Workout not found');
  }

  const errors = validateWorkout(req.body, true);
  if (errors.length) {
    return errorResponse(res, 400, 'VALIDATION_ERROR', errors.join('; '));
  }

  workouts[index] = {
    ...workouts[index],
    ...req.body,
    id
  };

  res.json(success(workouts[index]));
});

// DELETE /workouts/:id — delete
app.delete('/workouts/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = workouts.findIndex(w => w.id === id);

  if (index === -1) {
    return errorResponse(res, 404, 'NOT_FOUND', 'Workout not found');
  }

  workouts.splice(index, 1);
  res.status(204).send();
});

// POST /workouts/:id/exercises — add exercise to workout
app.post('/workouts/:id/exercises', (req, res) => {
  const id = Number(req.params.id);
  const workout = workouts.find(w => w.id === id);

  if (!workout) {
    return errorResponse(res, 404, 'NOT_FOUND', 'Workout not found');
  }

  const item = req.body;
  const exerciseExists = exercises.some(e => e.id === item.exerciseId);

  if (!exerciseExists || !Number.isInteger(item.sets) || item.sets < 1 || !Number.isInteger(item.reps) || item.reps < 1) {
    return errorResponse(res, 400, 'VALIDATION_ERROR', 'exerciseId, sets and reps are required and must be valid');
  }

  const newItem = {
    exerciseId: item.exerciseId,
    sets: item.sets,
    reps: item.reps,
    weight: item.weight || 0
  };

  workout.exercises.push(newItem);
  res.status(201).json(success(newItem));
});

// GET /exercises — catalog
app.get('/exercises', (req, res) => {
  res.json(success(exercises));
});

// GET /stats/summary?period=week — statistics
app.get('/stats/summary', (req, res) => {
  const period = req.query.period || 'week';
  const totalWorkouts = workouts.length;
  const totalTime = workouts.reduce((sum, w) => sum + w.duration, 0);
  const totalExercises = workouts.reduce((sum, w) => sum + w.exercises.length, 0);

  let calories = 0;
  workouts.forEach(workout => {
    workout.exercises.forEach(item => {
      const exercise = exercises.find(e => e.id === item.exerciseId);
      if (exercise) calories += exercise.caloriesPerMinute * workout.duration;
    });
  });

  res.json(success({
    period,
    totalWorkouts,
    totalTime,
    totalExercises,
    calories
  }));
});

// 404 handler
app.use((req, res) => {
  errorResponse(res, 404, 'NOT_FOUND', 'Route not found');
});

app.listen(PORT, () => {
  console.log(`Server started: http://localhost:${PORT}`);
  console.log(`Swagger UI: http://localhost:${PORT}/api-docs`);
});
