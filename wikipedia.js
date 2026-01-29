// Wikipedia API連携モジュール
const fetch = require('node-fetch');

// Wikipedia REST API のベースURL
const WIKIPEDIA_API_BASE = 'https://ja.wikipedia.org/api/rest_v1';
const WIKIPEDIA_SEARCH_API = 'https://ja.wikipedia.org/w/api.php';

// 和暦の元号リスト（古い元号も含む）
const ERAS = '明治|大正|昭和|平成|令和|貞観|延喜|天平|承和|仁寿|斉衡|天安|貞元|元慶|仁和|寛平|昌泰|延長|承平|天慶|天暦|天徳|応和|康保|安和|天禄|天延|天元|永観|寛和|永延|永祚|正暦|長徳|長保|寛弘|長和|寛仁|治安|万寿|長元|長暦|長久|寛徳|永承|天喜|康平|治暦|延久|承保|承暦|嘉保|永長|承徳|康和|長治|嘉承|天仁|天永|永久|元永|保安|天治|大治|天承|長承|保延|永治|康治|天養|久安|仁平|久寿|保元|平治|永暦|応保|長寛|永万|仁安|嘉応|承安|安元|治承|養和|寿永|元暦|文治|建久|正治|建仁|元久|建永|承元|建暦|建保|承久|貞応|元仁|嘉禄|安貞|寛喜|貞永|天福|文暦|嘉禎|暦仁|延応|仁治|寛元|宝治|建長|康元|正嘉|正元|文応|弘長|文永|建治|弘安|正応|永仁|正安|乾元|嘉元|徳治|延慶|応長|正和|文保|元応|元亨|正中|嘉暦|元徳|元弘|建武|延元|興国|正平|建徳|文中|天授|康暦|永徳|至徳|嘉慶|康応|明徳|応永|正長|永享|嘉吉|文安|宝徳|享徳|康正|長禄|寛正|文正|応仁|文明|長享|延徳|明応|文亀|永正|大永|享禄|天文|弘治|永禄|元亀|天正|文禄|慶長|元和|寛永|正保|慶安|承応|明暦|万治|寛文|延宝|天和|貞享|元禄|宝永|正徳|享保|元文|寛保|延享|寛延|宝暦|明和|安永|天明|寛政|享和|文化|文政|天保|弘化|嘉永|安政|万延|文久|慶応';

// レート制限用の変数
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 100; // 100ms = 1秒間に最大10リクエスト

/**
 * レート制限付きAPIリクエスト
 * @param {string} url - リクエストURL
 * @returns {Promise<Response>}
 */
async function rateLimitedRequest(url) {
    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTime;
    
    if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
        const waitTime = MIN_REQUEST_INTERVAL - timeSinceLastRequest;
        await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    
    lastRequestTime = Date.now();
    
    const response = await fetch(url, {
        headers: {
            'User-Agent': 'PersonalTimelineApp/1.0 (Educational Project)',
            'Accept': 'application/json'
        }
    });
    
    return response;
}

/**
 * 人物名で記事を検索（ページタイトル直接指定方式）
 * @param {string} personName - 人物名
 * @returns {Promise<Object|null>} ページ情報（pageId, title）またはnull
 */
