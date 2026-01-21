# 個人遍歴年表アプリケーション（Wikipedia連携機能付き） - タスクリスト

## 1. プロジェクトセットアップ
- [ ] 1.1 プロジェクトディレクトリ構造を作成
- [ ] 1.2 package.jsonを作成し、依存関係を定義
- [ ] 1.3 必要なnpmパッケージをインストール（express, sqlite3, node-fetch）

## 2. データベース実装
- [ ] 2.1 データベーススキーマを定義（eventsテーブル - source, wikipedia_urlフィールド追加）
- [ ] 2.2 データベース初期化スクリプト（init-db.js）を作成
- [ ] 2.3 データベース操作モジュール（database.js）を実装
  - [ ] 2.3.1 initDatabase()関数を実装
  - [ ] 2.3.2 getAllEvents()関数を実装
  - [ ] 2.3.3 getEventById()関数を実装
  - [ ] 2.3.4 insertEvent()関数を実装
  - [ ] 2.3.5 updateEvent()関数を実装
  - [ ] 2.3.6 deleteEventsBySource()関数を実装
  - [ ] 2.3.7 closeDatabase()関数を実装
- [ ] 2.4 サンプルデータを投入（sourceフィールドに'sample'を設定）

## 3. Wikipedia連携モジュール実装
- [ ] 3.1 Wikipedia連携モジュール（wikipedia.js）を作成
  - [ ] 3.1.1 searchPerson()関数を実装（人物名で記事を検索）
  - [ ] 3.1.2 fetchArticleContent()関数を実装（記事本文を取得）
  - [ ] 3.1.3 extractTimelineData()関数を実装（記事から年表データを抽出）
  - [ ] 3.1.4 parseDate()関数を実装（日付文字列をYYYY-MM形式に変換）
  - [ ] 3.1.5 cleanDescription()関数を実装（説明文をクリーニング）
  - [ ] 3.1.6 rateLimitedRequest()関数を実装（レート制限付きAPIリクエスト）
- [ ]* 3.2 Wikipedia連携モジュールのユニットテストを作成
  - [ ]* 3.2.1 searchPerson()のテスト
  - [ ]* 3.2.2 extractTimelineData()のテスト
  - [ ]* 3.2.3 parseDate()のテスト
  - [ ]* 3.2.4 cleanDescription()のテスト

## 4. バックエンド実装
## 4. バックエンド実装
- [ ] 4.1 Expressサーバー（server.js）を作成
- [ ] 4.2 静的ファイル配信を設定
- [ ] 4.3 GET /api/events エンドポイントを実装
- [ ] 4.4 GET /api/events/:id エンドポイントを実装
- [ ] 4.5 POST /api/wikipedia/fetch エンドポイントを実装
  - Wikipedia APIから人物データを取得
  - _Requirements: 2.5.2, 2.5.3_
- [ ] 4.6 POST /api/events/merge エンドポイントを実装
  - Wikipediaデータとサンプルデータをマージ
  - _Requirements: 2.5.7_
- [ ] 4.7 エラーハンドリングミドルウェアを追加
- [ ]* 4.8 バックエンドAPIのユニットテストを作成
  - [ ]* 4.8.1 GET /api/eventsのテスト
  - [ ]* 4.8.2 GET /api/events/:idのテスト
  - [ ]* 4.8.3 POST /api/wikipedia/fetchのテスト
  - [ ]* 4.8.4 POST /api/events/mergeのテスト

## 5. フロントエンド - HTML
## 5. フロントエンド - HTML
- [ ] 5.1 index.htmlの基本構造を作成
- [ ] 5.2 ヘッダーセクションを実装
- [ ] 5.3 Wikipedia連携UI要素を実装
  - 「遍歴を取得」ボタン
  - 人物名入力フィールド
  - ローディング表示
  - _Requirements: 2.5.1_
- [ ] 5.4 タイムラインコンテナを実装
- [ ] 5.5 データソース表示用の凡例を実装
  - _Requirements: 2.6.1_
- [ ] 5.6 画像モーダルを実装

