// Expressサーバー
const express = require('express');
const path = require('path');
const { initDatabase, getAllEvents, getEventById } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// データベース初期化
initDatabase()
    .then(() => {
        console.log('データベースに接続しました');
    })
    .catch((err) => {
        console.error('データベース接続エラー:', err.message);
        process.exit(1);
    });

// 静的ファイル配信
app.use(express.static(path.join(__dirname, 'public')));

// JSONパース
app.use(express.json());

// GET /api/events - すべての出来事を取得
app.get('/api/events', async (req, res, next) => {
    try {
        const events = await getAllEvents();
        res.json(events);
    } catch (err) {
        next(err);
    }
});

// GET /api/events/:id - 特定の出来事を取得
app.get('/api/events/:id', async (req, res, next) => {
    try {
        const id = parseInt(req.params.id, 10);
        
        if (isNaN(id)) {
            return res.status(400).json({ error: '無効なIDです' });
        }

        const event = await getEventById(id);
        
        if (!event) {
            return res.status(404).json({ error: '出来事が見つかりません' });
        }

        res.json(event);
    } catch (err) {
        next(err);
    }
});

// エラーハンドリングミドルウェア
app.use((err, req, res, next) => {
    console.error('エラー:', err.message);
    res.status(500).json({ error: 'サーバーエラーが発生しました' });
});

// サーバー起動
app.listen(PORT, () => {
    console.log(`サーバーが起動しました: http://localhost:${PORT}`);
});

module.exports = app;