async function searchPerson(personName) {
    try {
        // 方法1: ページタイトルで直接アクセスを試みる
        const directUrl = `${WIKIPEDIA_API_BASE}/page/summary/${encodeURIComponent(personName)}`;
        
        const directResponse = await rateLimitedRequest(directUrl);
        
        if (directResponse.ok) {
            const data = await directResponse.json();
            
            // エラーページかどうかをチェック
            // 1. typeフィールドでチェック
            if (data.type === 'https://mediawiki.org/wiki/HyperSwitch/errors/not_found') {
                console.log(`直接アクセス: not_foundエラーを検出`);
                return null;
            }
            
            // 2. HTMLコンテンツをチェック（存在する場合）
            if (data.extract_html) {
                const html = data.extract_html;
                // mw-search-createlinkクラスが含まれている場合はエラーページ
                if (html.includes('mw-search-createlink') || html.includes('このウィキでページ')) {
                    console.log(`直接アクセス: エラーページを検出（mw-search-createlink）`);
                    return null;
                }
            }
            
            console.log(`直接アクセス成功: ${personName} → ${data.title}`);
            return {
                pageId: data.pageid,
                title: data.title
            };
        }
        
        // 方法2: 直接アクセスが失敗した場合は検索APIを使用
        console.log(`直接アクセス失敗、検索APIを使用: ${personName}`);
        const searchUrl = `${WIKIPEDIA_SEARCH_API}?action=query&format=json&list=search&srsearch=${encodeURIComponent(personName)}&srlimit=5&utf8=1`;
        
        const response = await rateLimitedRequest(searchUrl);
        
        if (!response.ok) {
            throw new Error(`Wikipedia検索APIエラー: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (!data.query || !data.query.search || data.query.search.length === 0) {
            console.log('検索結果が見つかりませんでした');
            return null;
        }
        
        const results = data.query.search;
        
        // デバッグ: 全検索結果を表示
        console.log(`検索: "${personName}" の結果:`);
        results.forEach((r, i) => {
            console.log(`  ${i + 1}. ${r.title}`);
        });
        
        // エラーページを除外
        const validResults = results.filter(r => 
            !r.title.includes('このウィキでページ') &&
            !r.title.includes('は見つかりませんでした') &&
            !r.title.includes('存在しません')
        );
        
        if (validResults.length === 0) {
            console.log('有効な検索結果が見つかりませんでした');
            return null;
        }
        
        // 優先順位付けマッチング
        // 1. 完全一致
        let bestMatch = validResults.find(r => r.title === personName);
        let matchType = '完全一致';
        
        // // 2. 前方一致
        // if (!bestMatch) {
        //     bestMatch = validResults.find(r => r.title.startsWith(personName));
        //     matchType = '前方一致';
        // }
        
        // // 3. 部分一致
        // if (!bestMatch) {
        //     bestMatch = validResults.find(r => r.title.includes(personName));
        //     matchType = '部分一致';
        // }
        
        // // 4. デフォルト：最初の結果
        // if (!bestMatch) {
        //     bestMatch = validResults[0];
        //     matchType = 'デフォルト';
        // }
        
        console.log(`選択: ${bestMatch.title} (${matchType})`);
        
        return {
            pageId: bestMatch.pageid,
            title: bestMatch.title
        };
    } catch (error) {
        console.error('Wikipedia検索エラー:', error.message);
        throw error;
    }
}

/**
 * 記事本文を取得
 * @param {string} title - 記事タイトル
 * @returns {Promise<string>} 記事本文（HTML）
 */
async function fetchArticleContent(title) {
    try {
        const contentUrl = `${WIKIPEDIA_API_BASE}/page/html/${encodeURIComponent(title)}`;
        
        const response = await rateLimitedRequest(contentUrl);
        
        if (!response.ok) {
            throw new Error(`Wikipedia記事取得エラー: ${response.status}`);
        }
        
        const html = await response.text();
        
        return html;
    } catch (error) {
        console.error('Wikipedia記事取得エラー:', error.message);
        throw error;
    }
}

/**
 * 記事から最初の画像URLを取得
 * @param {string} html - 記事HTML
 * @returns {string|null} 画像URLまたはnull
 */
function extractFirstImage(html) {
    try {
        // imgタグのsrcを検索（Wikipediaの画像パターン）
        const imgPattern = /<img[^>]+src="([^"]+)"[^>]*>/gi;
        let match;
        
        while ((match = imgPattern.exec(html)) !== null) {
            const imgSrc = match[1];
            
            // アイコンやロゴを除外（幅が小さい画像を除外）
            if (imgSrc.includes('//upload.wikimedia.org/')) {
                // 相対URLの場合は絶対URLに変換
                const fullUrl = imgSrc.startsWith('//') ? `https:${imgSrc}` : imgSrc;
                
                // サムネイル画像を除外（小さすぎる画像）
                if (!fullUrl.includes('/20px-') && !fullUrl.includes('/30px-') && 
                    !fullUrl.includes('/40px-') && !fullUrl.includes('Icon') &&
                    !fullUrl.includes('icon') && !fullUrl.includes('Flag')) {
                    return fullUrl;
                }
            }
        }
        
        return null;
    } catch (error) {
        console.error('画像抽出エラー:', error.message);
        return null;
    }
}

/**
 * 日付文字列をYYYY-MM形式に変換
 * @param {string} dateString - 日付文字列（例：「1990年4月」「2013年3月15日」）
 * @returns {string|null} YYYY-MM形式の日付またはnull
 */
function parseDate(dateString) {
    // 西暦年月のパターンをマッチ
    const patterns = [
        /(\d{4})年(\d{1,2})月/,  // 1990年4月
        /(\d{4})年(\d{1,2})月\d{1,2}日/,  // 1990年4月15日
        /(\d{4})\/(\d{1,2})/,  // 1990/4
        /(\d{4})-(\d{1,2})/,   // 1990-4
        /(\d{4})/   // 1990
    ];
    
    for (const pattern of patterns) {
        const match = dateString.match(pattern);
        if (match) {
            const year = match[1];
            const month = match[2].padStart(2, '0');
            return `${year}-${month}`;
        }
    }
    
    return null;
}

/**
 * 説明文をクリーニング
 * @param {string} text - 説明文
 * @returns {string} クリーニングされた説明文
 */
function cleanDescription(text) {
    if (!text) return '';
    
    let cleaned = text;
    
    // 1. 和暦を除去（例：「1990年（平成2年）4月」→「1990年4月」）- 古い元号も含める
    const eraPattern = new RegExp(`(\\d{4})年[（(](?:${ERAS})\\d+年[）)]`, 'g');
    cleaned = cleaned.replace(eraPattern, '$1年');
    const eraOnlyPattern = new RegExp(`[（(][^）)]*(?:${ERAS})[^）)]*[）)]`, 'g');
    cleaned = cleaned.replace(eraOnlyPattern, '');
    
    // 2. 不要なタグとその中身を削除（参照番号など）
    cleaned = cleaned.replace(/<sup[^>]*>.*?<\/sup>/gi, '');
    cleaned = cleaned.replace(/<sub[^>]*>.*?<\/sub>/gi, '');
    
    // 3. imgタグを削除（中身なし）
    cleaned = cleaned.replace(/<img[^>]*>/gi, '');
    
    // 4. brタグを空白に変換
    cleaned = cleaned.replace(/<br\s*\/?>/gi, ' ');
    
    // 5. その他のHTMLタグを削除（タグのみ削除、中身は残す）
    for (let i = 0; i < 8; i++) {
        cleaned = cleaned.replace(/<[^>]*>/g, '');
    }
    
    // 6. HTML エンティティをデコード
    cleaned = cleaned.replace(/&lt;/g, '<')
                    .replace(/&gt;/g, '>')
                    .replace(/&amp;/g, '&')
                    .replace(/&quot;/g, '"')
                    .replace(/&#39;/g, "'")
                    .replace(/&nbsp;/g, ' ')
                    .replace(/&mdash;/g, '—')
                    .replace(/&ndash;/g, '–');
    
    // 7. Wikipediaの参照記号を削除
    cleaned = cleaned.replace(/\[\d+\]/g, '');
    cleaned = cleaned.replace(/\[注釈 \d+\]/g, '');
    cleaned = cleaned.replace(/\[要出典\]/g, '');
    cleaned = cleaned.replace(/\[.*?\]/g, ''); // その他の角括弧
    
    // 8. 余分な空白を削除
    cleaned = cleaned.replace(/\s+/g, ' ').trim();
    
    // 9. 残っているHTMLエンティティを削除
    cleaned = cleaned.replace(/&[a-zA-Z]+;/g, '');
    cleaned = cleaned.replace(/&#\d+;/g, '');
    
    return cleaned;
}

/**
 * 記事から年表データを抽出
 * @param {string} html - 記事HTML
 * @param {string} title - 記事タイトル
 * @returns {Array} 年表データの配列
 */
function extractTimelineData(html, title) {
    const events = [];
    
    // 年表テーブルを探す
    const tablePattern = /<table[^>]*>(.*?)<\/table>/gis;
    let tableMatch;
    
    while ((tableMatch = tablePattern.exec(html)) !== null) {
        const tableHtml = tableMatch[1];
        
        // テーブルの見出しに年表関連のキーワードが含まれているか確認
        const hasTimelineHeaders = /西暦|年表|年月|月日|できごと/i.test(tableHtml);
        
        // さらに、年号（4桁の数字）を含む行が複数あるかチェック
        const yearMatches = tableHtml.match(/\d{4}/g);
        const hasMultipleYears = yearMatches && yearMatches.length >= 3;
        
        if (hasTimelineHeaders && hasMultipleYears) {
            console.log('年表テーブルを発見（年号複数確認）');
            
            // テーブル行を抽出
            const rowPattern = /<tr[^>]*>(.*?)<\/tr>/gis;
            let rowMatch;
            let rowCount = 0;
            
            while ((rowMatch = rowPattern.exec(tableHtml)) !== null) {
                const rowHtml = rowMatch[1];
                rowCount++;
                
                // ヘッダー行をスキップ（thタグを含む行）
                if (/<th/i.test(rowHtml)) {
                    continue;
                }
                
                // セルを抽出
                const cells = [];
                const cellPattern = /<td[^>]*>(.*?)<\/td>/gis;
                let cellMatch;
                
                while ((cellMatch = cellPattern.exec(rowHtml)) !== null) {
                    // セルの内容からHTMLタグを完全に除去
                    let cellContent = cellMatch[1];
                    
                    // 和暦を除去（複数のパターンに対応）- 古い元号も含める
                    // パターン1: 1990年（平成2年）4月 → 1990年4月
                    cellContent = cellContent.replace(/(\d{4})年[（(][^）)]+[）)][-\s]*(\d{1,2})月/g, '$1年$2月');
                    // パターン2: 1990年（平成2年）-4月 → 1990年4月
                    cellContent = cellContent.replace(/(\d{4})年[（(][^）)]+[）)][-\s]+(\d{1,2})月/g, '$1年$2月');
                    // パターン3: （平成2年）1990年4月 → 1990年4月（和暦が前）
                    const pattern3 = new RegExp(`[（(][^）)]*(?:${ERAS})[^）)]*[）)][-\\s]*(\\d{4})年(\\d{1,2})月`, 'g');
                    cellContent = cellContent.replace(pattern3, '$1年$2月');
                    // パターン4: 平成2年（1990年）4月 → 1990年4月（和暦が前、西暦がカッコ内）
                    const pattern4 = new RegExp(`(?:${ERAS})\\d+年[（(](\\d{4})年[）)][-\\s]*(\\d{1,2})月`, 'g');
                    cellContent = cellContent.replace(pattern4, '$1年$2月');
                    // パターン5: 貞観9年（<a>867年</a>） → 867年（aタグを含むパターン）
                    const pattern5 = new RegExp(`(?:${ERAS})\\d+年[（(]<a[^>]*>(\\d+)年</a>[）)]`, 'g');
                    cellContent = cellContent.replace(pattern5, '$1年');
                    // パターン6: （平成2年）のみを削除
                    const pattern6 = new RegExp(`[（(][^）)]*(?:${ERAS})[^）)]*[）)][-\\s]*`, 'g');
                    cellContent = cellContent.replace(pattern6, '');
                    
                    // cleanDescriptionでタグを除去
                    cellContent = cleanDescription(cellContent);
                    cells.push(cellContent);
                }
                
                // セルが2つ以上ある場合
                if (cells.length >= 2) {
                    let year = '';
                    let month = '01';
                    let content = '';
                    
                    // パターン1: [西暦, 月日, 内容] または [年, 月日, 内容]
                    if (cells.length >= 3) {
                        year = cells[0].trim();
                        const monthDay = cells[1].trim();
                        content = cells[2].trim();
                        
                        // 月を抽出
                        const monthMatch = monthDay.match(/(\d{1,2})月/);
                        if (monthMatch) {
                            month = monthMatch[1].padStart(2, '0');
                        }
                    }
                    // パターン2: [年月日, 内容] または [年, 内容]
                    else if (cells.length === 2) {
                        const firstCell = cells[0].trim();
                        content = cells[1].trim();
                        
                        // 年月を抽出
                        const dateMatch = firstCell.match(/(\d{4})年(\d{1,2})月/);
                        if (dateMatch) {
                            year = dateMatch[1];
                            month = dateMatch[2].padStart(2, '0');
                        } else {
                            year = firstCell;
                        }
                    }
                    
                    // 西暦を抽出（4桁の数字）
                    const yearMatch = year.match(/(\d{4})/);
                    if (!yearMatch) {
                        continue;
                    }
                    
                    const yearNum = yearMatch[1];
                    const dateStr = `${yearNum}-${month}`;
                    
                    // 内容が空でない、かつ意味のある長さ（10文字以上）の場合のみ追加
                    if (content && content.length >= 10) {
                        // タイトルは最初の15文字
                        let eventTitle = content.substring(0, 15);
                        if (content.length > 15) {
                            eventTitle += '...';
                        }
                        
                        // 説明は全文（最大200文字）
                        let eventDescription = content;
                        if (eventDescription.length > 200) {
                            eventDescription = eventDescription.substring(0, 200) + '...';
                        }
                        
                        events.push({
                            date: dateStr,
                            title: eventTitle,
                            description: eventDescription,
                            category: '経歴',
                            source: 'wikipedia',
                            wikipedia_url: `https://ja.wikipedia.org/wiki/${encodeURIComponent(title)}`
                        });
                    }
                }
                
                // 最大50件まで
                if (events.length >= 50) {
                    break;
                }
            }
            
            console.log(`テーブルから${events.length}件抽出`);
            
            // 年表テーブルからデータが取得できた場合は終了
            if (events.length > 0) {
                break;
            }
        }
    }
    
    // 年表テーブルが見つからない場合は、従来の方法で抽出
    // if (events.length === 0) {
        // console.log('年表テーブルからデータが取得できないため、本文から抽出');
        console.log('本文から抽出');
        events.push(...extractFromParagraphs(html, title));
    // }
    
    return events;
}