## 6. フロントエンド - CSS
## 6. フロントエンド - CSS
- [ ] 6.1 基本スタイル（リセット、フォント、色）を定義
- [ ] 6.2 Wikipedia連携UIのスタイルを実装
  - ボタンスタイル（primary, secondary, cancel）
  - 入力フィールドスタイル
  - ローディングスピナー
  - _Requirements: 2.5.1_
- [ ] 6.3 データソース表示のスタイルを実装
  - 色分け（Wikipedia: 青、サンプル: 緑）
  - ラベル表示
  - _Requirements: 2.6.4_
- [ ] 6.4 タイムラインのスタイルを実装
  - [ ] 6.4.1 縦線のスタイル
  - [ ] 6.4.2 出来事カードのスタイル
  - [ ] 6.4.3 日付表示のスタイル
- [ ] 6.5 画像表示のスタイルを実装
- [ ] 6.6 モーダルウィンドウのスタイルを実装
- [ ] 6.7 レスポンシブデザインを実装（メディアクエリ）

## 7. フロントエンド - JavaScript
## 7. フロントエンド - JavaScript
- [ ] 7.1 基本機能を実装
  - [ ] 7.1.1 fetchEvents()関数を実装
  - [ ] 7.1.2 renderTimeline()関数を実装
  - [ ] 7.1.3 createEventElement()関数を実装（データソース表示を含む）
- [ ] 7.2 Wikipedia連携機能を実装
  - [ ] 7.2.1 showWikipediaInput()関数を実装
  - [ ] 7.2.2 hideWikipediaInput()関数を実装
  - [ ] 7.2.3 fetchWikipediaData()関数を実装
  - [ ] 7.2.4 mergeTimelineData()関数を実装
  - [ ] 7.2.5 showLoadingIndicator()関数を実装
  - [ ] 7.2.6 hideLoadingIndicator()関数を実装
  - [ ] 7.2.7 handleWikipediaError()関数を実装
  - _Requirements: 2.5.1, 2.5.2, 2.5.5, 2.5.6, 2.5.7_
- [ ] 7.3 データソース表示機能を実装
  - [ ] 7.3.1 addDataSourceIndicator()関数を実装
  - _Requirements: 2.6.1, 2.6.2, 2.6.3_
- [ ] 7.4 画像モーダル機能を実装
  - [ ] 7.4.1 openImageModal()関数を実装
  - [ ] 7.4.2 closeImageModal()関数を実装
  - [ ] 7.4.3 モーダルイベントリスナーを設定
- [ ] 7.5 その他の機能を実装
  - [ ] 7.5.1 openDetailPage()関数を実装
  - [ ] 7.5.2 setupLazyLoading()関数を実装
  - [ ] 7.5.3 エラーハンドリングを実装
- [ ]* 7.6 フロントエンド関数のユニットテストを作成

## 8. プロパティベーステスト実装
## 8. プロパティベーステスト実装
- [ ] 8.1 テスト環境をセットアップ（Jest/Mochaとfast-check）
- [ ]* 8.2 データ整合性のプロパティテストを作成
  - [ ]* 8.2.1 **Property 1.1: 日付フォーマット検証**
    - **Feature: personal-timeline, Property 1.1: データベースから取得したすべての出来事は有効な日付フォーマット（YYYY-MM）を持つ**
  - [ ]* 8.2.2 **Property 1.2: ID一意性検証**
    - **Feature: personal-timeline, Property 1.2: すべての出来事は一意のIDを持つ**
- [ ]* 8.3 表示順序のプロパティテストを作成
  - [ ]* 8.3.1 **Property 2.1: 日付順序検証**
    - **Feature: personal-timeline, Property 2.1: 出来事は日付順（昇順または降順）に表示される**
- [ ]* 8.4 画像処理のプロパティテストを作成
  - [ ]* 8.4.1 **Property 3.1: 画像要素生成検証**
    - **Feature: personal-timeline, Property 3.1: 画像パスが存在する場合、img要素が生成される**
  - [ ]* 8.4.2 **Property 3.2: null画像パス処理検証**
    - **Feature: personal-timeline, Property 3.2: 画像パスがnullの場合、エラーが発生しない**
