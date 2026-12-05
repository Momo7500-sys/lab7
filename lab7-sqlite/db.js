const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Подключение к файлу базы данных SQLite (создастся автоматически)
const dbPath = path.join(__dirname, 'subscriptions.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Ошибка подключения к БД:', err.message);
    } else {
        console.log('Успешное подключение к базе данных SQLite.');
    }
});

// Создание таблицы subscriptions при запуске, если она не существует
db.serialize(() => {
    db.run(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      plan_type TEXT NOT NULL,
      start_date TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      end_date TEXT DEFAULT NULL
    )
  `);
});

// READ: Получение всех подписок с фильтрацией по is_active и сортировкой по start_date DESC
function getAllSubscriptions(isActiveFilter) {
    return new Promise((resolve, reject) => {
        let sql = 'SELECT * FROM subscriptions';
        const params = [];

        if (isActiveFilter !== undefined) {
            sql += ' WHERE is_active = ?';
            params.push(isActiveFilter === 'true' ? 1 : 0);
        }

        sql += ' ORDER BY start_date DESC';

        db.all(sql, params, (err, rows) => {
            if (err) return reject(err);
            // Преобразуем 1/0 из SQLite обратно в логический тип true/false
            const formattedRows = rows.map(row => ({
                ...row,
                is_active: Boolean(row.is_active)
            }));
            resolve(formattedRows);
        });
    });
}

// CREATE: Добавление новой подписки
function createSubscription({ user_id, plan_type, start_date, is_active }) {
    return new Promise((resolve, reject) => {
        const activeVal = is_active !== undefined ? (is_active ? 1 : 0) : 1;
        const sql = `
      INSERT INTO subscriptions (user_id, plan_type, start_date, is_active)
      VALUES (?, ?, ?, ?)
    `;

        db.run(sql, [user_id, plan_type, start_date, activeVal], function(err) {
            if (err) return reject(err);
            resolve({
                id: this.lastID,
                user_id,
                plan_type,
                start_date,
                is_active: Boolean(activeVal),
                end_date: null
            });
        });
    });
}

// UPDATE: Обновление статуса is_active и установка end_date при деактивации
function updateSubscriptionStatus(id, is_active) {
    return new Promise((resolve, reject) => {
        const activeVal = is_active ? 1 : 0;
        // Если подписка деактивируется, ставим текущую дату ISO (аналог NOW()), иначе null
        const endDate = !is_active ? new Date().toISOString() : null;

        const sql = `
      UPDATE subscriptions
      SET is_active = ?, end_date = ?
      WHERE id = ?
    `;

        db.run(sql, [activeVal, endDate, id], function(err) {
            if (err) return reject(err);
            // this.changes показывает, сколько строк было изменено (0 если ID не найден)
            resolve(this.changes);
        });
    });
}

// DELETE: Удаление подписки по ID
function deleteSubscription(id) {
    return new Promise((resolve, reject) => {
        const sql = 'DELETE FROM subscriptions WHERE id = ?';
        db.run(sql, [id], function(err) {
            if (err) return reject(err);
            resolve(this.changes);
        });
    });
}

// Экспорт CRUD-функций для использования в Express
module.exports = {
    getAllSubscriptions,
    createSubscription,
    updateSubscriptionStatus,
    deleteSubscription
};
