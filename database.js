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

        const query = 'SELECT * FROM events ORDER BY CAST(replace(SUBSTRING(date, 1, 4),"-","") as INTEGER) ASC, title';
        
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
 * イベントの詳細画像を取得
 * @param {number} eventId - イベントのID
 * @returns {Promise<Array>}
 */
function getEventDetails(eventId) {
    return new Promise((resolve, reject) => {
        if (!db) {
            reject(new Error('データベースが初期化されていません'));
            return;
        }

        const query = 'SELECT * FROM event_details WHERE event_id = ? ORDER BY display_order ASC';
        
        db.all(query, [eventId], (err, rows) => {
            if (err) {
                reject(err);
            } else {
                resolve(rows || []);
            }
        });
    });
}

/**
 * 既存のイベントをすべて削除
 * @returns {Promise<void>}
 */
function clearAllEvents() {
    return new Promise((resolve, reject) => {
        if (!db) {
            reject(new Error('データベースが初期化されていません'));
            return;
        }

        db.serialize(() => {
            db.run('DELETE FROM event_details', (err) => {
                if (err) {
                    reject(err);
                    return;
                }
            });
            
            db.run('DELETE FROM events', (err) => {
                if (err) {
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    });
}

/**
 * イベントを追加
 * @param {Object} event - イベントオブジェクト
 * @returns {Promise<number>} 挿入されたイベントのID
 */
function insertEvent(event) {
    return new Promise((resolve, reject) => {
        if (!db) {
            reject(new Error('データベースが初期化されていません'));
            return;
        }

        const query = 'INSERT INTO events (date, title, description, image_path, category, source, wikipedia_url) VALUES (?, ?, ?, ?, ?, ?, ?)';
        
        db.run(query, [
            event.date, 
            event.title, 
            event.description, 
            event.image_path || null, 
            event.category || null,
            event.source || 'sample',
            event.wikipedia_url || null
        ], function(err) {
            if (err) {
                reject(err);
            } else {
                resolve(this.lastID);
            }
        });
    });
}

/**
 * イベントを更新
 * @param {number} id - イベントID
 * @param {Object} event - 更新するイベントオブジェクト
 * @returns {Promise<void>}
 */
function updateEvent(id, event) {
    return new Promise((resolve, reject) => {
        if (!db) {
            reject(new Error('データベースが初期化されていません'));
            return;
        }

        const query = 'UPDATE events SET date = ?, title = ?, description = ?, image_path = ?, category = ?, source = ?, wikipedia_url = ? WHERE id = ?';
        
        db.run(query, [
            event.date, 
            event.title, 
            event.description, 
            event.image_path || null, 
            event.category || null,
            event.source || 'sample',
            event.wikipedia_url || null,
            id
        ], function(err) {
            if (err) {
                reject(err);
            } else {
                resolve();
            }
        });
    });
}

/**
 * 指定されたソースのイベントを削除
 * @param {string} source - データソース ('wikipedia' or 'sample')
 * @returns {Promise<void>}
 */
function deleteEventsBySource(source) {
    return new Promise((resolve, reject) => {
        if (!db) {
            reject(new Error('データベースが初期化されていません'));
            return;
        }

        const query = 'DELETE FROM events WHERE source = ?';
        
        db.run(query, [source], function(err) {
            if (err) {
                reject(err);
            } else {
                resolve();
            }
        });
    });
}

/**
 * イベント詳細を追加
 * @param {number} eventId - イベントID
 * @param {Object} detail - 詳細オブジェクト
 * @returns {Promise<number>} 挿入された詳細のID
 */
function insertEventDetail(eventId, detail) {
    return new Promise((resolve, reject) => {
        if (!db) {
            reject(new Error('データベースが初期化されていません'));
            return;
        }

        const query = 'INSERT INTO event_details (event_id, image_path, description, display_order) VALUES (?, ?, ?, ?)';
        
        db.run(query, [eventId, detail.image_path, detail.description || null, detail.display_order], function(err) {
            if (err) {
                reject(err);
            } else {
                resolve(this.lastID);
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
    getEventDetails,
    clearAllEvents,
    insertEvent,
    updateEvent,
    deleteEventsBySource,
    insertEventDetail,
    closeDatabase
};
