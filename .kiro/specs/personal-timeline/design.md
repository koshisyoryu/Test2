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
┌─────────────────┐    ┌─────────────────┐
│  SQLite DB      │    │  Wikipedia API  │
│  (timeline.db)  │    │   (REST API)    │
└─────────────────┘    └─────────────────┘
```

### 1.2 ディレクトリ構造
```
personal-timeline/
├── server.js           # Node.jsサーバー
├── database.js         # データベース操作
├── wikipedia.js        # Wikipedia API連携モジュール
├── timeline.db         # SQLiteデータベース
├── init-db.js          # データベース初期化スクリプト
├── update-db.js        # データベース更新スクリプト
├── public/
│   ├── index.html      # メインHTML
│   ├── detail.html     # 詳細ページHTML
│   ├── css/
│   │   ├── style.css   # メインスタイルシート
│   │   └── detail.css  # 詳細ページスタイルシート
│   ├── js/
│   │   ├── app.js      # メインJavaScript
│   │   └── detail.js   # 詳細ページJavaScript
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
    source TEXT DEFAULT 'sample',  -- 'wikipedia' or 'sample'
    wikipedia_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### event_detailsテーブル
```sql
CREATE TABLE event_details (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL,
    image_path TEXT NOT NULL,
    description TEXT,
    display_order INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);
```

### 2.2 サンプルデータ

#### eventsテーブル
```sql
INSERT INTO events (date, title, description, image_path, category) VALUES
('1990-04', '誕生', '東京都で生まれる', NULL, '人生'),
('2009-04', '大学入学', 'XX大学工学部に入学', 'images/university.jpg', '教育'),
('2013-03', '大学卒業', '学士号を取得', 'images/graduation.jpg', '教育'),
('2013-04', '就職', 'YY株式会社に入社', 'images/company.jpg', 'キャリア');
```

#### event_detailsテーブル
```sql
INSERT INTO event_details (event_id, image_path, description, display_order) VALUES
-- 大学入学の詳細
(2, 'images/university-1.jpg', '入学式の様子', 1),
(2, 'images/university-2.jpg', 'キャンパスの風景', 2),
(2, 'images/university-3.jpg', '新入生歓迎会', 3),
-- 大学卒業の詳細
(3, 'images/graduation-1.jpg', '卒業式当日', 1),
(3, 'images/graduation-2.jpg', '友人たちと記念撮影', 2),
(3, 'images/graduation-3.jpg', '卒業証書授与', 3),
(3, 'images/graduation-4.jpg', '謝恩会の様子', 4),
-- 就職の詳細
(4, 'images/company-1.jpg', '入社式', 1),
(4, 'images/company-2.jpg', 'オフィスの様子', 2),
(4, 'images/company-3.jpg', '初めての配属先', 3),
(4, 'images/company-4.jpg', 'チームメンバーと', 4),
(4, 'images/company-5.jpg', '研修の様子', 5);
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
    "category": "人生",
    "source": "sample",
    "wikipedia_url": null
  }
]
```

#### GET /api/events/:id
- 説明: 特定の出来事を取得
- パラメータ: id（整数）
- レスポンス: JSON オブジェクト

#### GET /api/events/:id/details
- 説明: 特定の出来事の詳細画像を取得
- パラメータ: id（整数）
- レスポンス: JSON配列
```json
[
  {
    "id": 1,
    "event_id": 2,
    "image_path": "images/university-1.jpg",
    "description": "入学式の様子",
    "display_order": 1
  }
]
```

#### POST /api/wikipedia/fetch
- 説明: Wikipedia APIから人物の年表データを取得
- リクエストボディ: 
```json
{
  "personName": "人物名"
}
```
- レスポンス: 
```json
{
  "success": true,
  "events": [
    {
      "date": "1990-04",
      "title": "誕生",
      "description": "東京都で生まれる",
      "category": "人生",
      "source": "wikipedia",
      "wikipedia_url": "https://ja.wikipedia.org/wiki/人物名"
    }
  ],
  "message": "5件の出来事を取得しました"
}
```

#### POST /api/events/merge
- 説明: Wikipedia取得データとサンプルデータをマージして表示用データを生成
- リクエストボディ:
```json
{
  "wikipediaEvents": [...],
  "useWikipediaFirst": true
}
```
- レスポンス: マージされた出来事配列

### 3.2 データベースモジュール (database.js)

主要な関数：
- `initDatabase()`: データベース初期化
- `getAllEvents()`: すべての出来事を取得
- `getEventById(id)`: IDで出来事を取得
- `getEventDetails(eventId)`: イベントの詳細画像を取得
- `insertEvent(eventData)`: 新しい出来事を挿入
- `updateEvent(id, eventData)`: 出来事を更新
- `deleteEventsBySource(source)`: 指定ソースの出来事を削除
- `closeDatabase()`: データベース接続を閉じる

