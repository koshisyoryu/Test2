// データベース操作モジュール
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'timeline.db');
let db = null;

/**
 * データベースを初期化して接続を確立
 * @returns {Promise<sqlite3.Database>}
 */
function initDatabase() {
    return new Promise((resolve, reject) => {
        db = new sqlite3.Database(dbPath, (err) => {
            if (err) {
                reject(err);
            } else {
                resolve(db);
            }
        });
    });
}

/**
 * すべての出来事を取得（日付順）
 * @returns {Promise<Array>}
 */
function getAllEvents() {
    return new Promise((resolve, reject) => {
        if (!db) {
            reject(new Error('データベースが初期化されていません'));
            return;
        }

        const query = 'SELECT * FROM events ORDER BY date ASC';
        
        db.all(query, [], (err, rows) => {
            if (err) {
                reject(err);
            } else {
                resolve(rows);
            }
        });
    });
}

/**
 * IDで特定の出来事を取得
 * @param {number} id - 出来事のID
 * @returns {Promise<Object|null>}
 */
function getEventById(id) {
    return new Promise((resolve, reject) => {
        if (!db) {
            reject(new Error('データベースが初期化されていません'));
            return;
        }

        const query = 'SELECT * FROM events WHERE id = ?';
        
        db.get(query, [id], (err, row) => {
            if (err) {
                reject(err);
            } else {
                resolve(row || null);
            }
        });
    });
}

/**
 * データベース接続を閉じる
 * @returns {Promise<void>}
 */
function closeDatabase() {
    return new Promise((resolve, reject) => {
        if (!db) {
            resolve();
            return;
        }

        db.close((err) => {
            if (err) {
                reject(err);
            } else {
                db = null;
                resolve();
            }
        });
    });
}

module.exports = {
    initDatabase,
    getAllEvents,
    getEventById,
    closeDatabase
};
