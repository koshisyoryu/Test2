# 個人遍歴年表アプリケーション - 設計書

## 1. アーキテクチャ概要

### 1.1 システム構成
```
┌─────────────────┐
│   ブラウザ      │
│  (HTML/CSS/JS)  │
└────────┬────────┘
         │ HTTP
         ↓
┌─────────────────┐
│  Node.js Server │
│    (Express)    │
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│  SQLite DB      │
│  (timeline.db)  │
└─────────────────┘
```

### 1.2 ディレクトリ構造
```
personal-timeline/
├── server.js           # Node.jsサーバー
├── database.js         # データベース操作
├── timeline.db         # SQLiteデータベース
├── init-db.js          # データベース初期化スクリプト
├── public/
│   ├── index.html      # メインHTML
│   ├── css/
│   │   └── style.css   # スタイルシート
│   ├── js/
│   │   └── app.js      # フロントエンドJavaScript
│   └── images/         # 画像ファイル
├── package.json
└── README.md
```

## 2. データベース設計

### 2.1 テーブル定義

#### eventsテーブル
```sql
CREATE TABLE events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    image_path TEXT,
    category TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 2.2 サンプルデータ
```sql
INSERT INTO events (date, title, description, image_path, category) VALUES
('1990-04', '誕生', '東京都で生まれる', NULL, '人生'),
('2009-04', '大学入学', 'XX大学工学部に入学', 'images/university.jpg', '教育'),
('2013-03', '大学卒業', '学士号を取得', 'images/graduation.jpg', '教育'),
('2013-04', '就職', 'YY株式会社に入社', 'images/company.jpg', 'キャリア');
```

## 3. バックエンド設計

### 3.1 APIエンドポイント

#### GET /api/events
- 説明: すべての出来事を取得
- レスポンス: JSON配列
```json
[
  {
    "id": 1,
    "date": "1990-04",
    "title": "誕生",
    "description": "東京都で生まれる",
    "image_path": null,
    "category": "人生"
  }
]
```

#### GET /api/events/:id
- 説明: 特定の出来事を取得
- パラメータ: id（整数）
- レスポンス: JSON オブジェクト

### 3.2 データベースモジュール (database.js)

主要な関数：
- `initDatabase()`: データベース初期化
- `getAllEvents()`: すべての出来事を取得
- `getEventById(id)`: IDで出来事を取得
- `closeDatabase()`: データベース接続を閉じる

## 4. フロントエンド設計

### 4.1 HTML構造 (index.html)

```html
<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>個人遍歴年表</title>
    <link rel="stylesheet" href="css/style.css">
</head>
<body>
    <header>
        <h1>個人遍歴年表</h1>
    </header>
    <main>
        <div id="timeline-container"></div>
    </main>
    <div id="image-modal" class="modal">
        <span class="close">&times;</span>
        <img class="modal-content" id="modal-image">
    </div>
    <script src="js/app.js"></script>
</body>
</html>
```

### 4.2 JavaScript設計 (app.js)

主要な関数：
- `fetchEvents()`: APIから出来事を取得
- `renderTimeline(events)`: タイムラインをレンダリング
- `createEventElement(event)`: 出来事要素を作成
- `openImageModal(imagePath)`: 画像モーダルを開く
- `closeImageModal()`: 画像モーダルを閉じる

### 4.3 CSS設計 (style.css)

主要なスタイル：
- タイムライン縦線
- 出来事カード
- 画像表示
- レスポンシブデザイン
- モーダルウィンドウ

## 5. 正確性プロパティ

### 5.1 データ整合性
**プロパティ 1.1**: データベースから取得したすべての出来事は有効な日付フォーマット（YYYY-MM）を持つ
- テスト方法: 取得した各出来事の日付が正規表現 `/^\d{4}-\d{2}$/` にマッチすることを確認

**プロパティ 1.2**: すべての出来事は一意のIDを持つ
- テスト方法: 取得した出来事のIDに重複がないことを確認

### 5.2 表示順序
**プロパティ 2.1**: 出来事は日付順（昇順または降順）に表示される
- テスト方法: 連続する出来事の日付を比較し、順序が保たれていることを確認

### 5.3 画像処理
**プロパティ 3.1**: 画像パスが存在する場合、img要素が生成される
- テスト方法: image_pathがnullでない出来事に対してimg要素が存在することを確認

**プロパティ 3.2**: 画像パスがnullの場合、エラーが発生しない
- テスト方法: image_pathがnullの出来事を正常に表示できることを確認

### 5.4 API応答
**プロパティ 4.1**: /api/eventsエンドポイントは常に配列を返す
- テスト方法: レスポンスがArray.isArray()でtrueを返すことを確認

## 6. テスト戦略

### 6.1 ユニットテスト
- データベース操作関数のテスト
- フロントエンド関数のテスト（DOM操作を除く）

### 6.2 プロパティベーステスト
- fast-check（JavaScript用PBTライブラリ）を使用
- 上記の正確性プロパティを検証

### 6.3 統合テスト
- APIエンドポイントのテスト
- データベースとの連携テスト

### 6.4 E2Eテスト（オプション）
- ブラウザでの表示確認
- 画像モーダルの動作確認

## 7. 実装の考慮事項

### 7.1 セキュリティ
- SQLインジェクション対策（パラメータ化クエリ使用）
- XSS対策（ユーザー入力のエスケープ）

### 7.2 パフォーマンス
- 画像の遅延読み込み（Intersection Observer API使用）
- データベースクエリの最適化

### 7.3 エラーハンドリング
- データベース接続エラー
- 画像読み込みエラー
- API通信エラー

### 7.4 アクセシビリティ
- セマンティックHTML使用
- 適切なalt属性
- キーボード操作対応

## 8. 使用技術とライブラリ

### 8.1 必須
- Node.js (v14以上)
- Express.js (v4.x)
- sqlite3 (v5.x)

### 8.2 開発・テスト
- fast-check (プロパティベーステスト)
- Jest または Mocha (ユニットテスト)

## 9. デプロイメント

### 9.1 ローカル実行
```bash
npm install
node init-db.js  # 初回のみ
node server.js
```

### 9.2 環境変数
- PORT: サーバーポート（デフォルト: 3000）
- DB_PATH: データベースファイルパス（デフォルト: ./timeline.db）

## 10. 今後の改善案

- データベース管理用のWeb UI追加
- 出来事の検索・フィルタリング機能
- データのバックアップ・リストア機能
- 複数ユーザー対応
- 認証機能の追加