/**
 * 段落から年表データを抽出（フォールバック）
 * @param {string} html - 記事HTML
 * @param {string} title - 記事タイトル
 * @returns {Array} 年表データの配列
 */
function extractFromParagraphs(html, title) {
    const events = [];
    
    // 除外するセクション（これ以降は全て除外）
    const excludeSections = ['脚注', '注釈', '出典', '参考文献', '関連項目', '外部リンク'];
    
    // セクションを探す
    let relevantContent = '';
    
    // HTMLの最初の1000文字をログ出力（デバッグ用）
    console.log('HTML先頭1000文字:', html.substring(0, 1000));
    
    // h2, h3タグで区切られたセクションを探す（複数のパターンを試す）
    const sectionPatterns = [
        /<h[23][^>]*>([^<]+)<\/h[23]>/gi,  // 通常のパターン
        /<h[23][^>]*>(.*?)<\/h[23]>/gi,    // タグ内にタグがある場合
        /<section[^>]*>.*?<h[23][^>]*>(.*?)<\/h[23]>/gi  // sectionタグで囲まれている場合
    ];
    
    const sections = [];
    
    for (const pattern of sectionPatterns) {
        let match;
        pattern.lastIndex = 0; // 正規表現をリセット
        
        console.log(`パターン試行: ${pattern}`);
        while ((match = pattern.exec(html)) !== null) {
            const sectionTitle = match[1].replace(/<[^>]*>/g, '').trim();
            const sectionStart = match.index;
            sections.push({ title: sectionTitle, start: sectionStart });
        }
        
        if (sections.length > 0) {
            console.log(`パターンマッチ成功: ${sections.length}件`);
            break;
        }
    }
    
    console.log(`セクション数: ${sections.length}`);
    if (sections.length > 0) {
        console.log('セクションタイトル:', sections.map(s => s.title).join(', '));
    } else {
        console.log('セクションが見つかりませんでした。HTML全体から抽出を試みます。');
    }
    
    // 除外セクションの開始位置を探す（最初に見つかった除外セクション）
    let excludeStart = html.length;
    for (const section of sections) {
        if (excludeSections.some(keyword => section.title.includes(keyword))) {
            console.log(`除外セクション発見: ${section.title} (位置: ${section.start})`);
            excludeStart = Math.min(excludeStart, section.start);
            break; // 最初の除外セクションで終了
        }
    }
    
    // 除外セクション以前の全てのコンテンツを使用
    relevantContent = html.substring(0, excludeStart);
    console.log(`抽出範囲: 0 〜 ${excludeStart} (${relevantContent.length}文字)`);
    if (relevantContent.length === 0) {
        // 脚注セクションの開始位置を探す
        let footnoteStart = html.length;
        for (const section of sections) {
            if (excludeSections.some(keyword => section.title.includes(keyword))) {
                footnoteStart = Math.min(footnoteStart, section.start);
            }
        }
        relevantContent = html.substring(0, footnoteStart);
    }
    
    // <tbody>タグから</tbody>タグまでの内容を除外
    relevantContent = relevantContent.replace(/<tbody[^>]*>.*?<\/tbody>/gis, '');
    
    // pタグとliタグ内のテキストを抽出
    const paragraphs = [];
    
    // pタグから抽出
    const pPattern = /<p[^>]*>(.*?)<\/p>/gs;
    let pMatch;
    
    while ((pMatch = pPattern.exec(relevantContent)) !== null) {
        const pContent = pMatch[1];
        paragraphs.push(pContent);
    }
    
    // liタグからも抽出（年表情報がリストに含まれている場合）
    const liPattern = /<li[^>]*>(.*?)<\/li>/gs;
    let liMatch;
    
    while ((liMatch = liPattern.exec(relevantContent)) !== null) {
        const liContent = liMatch[1];
        // 年を含むリスト項目のみ追加
        if (/\d{3,4}年/.test(liContent)) {
            paragraphs.push(liContent);
        }
    }
    
    // 和暦を除去してから処理（複数のパターンに対応）
    // 古い元号も含める（貞観、延喜、天平など）- 個別にマッチ
    // パターン1: 1990年（平成2年）4月 → 1990年4月
    relevantContent = relevantContent.replace(/(\d{4})年[（(][^）)]+[）)][-\s]*(\d{1,2})月/g, '$1年$2月');
    // パターン2: 1990年（平成2年）-4月 → 1990年4月
    relevantContent = relevantContent.replace(/(\d{4})年[（(][^）)]+[）)][-\s]+(\d{1,2})月/g, '$1年$2月');
    // パターン3: （平成2年）1990年4月 → 1990年4月（和暦が前）
    const pattern3 = new RegExp(`[（(][^）)]*(?:${ERAS})[^）)]*[）)][-\\s]*(\\d{4})年(\\d{1,2})月`, 'g');
    relevantContent = relevantContent.replace(pattern3, '$1年$2月');
    // パターン4: 平成2年（1990年）4月 → 1990年4月（和暦が前、西暦がカッコ内）
    const pattern4 = new RegExp(`(?:${ERAS})\\d+年[（(](\\d{4})年[）)][-\\s]*(\\d{1,2})月`, 'g');
    relevantContent = relevantContent.replace(pattern4, '$1年$2月');
    // パターン5: 貞観9年（<a>867年</a>） → 867年（aタグを含むパターン）
    const pattern5 = new RegExp(`(?:${ERAS})\\d+年[（(]<a[^>]*>(\\d+)年</a>[）)]`, 'g');
    relevantContent = relevantContent.replace(pattern5, '$1年');
    // パターン6: （平成2年）のみを削除
    const pattern6 = new RegExp(`[（(][^）)]*(?:${ERAS})[^）)]*[）)][-\\s]*`, 'g');
    relevantContent = relevantContent.replace(pattern6, '');
    
    // 方法1: title属性から年月日を抽出
    const titleDatePattern = /title="(\d{4})年(\d{1,2})月(\d{1,2})日"/g;
    const titleYearMonthPattern = /title="(\d{4})年(\d{1,2})月"/g;
    const titleYearPattern = /title="(\d{4})年"/g;
    
    let titleMatch;
    
    // title="YYYY年MM月DD日"のパターン
    while ((titleMatch = titleDatePattern.exec(relevantContent)) !== null) {
        const year = titleMatch[1];
        const month = titleMatch[2].padStart(2, '0');
        const day = titleMatch[3];
        const dateStr = `${year}-${month}`;
        
        // 周辺のコンテキストを取得
        const startPos = Math.max(0, titleMatch.index - 200);
        const endPos = Math.min(relevantContent.length, titleMatch.index + 300);
        let context = relevantContent.substring(startPos, endPos);
        
        // 和暦を除去（複数のパターンに対応）- 古い元号も含める
        context = context.replace(/(\d{4})年[（(][^）)]+[）)][-\s]*(\d{1,2})月/g, '$1年$2月');
        const pattern2d = new RegExp(`[（(][^）)]*(?:${ERAS})[^）)]*[）)][-\\s]*(\\d{4})年(\\d{1,2})月`, 'g');
        context = context.replace(pattern2d, '$1年$2月');
        const pattern3d = new RegExp(`(?:${ERAS})\\d+年[（(](\\d{4})年[）)][-\\s]*(\\d{1,2})月`, 'g');
        context = context.replace(pattern3d, '$1年$2月');
        const pattern4d = new RegExp(`[（(][^）)]*(?:${ERAS})[^）)]*[）)][-\\s]*`, 'g');
        context = context.replace(pattern4d, '');
        
        // HTMLタグを除去
        const cleanContext = cleanDescription(context);
        
        // 説明文を抽出
        const sentences = cleanContext.split(/[。．\n]/);
        let description = sentences.length > 0 ? sentences[0].trim() : cleanContext.substring(0, 100);
        
        if (description.length > 200) {
            description = description.substring(0, 200) + '...';
        }
        
        // タイトルは説明の最初の15文字
           // HTMLタグを除去
        let eventTitle = cleanDescription(description.substring(0, 15));
        if (description.length > 15) {
            eventTitle += '...';
        }
        
        events.push({
            date: dateStr,
            title: eventTitle,
            description: description,
            category: '経歴',
            source: 'wikipedia',
            wikipedia_url: `https://ja.wikipedia.org/wiki/${encodeURIComponent(title)}`
            });
    }
    
    // title="YYYY年MM月"のパターン
    while ((titleMatch = titleYearMonthPattern.exec(relevantContent)) !== null) {
        const year = titleMatch[1];
        const month = titleMatch[2].padStart(2, '0');
        const dateStr = `${year}-${month}`;
        
        // 周辺のコンテキストを取得
        const startPos = Math.max(0, titleMatch.index - 200);
        const endPos = Math.min(relevantContent.length, titleMatch.index + 300);
        let context = relevantContent.substring(startPos, endPos);
        
        // 和暦を除去（複数のパターンに対応）- 古い元号も含める
        context = context.replace(/(\d{4})年[（(][^）)]+[）)][-\s]*(\d{1,2})月/g, '$1年$2月');
        const pattern2e = new RegExp(`[（(][^）)]*(?:${ERAS})[^）)]*[）)][-\\s]*(\\d{4})年(\\d{1,2})月`, 'g');
        context = context.replace(pattern2e, '$1年$2月');
        const pattern3e = new RegExp(`(?:${ERAS})\\d+年[（(](\\d{4})年[）)][-\\s]*(\\d{1,2})月`, 'g');
        context = context.replace(pattern3e, '$1年$2月');
        const pattern4e = new RegExp(`[（(][^）)]*(?:${ERAS})[^）)]*[）)][-\\s]*`, 'g');
        context = context.replace(pattern4e, '');
        
        // HTMLタグを除去
        const cleanContext = cleanDescription(context);
        
        // 説明文を抽出
        const sentences = cleanContext.split(/[。．\n]/);
        let description = sentences.length > 0 ? sentences[0].trim() : cleanContext.substring(0, 100);
        
        if (description.length > 200) {
            description = description.substring(0, 200) + '...';
        }
        
        // タイトルは説明の最初の15文字
        let eventTitle = description.substring(0, 15);
        if (description.length > 15) {
            eventTitle += '...';
        }
        
        events.push({
            date: dateStr,
            title: eventTitle,
            description: description,
            category: '経歴',
            source: 'wikipedia',
            wikipedia_url: `https://ja.wikipedia.org/wiki/${encodeURIComponent(title)}`
        });
    }
    
    // title="YYYY年"のパターン（月はxxとする）
    while ((titleMatch = titleYearPattern.exec(relevantContent)) !== null) {
        const year = titleMatch[1];
        let month = 'xx'; // デフォルト
        let dateStr = `${year}-${month}`;
        
        // </a>タグの後ろから</p>タグまたは次の日付までの内容を取得
        const afterLinkPos = relevantContent.indexOf('</a>', titleMatch.index);
        
        if (afterLinkPos !== -1) {
            // </a>の後ろから開始
            const startPos = afterLinkPos + 4; // '</a>'の長さ分進める
            
            // </p>タグの位置を検索
            const closingPPos = relevantContent.indexOf('</p>', startPos);
                
                // 次の日付パターンの位置を検索（YYYY年MM月またはYYYY年）
                const nextDatePattern = /\d{4}年(\d{1,2}月)?/g;
                nextDatePattern.lastIndex = startPos;
                const nextDateMatch = nextDatePattern.exec(relevantContent);
                
                let endPos;
                if (closingPPos !== -1 ) {
                    // </p>が見つかった場合
                    endPos = closingPPos;
                } else if (nextDateMatch && nextDateMatch.index > startPos) {
                    // 次の日付が見つかった場合
                    endPos = nextDateMatch.index;
                } else {
                    // どちらも見つからない場合は300文字まで
                    endPos = Math.min(relevantContent.length, startPos + 300);
                }
                
                let afterLinkContent = relevantContent.substring(startPos, endPos);
                
                // 和暦を除去（複数のパターンに対応）- 古い元号も含める
                afterLinkContent = afterLinkContent.replace(/(\d{4})年[（(][^）)]+[）)][-\s]*(\d{1,2})月/g, '$1年$2月');
                const pattern2c = new RegExp(`[（(][^）)]*(?:${ERAS})[^）)]*[）)][-\\s]*(\\d{4})年(\\d{1,2})月`, 'g');
                afterLinkContent = afterLinkContent.replace(pattern2c, '$1年$2月');
                const pattern3c = new RegExp(`(?:${ERAS})\\d+年[（(](\\d{4})年[）)][-\\s]*(\\d{1,2})月`, 'g');
                afterLinkContent = afterLinkContent.replace(pattern3c, '$1年$2月');
                const pattern4c = new RegExp(`[（(][^）)]*(?:${ERAS})[^）)]*[）)][-\\s]*`, 'g');
                afterLinkContent = afterLinkContent.replace(pattern4c, '');
                
                // HTMLタグを除去
                const cleanContext = cleanDescription(afterLinkContent);
                
                // 説明文を抽出
                const sentences = cleanContext.split(/[。．\n]/);
                let description = '';
                
                // 最初の有効な文を取得
                for (const sentence of sentences) {
                    const trimmed = sentence.trim();
                    if (trimmed.length > 10) { // 10文字以上の文のみ
                        description = trimmed;
                        break;
                    }
                }
                
                // 有効な説明が見つからない場合は全体を使用
                if (!description) {
                    description = cleanContext.substring(0, 100);
                }
                
                // 先頭の"）"や句読点を除去
                description = description.replace(/^[）、。，．-\s]+/, '');
                // 先頭の"に、"と"は、"と"を"と"の『"を除去
                description = description.replace(/^[に、]+/, '');
                description = description.replace(/^[は、]+/, '');
                description = description.replace(/^[を、]+/, '');
                description = description.replace(/^[の『]+/, '『');
                
                // 先頭が月日または月の場合、日付を更新
                const monthDayMatch = description.match(/^(\d{1,2})月(\d{1,2})日/);
                const monthOnlyMatch = description.match(/^(\d{1,2})月/);
                
                if (monthDayMatch) {
                    // 月日が見つかった場合
                    month = monthDayMatch[1].padStart(2, '0');
                    dateStr = `${year}-${month}`;
                    // 説明文から月日を除去
                    description = description.replace(/^\d{1,2}月\d{1,2}日[、\s]*/, '');
                } else if (monthOnlyMatch) {
                    // 月のみが見つかった場合
                    month = monthOnlyMatch[1].padStart(2, '0');
                    dateStr = `${year}-${month}`;
                    // 説明文から月を除去
                    description = description.replace(/^\d{1,2}月[、\s]*/, '');
                }
                
                if (description.length > 200) {
                    description = description.substring(0, 200) + '...';
                }
                
                // タイトルは説明の最初の15文字
                let eventTitle = description.substring(0, 15);
                if (description.length > 15) {
                    eventTitle += '...';
                }
                
                // 先頭の"）"や句読点を除去
                eventTitle = eventTitle.replace(/^[）、。，．-\s]+/, '');
                
                // 有効な内容がある場合のみ追加
                if (description.length > 10 && eventTitle.length > 0) {
                    events.push({
                        date: dateStr,
                        title: eventTitle,
                        description: description,
                        category: '経歴',
                        source: 'wikipedia',
                        wikipedia_url: `https://ja.wikipedia.org/wiki/${encodeURIComponent(title)}`
                    });
                }
        }
    }
    
    
    // 方法2: 段落内の年月パターンで検索（既存の方法）
    for (const paragraph of paragraphs) {
        // 和暦を除去（複数のパターンに対応）- 古い元号も含める
        let cleanedParagraph = paragraph.replace(/(\d{4})年[（(][^）)]+[）)][-\s]*(\d{1,2})月/g, '$1年$2月');
        const pattern3 = new RegExp(`[（(][^）)]*(?:${ERAS})[^）)]*[）)][-\\s]*(\\d{4})年(\\d{1,2})月`, 'g');
        cleanedParagraph = cleanedParagraph.replace(pattern3, '$1年$2月');
        const pattern4 = new RegExp(`(?:${ERAS})\\d+年[（(](\\d{4})年[）)][-\\s]*(\\d{1,2})月`, 'g');
        cleanedParagraph = cleanedParagraph.replace(pattern4, '$1年$2月');
        const pattern5p = new RegExp(`(?:${ERAS})\\d+年[（(]<a[^>]*>(\\d+)年</a>[）)]`, 'g');
        cleanedParagraph = cleanedParagraph.replace(pattern5p, '$1年');
        const pattern6 = new RegExp(`[（(][^）)]*(?:${ERAS})[^）)]*[）)][-\\s]*`, 'g');
        cleanedParagraph = cleanedParagraph.replace(pattern6, '');
        
        let match;
        const localDatePattern = /(\d{4})年(\d{1,2})月/g;
        
        while ((match = localDatePattern.exec(cleanedParagraph)) !== null) {
            const year = match[1];
            const month = match[2].padStart(2, '0');
            const dateStr = `${year}-${month}`;
            
            // 段落全体をクリーニング（和暦除去後）
            const cleanParagraph = cleanDescription(cleanedParagraph);
            
            // 日付を含む文を抽出
            const sentences = cleanParagraph.split(/[。．\n]/);
            let relevantSentence = '';
            
            for (const sentence of sentences) {
                if (sentence.includes(`${year}年${parseInt(month)}月`)) {
                    relevantSentence = sentence.trim();
                    break;
                }
            }
            
            if (!relevantSentence) {
                relevantSentence = cleanParagraph.substring(0, 100);
            }
            
            // タイトルを推測（最初の15文字）
            let eventTitle = relevantSentence.substring(0, 15);
            if (eventTitle.length < relevantSentence.length) {
                eventTitle += '...';
            }
            
            // 説明は文全体
            let eventDescription = relevantSentence;
            if (eventDescription.length > 200) {
                eventDescription = eventDescription.substring(0, 200) + '...';
            }
            
            events.push({
                date: dateStr,
                title: eventTitle,
                description: eventDescription,
                category: '経歴',
                source: 'wikipedia',
                wikipedia_url: `https://ja.wikipedia.org/wiki/${encodeURIComponent(title)}`
            });
            
            // 最大50件まで
            if (events.length >= 50) {
                break;
            }
        }
        
        // 年のみのパターンも検索（月がない場合）
        const yearOnlyPattern = /(\d{3,4})年/g;
        let yearMatch;
        
        while ((yearMatch = yearOnlyPattern.exec(cleanedParagraph)) !== null) {
            const year = yearMatch[1];
            
            // 2桁以下の年は除外（例：10年、99年）
            // 3桁の年（例：867年）は含める
            if (year.length < 3) continue;
            
            const dateStr = `${year}-xx`;
            
            // 段落全体をクリーニング
            const cleanParagraph = cleanDescription(cleanedParagraph);
            
            // 日付を含む文を抽出
            const sentences = cleanParagraph.split(/[。．\n]/);
            let relevantSentence = '';
            
            for (const sentence of sentences) {
                if (sentence.includes(`${year}年`)) {
                    relevantSentence = sentence.trim();
                    break;
                }
            }
            
            if (!relevantSentence || relevantSentence.length < 10) {
                continue;
            }
            
            // タイトルを推測（最初の15文字）
            let eventTitle = relevantSentence.substring(0, 15);
            if (eventTitle.length < relevantSentence.length) {
                eventTitle += '...';
            }
            
            // 説明は文全体
            let eventDescription = relevantSentence;
            if (eventDescription.length > 200) {
                eventDescription = eventDescription.substring(0, 200) + '...';
            }
            
            events.push({
                date: dateStr,
                title: eventTitle,
                description: eventDescription,
                category: '経歴',
                source: 'wikipedia',
                wikipedia_url: `https://ja.wikipedia.org/wiki/${encodeURIComponent(title)}`
            });
            
            // 最大50件まで
            if (events.length >= 50) {
                break;
            }
        }
        
        if (events.length >= 50) {
            break;
        }
    }
    
    return events;
}

