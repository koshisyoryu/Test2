// データベース確認スクリプト
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'timeline.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('データベース接続エラー:', err.message);
        process.exit(1);
    }
    console.log('データベースに接続しました\n');
});

db.all('SELECT * FROM events ORDER BY id', [], (err, rows) => {
    if (err) {
        console.error('クエリエラー:', err.message);
        process.exit(1);
    }
    
    console.log(`=== eventsテーブル (${rows.length}件) ===`);
    rows.forEach(row => {
        console.log(`ID: ${row.id}`);
        console.log(`日付: ${row.date}`);
        console.log(`タイトル: ${row.title}`);
        console.log(`説明: ${row.description}`);
        console.log(`カテゴリ: ${row.category}`);
        console.log(`ソース: ${row.source || 'N/A'}`);
        console.log(`Wikipedia URL: ${row.wikipedia_url || 'N/A'}`);
        console.log('---');
    });
    
    db.close();
});
