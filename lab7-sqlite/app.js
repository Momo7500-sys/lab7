const express = require('express');
const db = require('./db');

const app = express();
const PORT = 3000;

// Middleware для чтения JSON в теле POST и PUT запросов
app.use(express.json());

// Вспомогательная функция проверки корректности даты
function isValidDate(dateString) {
    if (!dateString || typeof dateString !== 'string') return false;
    const date = new Date(dateString);
    return !isNaN(date.getTime());
}

// GET /api/subscriptions — получение списка подписок
app.get('/api/subscriptions', async(req, res) => {
    try {
        const { is_active } = req.query;

        // Проверка параметра фильтрации, если он передан
        if (is_active !== undefined && is_active !== 'true' && is_active !== 'false') {
            return res.status(400).json({ error: "Параметр is_active должен быть true или false" });
        }

        const subscriptions = await db.getAllSubscriptions(is_active);
        res.json(subscriptions);
    } catch (err) {
        res.status(500).json({ error: "Ошибка сервера при получении данных" });
    }
});

// POST /api/subscriptions — создание новой подписки
app.post('/api/subscriptions', async(req, res) => {
    try {
        const { user_id, plan_type, start_date, is_active } = req.body;

        // Валидация обязательных полей и формата даты
        if (!user_id || !plan_type) {
            return res.status(400).json({ error: "Поля user_id и plan_type обязательны" });
        }
        if (!isValidDate(start_date)) {
            return res.status(400).json({ error: "Неверный формат даты start_date" });
        }

        const newSub = await db.createSubscription({ user_id, plan_type, start_date, is_active });
        res.status(201).json(newSub);
    } catch (err) {
        res.status(500).json({ error: "Ошибка сервера при создании подписки" });
    }
});

// PUT /api/subscriptions/:id — обновление статуса активности (is_active)
app.put('/api/subscriptions/:id', async(req, res) => {
    try {
        const id = Number(req.params.id);
        const { is_active } = req.body;

        if (typeof is_active !== 'boolean') {
            return res.status(400).json({ error: "Поле is_active должно быть логического типа (true/false)" });
        }

        const changes = await db.updateSubscriptionStatus(id, is_active);
        if (changes === 0) {
            return res.status(404).json({ error: "Подписка с указанным ID не найдена" });
        }

        res.json({ message: "Статус подписки обновлён", id, is_active });
    } catch (err) {
        res.status(500).json({ error: "Ошибка сервера при обновлении подписки" });
    }
});

// DELETE /api/subscriptions/:id — удаление подписки
app.delete('/api/subscriptions/:id', async(req, res) => {
    try {
        const id = Number(req.params.id);
        const changes = await db.deleteSubscription(id);

        if (changes === 0) {
            return res.status(404).json({ error: "Подписка с указанным ID не найдена" });
        }

        res.json({ message: "Подписка успешно удалена", id });
    } catch (err) {
        res.status(500).json({ error: "Ошибка сервера при удалении подписки" });
    }
});

app.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
});