/**
 * 人物の年表データを取得（メイン関数）
 * @param {string} personName - 人物名
 * @returns {Promise<Object>} { success: boolean, events: Array, message: string, imageUrl: string|null }
 */
async function fetchPersonTimeline(personName) {
    try {
        // 1. 人物を検索
        console.log(`Wikipedia検索: ${personName}`);
        const searchResult = await searchPerson(personName);
        
        if (!searchResult) {
            return {
                success: false,
                events: [],
                imageUrl: null,
                wikipediaUrl: null,
                message: `「${personName}」の記事が見つかりませんでした`
            };
        }
        
        console.log(`記事発見: ${searchResult.title}`);
        
        // Wikipedia URLを生成
        const wikipediaUrl = `https://ja.wikipedia.org/wiki/${encodeURIComponent(searchResult.title)}`;
        console.log(`Wikipedia URL: ${wikipediaUrl}`);
        
        // 2. 記事本文を取得
        const html = await fetchArticleContent(searchResult.title);
        
        // 3. 最初の画像を抽出
        const imageUrl = extractFirstImage(html);
        console.log(`画像URL: ${imageUrl || 'なし'}`);
        
        // 4. 年表データを抽出
        const events = extractTimelineData(html, searchResult.title);
        
        if (events.length === 0) {
            return {
                success: false,
                events: [],
                imageUrl: imageUrl,
                wikipediaUrl: wikipediaUrl,
                message: `「${personName}」の年表データを抽出できませんでした`
            };
        }
        
        // 日付順にソート
        events.sort((a, b) => a.date.localeCompare(b.date));
        
        // 最初のイベントのwikipedia_urlを使用（実際に使用されたページのURL）
        const actualWikipediaUrl = events.length > 0 && events[0].wikipedia_url ? events[0].wikipedia_url : wikipediaUrl;
        
        return {
            success: true,
            events: events,
            imageUrl: imageUrl,
            wikipediaUrl: actualWikipediaUrl,
            message: `${events.length}件の出来事を取得しました`
        };
        
    } catch (error) {
        console.error('Wikipedia連携エラー:', error);
        return {
            success: false,
            events: [],
            imageUrl: null,
            wikipediaUrl: null,
            message: `エラーが発生しました: ${error.message}`
        };
    }
}

module.exports = {
    searchPerson,
    fetchArticleContent,
    extractTimelineData,
    parseDate,
    cleanDescription,
    rateLimitedRequest,
    fetchPersonTimeline
};
