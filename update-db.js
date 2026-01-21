// データベース更新スクリプト - 詳細画像テーブル追加
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'timeline.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('データベース接続エラー:', err.message);
        process.exit(1);
    }
    console.log('データベースに接続しました');
});

db.serialize(() => {
    // event_detailsテーブル作成
    db.run(`
        CREATE TABLE IF NOT EXISTS event_details (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_id INTEGER NOT NULL,
            image_path TEXT NOT NULL,
            description TEXT,
            display_order INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
        )
    `, (err) => {
        if (err) {
            console.error('テーブル作成エラー:', err.message);
            process.exit(1);
        }
        console.log('event_detailsテーブルを作成しました');
    });

    // サンプル詳細データ投入
    const sampleDetails = [
        // 大学入学の詳細（event_id: 2）
        [2, 'images/university-1.jpg', '入学式の様子', 1],
        [2, 'images/university-2.jpg', 'キャンパスの風景', 2],
        [2, 'images/university-3.jpg', '新入生歓迎会', 3],
        
        // 大学卒業の詳細（event_id: 3）
        [3, 'images/graduation-1.jpg', '卒業式当日', 1],
        [3, 'images/graduation-2.jpg', '友人たちと記念撮影', 2],
        [3, 'images/graduation-3.jpg', '卒業証書授与', 3],
        [3, 'images/graduation-4.jpg', '謝恩会の様子', 4],
        
        // 就職の詳細（event_id: 4）
        [4, 'images/company-1.jpg', '入社式', 1],
        [4, 'images/company-2.jpg', 'オフィスの様子', 2],
        [4, 'images/company-3.jpg', '初めての配属先', 3],
        [4, 'images/company-4.jpg', 'チームメンバーと', 4],
        [4, 'images/company-5.jpg', '研修の様子', 5]
    ];

    const stmt = db.prepare('INSERT INTO event_details (event_id, image_path, description, display_order) VALUES (?, ?, ?, ?)');
    
    sampleDetails.forEach((data) => {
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
            console.log('サンプル詳細データを投入しました');
        }
    });
});

db.close((err) => {
    if (err) {
        console.error('データベース切断エラー:', err.message);
    } else {
        console.log('データベース更新が完了しました');
    }
});
