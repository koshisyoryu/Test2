// 環境変数の読み込み
require('dotenv').config();

const express = require('express');
const path = require('path');
const { initDatabase, getAllEvents, getEventById, getEventDetails, clearAllEvents, insertEvent, updateEvent, deleteEventsBySource } = require('./database');
const { fetchPersonTimeline } = require('./wikipedia');

const app = express();
const PORT = process.env.PORT || 3000;

// 人物画像URLを保存する変数
let personImageUrl = null;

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

// GET /api/events/:id/details - イベントの詳細画像を取得
app.get('/api/events/:id/details', async (req, res, next) => {
    try {
        const id = parseInt(req.params.id, 10);
        
        if (isNaN(id)) {
            return res.status(400).json({ error: '無効なIDです' });
        }

        const details = await getEventDetails(id);
        res.json(details);
    } catch (err) {
        next(err);
    }
});

// GET /api/person-image - 人物の画像URLを取得
app.get('/api/person-image', (req, res) => {
    res.json({ imageUrl: personImageUrl });
});

// POST /api/generate-timeline - 人物の遍歴を生成
app.post('/api/generate-timeline', async (req, res, next) => {
    try {
        const { personName } = req.body;
        
        if (!personName) {
            return res.status(400).json({ error: '人物名が指定されていません' });
        }

        // Wikipedia APIから取得を試みる
        console.log(`Wikipedia連携: ${personName}`);
        const wikipediaResult = await fetchPersonTimeline(personName);
        
        let events = [];
        
        if (wikipediaResult.success && wikipediaResult.events.length > 0) {
            // Wikipediaから取得成功
            events = wikipediaResult.events;
            personImageUrl = wikipediaResult.imageUrl; // 画像URLを保存
            console.log(`Wikipedia取得成功: ${events.length}件`);
        } else {
            // Wikipediaから取得失敗、サンプルデータを使用
            console.log(`Wikipediaから取得失敗、サンプルデータを使用`);
            events = generateDummyTimeline(personName);
            personImageUrl = null; // サンプルデータの場合は画像なし
        }
        
        // データベースをクリアして新しいデータを保存
        await clearAllEvents();
        
        console.log(`保存するイベント数: ${events.length}`);
        
        // イベントをデータベースに保存
        for (const event of events) {
            console.log(`保存中: ${event.title}`);
            await insertEvent(event);
        }
        
        // 保存されたデータを取得して返す
        const savedEvents = await getAllEvents();
        console.log(`保存完了: ${savedEvents.length}件`);
        
        res.json({ 
            events: savedEvents, 
            personName,
            source: wikipediaResult.success ? 'wikipedia' : 'sample',
            message: wikipediaResult.message,
            wikipediaUrl: wikipediaResult.wikipediaUrl
        });
    } catch (err) {
        console.error('遍歴生成エラー:', err);
        // エラー時はサンプルデータを返す
        const dummyEvents = generateDummyTimeline(req.body.personName);
        res.json({ 
            events: dummyEvents, 
            personName: req.body.personName,
            source: 'sample',
            message: 'エラーが発生したためサンプルデータを表示しています'
        });
    }
});

/**
 * サンプルの遍歴を生成
 */