### 3.3 Wikipedia連携モジュール (wikipedia.js)

主要な関数：
- `searchPerson(personName)`: 人物名で記事を検索
- `fetchArticleContent(pageId)`: 記事本文を取得
- `extractTimelineData(content)`: 記事から年表データを抽出
- `parseDate(dateString)`: 日付文字列をYYYY-MM形式に変換
- `cleanDescription(text)`: 説明文をクリーニング
- `rateLimitedRequest(url)`: レート制限付きAPIリクエスト

#### Wikipedia API連携の詳細設計

**1. 記事検索フロー**
```
人物名入力 → Wikipedia Search API → ページID取得 → 記事内容取得
```

**2. 年表データ抽出アルゴリズム**
```javascript
// 年表関連セクションの特定
const timelineSections = ['年表', '経歴', '出演', '作品', '活動歴'];

// 西暦年月の正規表現パターン
const datePattern = /(\d{4})年(\d{1,2})月/g;

// 抽出処理
1. 記事本文から目次を解析
2. 年表関連セクションを特定
3. セクション内容から日付パターンを検索
4. 各日付に対応する見出しと説明を抽出
5. データベース形式に変換
```

**3. エラーハンドリング**
- 記事が見つからない場合
- API制限に達した場合
- ネットワークエラーの場合
- 解析できないデータ形式の場合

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
        <div class="controls">
            <button id="fetch-wikipedia-btn" class="btn-primary">遍歴を取得</button>
            <div id="wikipedia-input-container" class="hidden">
                <input type="text" id="person-name-input" placeholder="人物名を入力してください">
                <button id="search-btn" class="btn-secondary">検索</button>
                <button id="soukanzu-btn" class="btn-soukanzu">関連図</button>
                <button id="cancel-btn" class="btn-cancel">キャンセル</button>
            </div>
            <div id="loading-indicator" class="hidden">
                <span class="spinner"></span>
                <span>Wikipedia から情報を取得中...</span>
            </div>
        </div>
    </header>
    <main>
        <div id="timeline-container"></div>
        <div id="data-source-legend">
            <div class="legend-item">
                <span class="source-indicator wikipedia"></span>
                <span>Wikipedia</span>
            </div>
            <div class="legend-item">
                <span class="source-indicator sample"></span>
                <span>サンプルデータ</span>
            </div>
        </div>
    </main>
    <div id="image-modal" class="modal">
        <span class="close">&times;</span>
        <img class="modal-content" id="modal-image">
    </div>
    <script src="js/app.js"></script>
</body>
</html>
```

### 4.2 JavaScript設計

#### app.js（メインページ）
主要な関数：
- `fetchEvents()`: APIから出来事を取得
- `renderTimeline(events)`: タイムラインをレンダリング
- `createEventElement(event)`: 出来事要素を作成
- `openDetailPage(eventId)`: 詳細ページを開く
- `setupLazyLoading()`: 画像遅延読み込み
- `showWikipediaInput()`: Wikipedia入力フィールドを表示
- `hideWikipediaInput()`: Wikipedia入力フィールドを非表示
- `fetchWikipediaData(personName)`: Wikipedia APIからデータを取得
- `mergeTimelineData(wikipediaEvents)`: データをマージして表示
- `showLoadingIndicator()`: ローディング表示
- `hideLoadingIndicator()`: ローディング非表示
- `handleWikipediaError(error)`: Wikipediaエラーハンドリング
- `addDataSourceIndicator(element, source)`: データソース表示を追加

#### Wikipedia連携の詳細フロー
```javascript
// 1. ユーザーが「遍歴を取得」ボタンをクリック
showWikipediaInput();

// 2. 人物名を入力して検索ボタンをクリック
const personName = document.getElementById('person-name-input').value;
showLoadingIndicator();

