// データベース初期化スクリプト
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'timeline.db');

// データベース接続
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('データベース接続エラー:', err.message);
        process.exit(1);
    }
    console.log('データベースに接続しました');
});

// テーブル作成とサンプルデータ投入
db.serialize(() => {
    // 既存のテーブルを削除（初期化）
    db.run('DROP TABLE IF EXISTS events', (err) => {
        if (err) {
            console.error('テーブル削除エラー:', err.message);
        }
    });

    // eventsテーブル作成
    db.run(`
        CREATE TABLE events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT,
            image_path TEXT,
            category TEXT,
            source TEXT DEFAULT 'sample',
            wikipedia_url TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err) {
            console.error('テーブル作成エラー:', err.message);
            process.exit(1);
        }
        console.log('eventsテーブルを作成しました');
    });

    // サンプルデータ投入
    const sampleData = [
        ['1990-04', '誕生', '東京都で生まれる', null, '人生'],
        ['2009-04', '大学入学', 'XX大学工学部に入学', 'images/university.jpg', '教育'],
        ['2013-03', '大学卒業', '学士号を取得', 'images/graduation.jpg', '教育'],
        ['2013-04', '就職', 'YY株式会社に入社', 'images/company.jpg', 'キャリア']
    ];

    const stmt = db.prepare('INSERT INTO events (date, title, description, image_path, category) VALUES (?, ?, ?, ?, ?)');
    
    sampleData.forEach((data) => {
        stmt.run(data, (err) => {
            if (err) {
                console.error('データ挿入エラー:', err.message);
            }
        });
    });

    stmt.finalize((err) => {
        if (err) {
            console.error('ステートメント終了エラー:', err.message);
        } else {
            console.log('サンプルデータを投入しました');
        }
    });
});

// データベース接続を閉じる
db.close((err) => {
    if (err) {
        console.error('データベース切断エラー:', err.message);
    } else {
        console.log('データベース初期化が完了しました');
    }
});