- [ ]* 8.5 API応答のプロパティテストを作成
  - [ ]* 8.5.1 **Property 5.1: /api/events配列レスポンス検証**
    - **Feature: personal-timeline, Property 5.1: /api/eventsエンドポイントは常に配列を返す**
  - [ ]* 8.5.2 **Property 5.2: /api/events/:id/details配列レスポンス検証**
    - **Feature: personal-timeline, Property 5.2: /api/events/:id/detailsエンドポイントは常に配列を返す**
- [ ]* 8.6 Wikipedia連携のプロパティテストを作成
  - [ ]* 8.6.1 **Property 6.1: Wikipedia API応答検証**
    - **Feature: personal-timeline, Property 6.1: Wikipedia API呼び出しは適切なレスポンスを返す**
  - [ ]* 8.6.2 **Property 6.2: 年表データ抽出検証**
    - **Feature: personal-timeline, Property 6.2: 記事本文から年表データが正しく抽出される**
  - [ ]* 8.6.3 **Property 6.4: サンプルデータフォールバック検証**
    - **Feature: personal-timeline, Property 6.4: データが見つからない場合はサンプルデータにフォールバックする**
  - [ ]* 8.6.4 **Property 6.6: データ統合検証**
    - **Feature: personal-timeline, Property 6.6: Wikipediaデータとサンプルデータが正しく統合される**
- [ ]* 8.7 データソース管理のプロパティテストを作成
  - [ ]* 8.7.1 **Property 7.1: データソース表示検証**
    - **Feature: personal-timeline, Property 7.1: データソース情報が正しく表示される**

## 9. 統合とテスト
## 9. 統合とテスト
- [ ] 9.1 すべてのコンポーネントを統合
- [ ] 9.2 Wikipedia連携機能の統合テスト
  - Wikipedia APIとの実際の連携テスト
  - エラーハンドリングの確認
  - _Requirements: 2.5.2, 2.5.5, 2.5.6_
- [ ] 9.3 ブラウザでの動作確認
- [ ] 9.4 Wikipedia連携UIの動作確認
  - 「遍歴を取得」ボタンの動作
  - 人物名入力と検索機能
  - ローディング表示
  - エラーメッセージ表示
  - _Requirements: 2.5.1_
- [ ] 9.5 データソース表示の確認
  - Wikipedia/サンプルデータの色分け
  - ラベル表示
  - _Requirements: 2.6.1, 2.6.4_
- [ ] 9.6 レスポンシブデザインの確認（複数デバイス）
- [ ] 9.7 画像表示機能の確認
- [ ] 9.8 エラーケースの確認

## 10. ドキュメント作成
## 10. ドキュメント作成
- [ ] 10.1 README.mdを作成
  - [ ] 10.1.1 プロジェクト概要（Wikipedia連携機能を含む）
  - [ ] 10.1.2 インストール手順
  - [ ] 10.1.3 使用方法（Wikipedia連携の使い方を含む）
  - [ ] 10.1.4 データベース更新方法
  - [ ] 10.1.5 Wikipedia API使用に関する注意事項
- [ ] 10.2 コードコメントを追加・整理

## 11. 最終確認とデプロイ準備
## 11. 最終確認とデプロイ準備
- [ ] 11.1 すべてのテストが通ることを確認
- [ ] 11.2 Wikipedia API連携の最終確認
  - レート制限の遵守確認
  - エラーハンドリングの確認
- [ ] 11.3 コード品質チェック（リント）
- [ ] 11.4 パフォーマンステスト
- [ ] 11.5 セキュリティチェック（Wikipedia APIデータのサニタイズ確認）
- [ ] 11.6 本番環境用の設定を準備

## タスク実行の注意事項

- タスクは上から順番に実行することを推奨
- 各タスク完了後、関連するテストを実行して動作確認
- データベース関連のタスクは最初に完了させる
- Wikipedia連携モジュールはバックエンド実装前に完了させる
- フロントエンドとバックエンドは並行して開発可能
- テストは実装と並行して作成することを推奨
- Wikipedia API連携は実際のAPIを使用してテストする
- レート制限に注意してテストを実行する