// 3. Wikipedia APIを呼び出し
try {
    const response = await fetchWikipediaData(personName);
    if (response.success) {
        // 4. 取得したデータをマージして表示
        await mergeTimelineData(response.events);
        showSuccessMessage(`${response.events.length}件の出来事を取得しました`);
    } else {
        // 5. データが見つからない場合はサンプルデータを使用
        showWarningMessage('Wikipedia にデータが見つかりませんでした。サンプルデータを表示します。');
        await fetchEvents(); // サンプルデータを表示
    }
} catch (error) {
    handleWikipediaError(error);
} finally {
    hideLoadingIndicator();
    hideWikipediaInput();
}
```

#### detail.js（詳細ページ）
主要な関数：
- `fetchEvent(eventId)`: イベント情報を取得
- `fetchEventDetails(eventId)`: イベント詳細を取得
- `displayPages(pageIndex)`: ページを表示（2ページ単位）
- `renderPage(pageElement, detail)`: ページをレンダリング
- `previousPage()`: 前のページへ
- `nextPage()`: 次のページへ
- `setupKeyboardNavigation()`: キーボードナビゲーション設定

### 4.3 CSS設計

#### style.css（メインページ）
主要なスタイル：
- タイムライン縦線
- 出来事カード
- 画像表示
- レスポンシブデザイン
- Wikipedia連携UI（ボタン、入力フィールド、ローディング）
- データソース表示（色分け、ラベル）
- ローディングスピナー
- エラー・成功メッセージ

#### 新しいスタイル要素
```css
/* Wikipedia連携UI */
.controls {
    margin-bottom: 20px;
    text-align: center;
}

.btn-primary, .btn-secondary, .btn-cancel {
    padding: 10px 20px;
    margin: 0 5px;
    border: none;
    border-radius: 5px;
    cursor: pointer;
}