function generateDummyTimeline(personName) {
    // よく知られた人物のサンプルデータ
    const sampleTimelines = {
        'スティーブ・ジョブズ': [
            { date: '1955-02', title: '誕生', description: 'カリフォルニア州サンフランシスコで生まれる', category: '人生' },
            { date: '1972-09', title: 'リード大学入学', description: 'オレゴン州のリード大学に入学するが、半年で中退', category: '教育' },
            { date: '1974-02', title: 'Atari入社', description: 'ビデオゲーム会社Atariに技術者として入社', category: 'キャリア' },
            { date: '1976-04', title: 'Apple創業', description: 'スティーブ・ウォズニアックと共にApple Computer社を設立', category: 'キャリア' },
            { date: '1977-04', title: 'Apple II発売', description: '個人向けコンピュータApple IIを発売', category: '製品' },
            { date: '1984-01', title: 'Macintosh発表', description: '革新的なパーソナルコンピュータMacintoshを発表', category: '製品' },
            { date: '1985-09', title: 'Apple退社', description: '経営陣との対立によりAppleを退社', category: 'キャリア' },
            { date: '1986-02', title: 'NeXT創業', description: 'コンピュータ会社NeXTを設立', category: 'キャリア' },
            { date: '1986-02', title: 'Pixar買収', description: 'ルーカスフィルムからPixarを買収', category: 'キャリア' },
            { date: '1997-07', title: 'Apple復帰', description: 'AppleにCEOとして復帰', category: 'キャリア' },
            { date: '1998-08', title: 'iMac発売', description: '一体型コンピュータiMacを発売', category: '製品' },
            { date: '2001-10', title: 'iPod発表', description: '音楽プレーヤーiPodを発表', category: '製品' },
            { date: '2007-01', title: 'iPhone発表', description: '革命的なスマートフォンiPhoneを発表', category: '製品' },
            { date: '2010-01', title: 'iPad発表', description: 'タブレット端末iPadを発表', category: '製品' },
            { date: '2011-10', title: '逝去', description: '56歳で逝去', category: '人生' }
        ],
        'アルベルト・アインシュタイン': [
            { date: '1879-03', title: '誕生', description: 'ドイツ帝国ウルム市で生まれる', category: '人生' },
            { date: '1896-10', title: 'チューリッヒ工科大学入学', description: 'スイス連邦工科大学に入学', category: '教育' },
            { date: '1900-07', title: '大学卒業', description: 'チューリッヒ工科大学を卒業', category: '教育' },
            { date: '1902-06', title: '特許局勤務', description: 'スイス特許局に技術専門職として就職', category: 'キャリア' },
            { date: '1905-03', title: '光量子仮説発表', description: '光電効果に関する論文を発表', category: '研究' },
            { date: '1905-06', title: '特殊相対性理論発表', description: '特殊相対性理論を発表', category: '研究' },
            { date: '1909-10', title: 'チューリッヒ大学教授', description: 'チューリッヒ大学の准教授に就任', category: 'キャリア' },
            { date: '1915-11', title: '一般相対性理論発表', description: '一般相対性理論を完成', category: '研究' },
            { date: '1921-11', title: 'ノーベル物理学賞受賞', description: '光電効果の研究でノーベル物理学賞を受賞', category: '受賞' },
            { date: '1933-10', title: 'アメリカ移住', description: 'ナチスの迫害を逃れアメリカに移住', category: '人生' },
            { date: '1940-10', title: 'アメリカ市民権取得', description: 'アメリカ合衆国の市民権を取得', category: '人生' },
            { date: '1955-04', title: '逝去', description: 'プリンストンで76歳で逝去', category: '人生' }
        ],
        '織田信長': [
            { date: '1534-06', title: '誕生', description: '尾張国（現在の愛知県）で生まれる', category: '人生' },
            { date: '1551-03', title: '家督相続', description: '父・織田信秀の死により家督を相続', category: '政治' },
            { date: '1560-06', title: '桶狭間の戦い', description: '今川義元を破り、天下統一への第一歩を踏み出す', category: '戦い' },
            { date: '1567-08', title: '美濃平定', description: '斎藤氏を滅ぼし美濃国を平定', category: '戦い' },
            { date: '1568-09', title: '上洛', description: '足利義昭を奉じて京都に入る', category: '政治' },
            { date: '1570-06', title: '姉川の戦い', description: '浅井・朝倉連合軍と戦い勝利', category: '戦い' },
            { date: '1573-07', title: '室町幕府滅亡', description: '足利義昭を追放し、室町幕府を事実上滅ぼす', category: '政治' },
            { date: '1575-06', title: '長篠の戦い', description: '鉄砲隊で武田勝頼を破る', category: '戦い' },
            { date: '1576-01', title: '安土城築城開始', description: '琵琶湖畔に安土城の築城を開始', category: '政治' },
            { date: '1580-08', title: '石山本願寺降伏', description: '10年に及ぶ石山合戦が終結', category: '戦い' },
            { date: '1582-06', title: '本能寺の変', description: '明智光秀の謀反により本能寺で自害', category: '人生' }
        ],
        '夏目漱石': [
            { date: '1867-02', title: '誕生', description: '江戸（現在の東京）で生まれる', category: '人生' },
            { date: '1890-09', title: '帝国大学入学', description: '帝国大学（現在の東京大学）英文科に入学', category: '教育' },
            { date: '1893-07', title: '大学卒業', description: '帝国大学を卒業', category: '教育' },
            { date: '1895-04', title: '松山中学教師', description: '愛媛県尋常中学校（現在の松山東高校）の英語教師となる', category: 'キャリア' },
            { date: '1900-09', title: 'イギリス留学', description: '文部省からイギリス留学を命じられる', category: '教育' },
            { date: '1903-01', title: '帰国', description: 'イギリスから帰国', category: '人生' },
            { date: '1905-01', title: '吾輩は猫である連載開始', description: '処女作「吾輩は猫である」の連載を開始', category: '作品' },
            { date: '1906-04', title: '坊っちゃん発表', description: '「坊っちゃん」を発表', category: '作品' },
            { date: '1907-04', title: '朝日新聞入社', description: '東京帝国大学を辞職し、朝日新聞社に入社', category: 'キャリア' },
            { date: '1914-04', title: 'こころ連載開始', description: '代表作「こころ」の連載を開始', category: '作品' },
            { date: '1916-12', title: '逝去', description: '胃潰瘍により49歳で逝去', category: '人生' }
        ]
    };
    
    // サンプルデータがある場合はそれを返す
    if (sampleTimelines[personName]) {
        return sampleTimelines[personName];
    }
    
    // サンプルデータがない場合は汎用メッセージ
    return [
        {
            date: '不明',
            title: `${personName}の情報`,
            description: `${personName}に関する詳細な情報は現在サンプルデータに含まれていません。`,
            category: '情報'
        },
        {
            date: '不明',
            title: 'サンプル人物',
            description: 'サンプルデータが用意されている人物：「スティーブ・ジョブズ」「アルベルト・アインシュタイン」「織田信長」「夏目漱石」',
            category: 'ヘルプ'
        }
    ];
}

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