.btn-primary { background-color: #007bff; color: white; }
.btn-secondary { background-color: #6c757d; color: white; }
.btn-cancel { background-color: #dc3545; color: white; }

/* データソース表示 */
.source-indicator {
    display: inline-block;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    margin-right: 5px;
}

.source-indicator.wikipedia { background-color: #1976d2; }
.source-indicator.sample { background-color: #388e3c; }

/* ローディング表示 */
.loading-indicator {
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 10px 0;
}

.spinner {
    width: 20px;
    height: 20px;
    border: 2px solid #f3f3f3;
    border-top: 2px solid #3498db;
    border-radius: 50%;
    animation: spin 1s linear infinite;
}

@keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}
```

#### detail.css（詳細ページ）
主要なスタイル：
- 本開きレイアウト（左右2ページ表示）
- ページめくりアニメーション
- ナビゲーションボタン
- ページインジケーター
- レスポンシブデザイン

## 5. 正確性プロパティ

*プロパティとは、システムのすべての有効な実行において真であるべき特性や動作です。プロパティは、人間が読める仕様と機械で検証可能な正確性保証の橋渡しとして機能します。*

### 5.1 データ整合性
**プロパティ 1.1**: データベースから取得したすべての出来事は有効な日付フォーマット（YYYY-MM）を持つ
*任意の*データベースから取得した出来事について、その日付フィールドは正規表現 `/^\d{4}-\d{2}$/` にマッチする
**Validates: Requirements 3.1**

**プロパティ 1.2**: すべての出来事は一意のIDを持つ
*任意の*データベースから取得した出来事のセットについて、IDに重複が存在しない
**Validates: Requirements 3.1**

### 5.2 表示順序
**プロパティ 2.1**: 出来事は日付順（昇順または降順）に表示される
*任意の*出来事リストについて、連続する出来事の日付が指定された順序（昇順または降順）を保つ
**Validates: Requirements 2.1**

### 5.3 画像処理
**プロパティ 3.1**: 画像パスが存在する場合、img要素が生成される
*任意の*image_pathがnullでない出来事について、対応するimg要素が生成される
**Validates: Requirements 2.2**

**プロパティ 3.2**: 画像パスがnullの場合、エラーが発生しない
*任意の*image_pathがnullの出来事について、正常に表示処理が完了する
**Validates: Requirements 2.2**

### 5.4 詳細ページ
**プロパティ 4.1**: 詳細ページは最大5個の画像を表示できる
*任意の*出来事について、詳細ページで表示される画像数は5個以下である
**Validates: Requirements 2.2.1**

**プロパティ 4.2**: 詳細画像はdisplay_order順に表示される
*任意の*出来事の詳細画像について、表示順序がdisplay_orderフィールドの値に従う
**Validates: Requirements 2.2.1**

### 5.5 API応答
**プロパティ 5.1**: /api/eventsエンドポイントは常に配列を返す
*任意の*/api/eventsへのリクエストについて、レスポンスがArray.isArray()でtrueを返す
**Validates: Requirements 3.3**

**プロパティ 5.2**: /api/events/:id/detailsエンドポイントは常に配列を返す
*任意の*/api/events/:id/detailsへのリクエストについて、レスポンスがArray.isArray()でtrueを返す
**Validates: Requirements 3.3**

### 5.6 Wikipedia連携機能
**プロパティ 6.1**: Wikipedia API呼び出しは適切なレスポンスを返す
*任意の*有効な人物名について、Wikipedia APIを呼び出すと成功レスポンスまたは適切なエラーレスポンスを返す
**Validates: Requirements 2.5.2**

**プロパティ 6.2**: 記事本文から年表データが正しく抽出される
*任意の*年表情報を含むWikipedia記事について、西暦年月、見出し、説明が正しく抽出される
**Validates: Requirements 2.5.3**

**プロパティ 6.3**: 年表セクションが優先的に解析される
*任意の*年表関連セクション（年表、出演、経歴など）を含む記事について、これらのセクションが他のセクションより優先的に解析される
**Validates: Requirements 2.5.4**

**プロパティ 6.4**: データが見つからない場合はサンプルデータにフォールバックする
*任意の*存在しない人物名や空の検索結果について、サンプルデータが表示される
**Validates: Requirements 2.5.5**

**プロパティ 6.5**: エラー時に適切なメッセージが表示される
*任意の*API制限やネットワークエラーについて、適切なエラーメッセージが表示される
**Validates: Requirements 2.5.6**

**プロパティ 6.6**: Wikipediaデータとサンプルデータが正しく統合される
*任意の*Wikipediaから取得したデータについて、既存のサンプルデータと正しく統合されて表示される
**Validates: Requirements 2.5.7**

### 5.7 データソース管理
**プロパティ 7.1**: データソース情報が正しく表示される
*任意の*出来事について、そのデータソース（Wikipedia、サンプル）が正しく表示され、適切なラベルと視覚的区別が適用される
**Validates: Requirements 2.6.1, 2.6.2, 2.6.3, 2.6.4**

## 6. テスト戦略

### 6.1 ユニットテスト
- データベース操作関数のテスト
- Wikipedia連携モジュールのテスト
- フロントエンド関数のテスト（DOM操作を除く）
- 日付解析とデータ変換関数のテスト

### 6.2 プロパティベーステスト
- fast-check（JavaScript用PBTライブラリ）を使用
- 上記の正確性プロパティを検証
- 最小100回の反復実行
- 各プロパティテストには対応する設計プロパティを参照するタグを付与
- タグ形式: **Feature: personal-timeline, Property {number}: {property_text}**

### 6.3 統合テスト
- APIエンドポイントのテスト
- データベースとの連携テスト
- Wikipedia API連携のテスト（モックを使用）

### 6.4 E2Eテスト（オプション）
- ブラウザでの表示確認
- Wikipedia連携UIの動作確認
- 画像クリックで詳細ページへの遷移確認
- 詳細ページでのページめくり動作確認
- キーボードナビゲーションの確認
- エラーハンドリングの確認

### 6.5 Wikipedia連携テスト
- 実際のWikipedia APIを使用した統合テスト
- モックデータを使用した単体テスト
- エラーケース（API制限、ネットワークエラー）のテスト
- レート制限の遵守テスト

## 7. 実装の考慮事項

### 7.1 セキュリティ
- SQLインジェクション対策（パラメータ化クエリ使用）
- XSS対策（ユーザー入力のエスケープ）
- Wikipedia APIからの応答データのサニタイズ
- レート制限の実装とAPI キーの適切な管理

### 7.2 パフォーマンス
- 画像の遅延読み込み（Intersection Observer API使用）
- データベースクエリの最適化
- Wikipedia APIレスポンスのキャッシュ
- 大量データの処理時のメモリ使用量最適化

### 7.3 エラーハンドリング
- データベース接続エラー
- 画像読み込みエラー
- API通信エラー
- Wikipedia API制限エラー
- ネットワーク接続エラー
- 解析不可能なデータ形式エラー

### 7.4 アクセシビリティ
- セマンティックHTML使用
- 適切なalt属性
- キーボード操作対応
- ローディング状態のスクリーンリーダー対応
- エラーメッセージのアクセシビリティ

### 7.5 Wikipedia API連携の考慮事項
- レート制限の遵守（1秒間に最大10リクエスト）
- APIレスポンスの適切な解析
- 日本語記事の優先取得
- 記事構造の変化に対する堅牢性
- タイムアウト処理の実装

## 8. 使用技術とライブラリ

### 8.1 必須
- Node.js (v14以上)
- Express.js (v4.x)
- sqlite3 (v5.x)
- node-fetch または axios (HTTP クライアント)

### 8.2 開発・テスト
- fast-check (プロパティベーステスト)
- Jest または Mocha (ユニットテスト)
- nock (HTTP モック)

### 8.3 Wikipedia API
- Wikipedia REST API v1
- エンドポイント: https://ja.wikipedia.org/api/rest_v1/
- 認証: 不要（パブリックAPI）
- レート制限: 1秒間に最大10リクエスト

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
- 他の外部データソースとの連携（Wikidata、DBpedia）
- Wikipedia画像の自動取得機能
- 多言語対応（英語版Wikipediaとの連携）
- データの自動更新・同期機能
- 年表データのエクスポート機能（JSON、CSV）
