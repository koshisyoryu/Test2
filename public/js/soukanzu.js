    // URLパラメータから人物名を取得
    function getPersonNameFromURL() {
        const params = new URLSearchParams(window.location.search);
        return params.get('person');
    }

    // 既に処理した人物を記録（重複防止）
    const processedPersons = new Set();
    let nodeIdCounter = 0;
    const nodes = [];
    const edges = [];

    // 親等ごとの色
    const colors = {
        0: '#ff6b6b',  // 中心人物（赤）
        '1-parent': '#9775fa',  // 一親等-親（紫）
        '1-child': '#f97deb',   // 一親等-子（緑）
        '1-spouse': '#876369',  // 一親等-配偶者（黒に違い赤）
        2: '#51cf66',  // 二親等（緑）
        3: '#ffd43b'   // 三親等（黄）
    };

    // 親等ごとのサイズ
    const sizes = {
        0: 35,
        1: 25,
        2: 20,
        3: 15
    };

    /**
     * Wikipediaから人物情報を取得（HTML版）
     */
    async function fetchPersonInfo(personName) {
        try {
            // Wikipedia REST API でHTMLを取得
            const url = `https://ja.wikipedia.org/api/rest_v1/page/html/${encodeURIComponent(personName)}`;
            
            const response = await fetch(url);
            
            if (!response.ok) {
                console.log(`${personName}: ページが見つかりません`);
                return null;
            }

            const html = await response.text();
            
            // HTMLから人物情報テーブルを抽出（中心人物名を渡す）
            const relations = extractRelationsFromHTML(html, personName);
            
            return relations;
        } catch (error) {
            console.error(`${personName}の情報取得エラー:`, error);
            return null;
        }
    }

    /**
     * HTMLから人物関係を抽出
     */
    function extractRelationsFromHTML(html, centerPersonName) {
        const relations = {
            parents: [],      // 父母
            children: [],     // 子
            siblings: [],     // 兄弟姉妹
            spouse: [],       // 配偶者
            grandparents: [], // 祖父母
            grandchildren: [],// 孫
            greatGrandchildren: [], // 玄孫
            uncles: [],       // 叔父叔母
            nephews: []       // 甥姪
        };

        // DOMParserを使ってHTMLをパース
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');

        // 人物情報ボックス（infoboxクラスのテーブル）を探す
        const infoboxes = doc.querySelectorAll('table.infobox, table[class*="infobox"]');
        
        if (infoboxes.length === 0) {
            console.log('人物情報ボックスが見つかりません');
            return relations;
        }

        const infobox = infoboxes[0];
        const rows = infobox.querySelectorAll('tr');

        // 各行から情報を抽出
        rows.forEach(row => {
            const th = row.querySelector('th');
            const td = row.querySelector('td');

            if (!th || !td) return;

            const label = th.textContent.trim();

            // カッコ内の文字列を除去
            const removeParentheses = (text) => {
                return text.replace(/\([^)]*\)/g, '').replace(/（[^）]*）/g, '').trim();
            };
            
            // カッコ内の文字列のみかチェック（例：「（いとうひろぶみ）」）
            const isOnlyParentheses = (text) => {
                const trimmed = text.trim();
                return (trimmed.startsWith('(') && trimmed.endsWith(')')) ||
                        (trimmed.startsWith('（') && trimmed.endsWith('）'));
            };
                
            // tdから名前を抽出するヘルパー関数（カッコを先に除去してから処理）
            const extractNamesFromTd = (td, centerPersonName) => {
                const names = [];
                const excludeWords = [
                    '正室', '継室', '側室', '継父', '御台所', '後室', '前室',
                    '庶子', '養子', '嫡子', '養孫', 
                    '長女', '次女', '三女', '四女', '五女', '女子',
                    '長男', '次男', '三男', '四男', '五男',
                    '異父妹', '異父姉', '異父弟', '異父兄',
                    '先妻', '継妻', '後妻', 
                    '父', '母', '父親', '母親', 
                    '祖父', '祖母', '曾祖父', '曾祖母', 
                    '岳父', '岳母', '義父', '義母', '養父', '養母',
                    '兄', '弟', '姉', '妹', '夫', '妻', '子', '孫', '曾孫',
                    '大叔父', '義祖父', '従弟', '伯父', '娘婿', '叔父', '義叔父',
                    '高祖父', '養祖父', '義兄', 'なし', '婚約'
                ]; // 除外する単語（身分を表す言葉）
                
                // 役職・身分を表すキーワード（これらを含む文字列は除外）
                const positionKeywords = [
                    '大臣', '総理', '議員', '知事', '市長', '町長', '村長',
                    '大使', '公使', '領事', '参事官', '書記官', '長官', 
                    '将軍', '大将', '中将', '少将', '大佐', '中佐', '少佐',
                    // '天皇', '皇后', '皇太子', '親王', '内親王',
                    '藩主', '藩士', '家老', '奉行', '代官',
                    '社長', '会長', '理事', '取締役', '監査役',
                    '教授', '准教授', '講師', '助教',
                    '判事', '検事', '弁護士', '裁判官',
                    '医師', '博士', '学士', '修士',
                    '一覧参照', '諸説あり', 'を参照', '他の側室は', '養女等に関しては',
                    '諸系図', '下記', '参照'
                ];
                
                const seenNames = new Set(); // 重複を防ぐ
                
                // 役職・身分を含むかチェック
                const hasPositionKeyword = (text) => {
                    return positionKeywords.some(keyword => text.includes(keyword));
                };
                
                console.log('=== TD内容 ===');
                console.log('HTML（元）:', td.innerHTML);
                console.log('Text（元）:', td.textContent);
                console.log('中心人物:', centerPersonName);
                
                // 1. まずtd全体のHTMLからカッコ内を除去
                let cleanedHTML = td.innerHTML;
                cleanedHTML = cleanedHTML.replace(/\([^)]*\)/g, '').replace(/（[^）]*）/g, '');
                console.log('HTML（カッコ除去後）:', cleanedHTML);
                
                // 2. 一時的なdiv要素を作成してクリーンなHTMLをパース
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = cleanedHTML;
                
                console.log('Text（カッコ除去後）:', tempDiv.textContent);
                
                // 中心人物の姓と名を分離
                const centerPersonParts = centerPersonName.split(/\s+/);
                const centerPersonLastName = centerPersonParts.length > 1 ? centerPersonParts[centerPersonParts.length - 1] : '';
                
                // 3. aタグから名前を抽出（直後のテキストノードも確認）
                const links = tempDiv.querySelectorAll('a');
                console.log('aタグの数:', links.length);
                links.forEach(link => {
                    let name = link.textContent.trim();
                    console.log('aタグから:', name);
                    
                    // 空文字の場合は除外
                    if (!name || name.length === 0) {
                        console.log('  → 空文字のため除外');
                        return;
                    }
                    
                    // 先頭の関係性を示す単語を除去（「母：」「父：」など）
                    name = name.replace(/^[父母祖兄弟姉妹子孫夫妻配偶者養継側正御台所岳義][：:]/g, '').trim();
                    console.log('  関係性除去後:', name);
                    
                    // 記号を除去（：、・など）
                    name = name.replace(/[：:・、，。]/g, '').trim();
                    console.log('  記号除去後:', name);
                    
                    // 記号除去後に空文字になった場合は除外
                    if (!name || name.length === 0) {
                        console.log('  → 記号除去後に空文字のため除外');
                        return;
                    }
                    
                    // aタグの直後のテキストノードを確認（「の娘」「の息子」など）
                    const nextSibling = link.nextSibling;
                    if (nextSibling && nextSibling.nodeType === Node.TEXT_NODE) {
                        const nextText = nextSibling.textContent.trim();
                        console.log('  次のテキストノード:', nextText);
                        
                        // 「の娘」「の息子」「の子」「の養女」「の養子」などで始まる場合は結合
                        const suffixMatch = nextText.match(/^の[娘息子孫女男養]/);
                        if (suffixMatch) {
                            // 「の養」の場合は「の養女」「の養子」まで取得
                            if (suffixMatch[0] === 'の養') {
                                const extendedMatch = nextText.match(/^の養[女子]/);
                                if (extendedMatch) {
                                    const suffix = extendedMatch[0];
                                    name = name + suffix;
                                    console.log('  → 結合後（養女/養子）:', name);
                                } else {
                                    const suffix = suffixMatch[0];
                                    name = name + suffix;
                                    console.log('  → 結合後:', name);
                                }
                            } else {
                                const suffix = suffixMatch[0];
                                name = name + suffix;
                                console.log('  → 結合後:', name);
                            }
                        }
                    }
                    
                    // 中心人物と同じ名前、または姓なしの名前が中心人物の一部と一致する場合は除外
                    const isCenterPerson = name === centerPersonName || 
                                          (centerPersonLastName && name === centerPersonLastName) ||
                                          centerPersonName.includes(name);
                    
                    // 数字を含む場合は除外
                    const hasNumber = /\d/.test(name);
                    
                    // 役職・身分を含む場合は除外
                    const isPosition = hasPositionKeyword(name);
                    
                    if (name && !name.startsWith('[') && name.length > 1 && 
                        !excludeWords.includes(name) && !isCenterPerson && !hasNumber && !isPosition) {
                        if (!seenNames.has(name)) {
                            names.push(name);
                            seenNames.add(name);
                            console.log('  → 追加:', name);
                        }
                    } else {
                        console.log('  → 除外:', name, '理由:', 
                                  isCenterPerson ? '中心人物' : 
                                  hasNumber ? '数字を含む' :
                                  isPosition ? '役職・身分' :
                                  excludeWords.includes(name) ? '除外単語' : 'その他');
                    }
                });
                
                // 4. テキストノードから名前を抽出（aタグに含まれていない名前）
                const processNode = (node) => {
                    if (node.nodeType === Node.TEXT_NODE) {
                        const text = node.textContent;
                        console.log('テキストノード:', text);
                        
                        // 「の娘」「の息子」「の養女」「の養子」などで始まる場合はスキップ（既にaタグと結合済み）
                        if (/^の[娘息子孫女男]/.test(text.trim()) || /^の養[女子]/.test(text.trim())) {
                            console.log('  → aタグと結合済みのためスキップ');
                            return;
                        }
                        
                        // カンマ、中黒などで分割
                        const parts = text.split(/[、・]/);
                        parts.forEach(part => {
                            let name = part.trim();
                            console.log('  分割後:', name);
                            
                            // 先頭の関係性を示す単語を除去（「母：」「父：」など）
                            name = name.replace(/^[父母祖兄弟姉妹子孫夫妻配偶者養継側正御台所岳義][：:]/g, '').trim();
                            console.log('  関係性除去後:', name);
                            
                            // 記号を除去（：、・など）
                            name = name.replace(/[：:・、，。]/g, '').trim();
                            console.log('  記号除去後:', name);
                            
                            // 空文字の場合は除外
                            if (!name || name.length === 0) {
                                console.log('    → 空文字のため除外');
                                return;
                            }
                            
                            // 「の娘」「の息子」「の養女」「の養子」などの場合は除外
                            if (/^の[娘息子孫女男]/.test(name) || /^の養[女子]/.test(name)) {
                                console.log('    → 接尾辞のみのため除外');
                                return;
                            }
                            
                            // 中心人物と同じ名前、または姓なしの名前が中心人物の一部と一致する場合は除外
                            const isCenterPerson = name === centerPersonName || 
                                                  (centerPersonLastName && name === centerPersonLastName) ||
                                                  centerPersonName.includes(name);
                            
                            // 数字を含む場合は除外
                            const hasNumber = /\d/.test(name);
                            
                            // 役職・身分を含む場合は除外
                            const isPosition = hasPositionKeyword(name);
                            
                            // 1文字以上で、数字を含まず、役職でなく、除外単語でなく、中心人物でなく、まだ追加されていない場合
                            if (name.length >= 1 && !hasNumber && !isPosition &&
                                !excludeWords.includes(name) && !isCenterPerson && !seenNames.has(name)) {
                                names.push(name);
                                seenNames.add(name);
                                console.log('    → 追加:', name);
                            } else if (name.length >= 1) {
                                console.log('    → 除外:', name, '理由:', 
                                          isCenterPerson ? '中心人物' :
                                          hasNumber ? '数字を含む' :
                                          isPosition ? '役職・身分' :
                                          excludeWords.includes(name) ? '除外単語' : 
                                          seenNames.has(name) ? '重複' : 'その他');
                            }
                        });
                    } else if (node.nodeType === Node.ELEMENT_NODE) {
                        // 要素ノードの場合（aタグ以外）、子ノードを再帰的に処理
                        if (node.tagName !== 'A') {
                            node.childNodes.forEach(child => processNode(child));
                        }
                    }
                };
                
                // tempDivの全ての子ノードを処理
                tempDiv.childNodes.forEach(node => processNode(node));
                
                console.log('最終結果:', names);
                return names;
            };

            // ラベルに基づいて分類
            let targetArray = null;
            
            // 「親族」ラベルの場合は、td内の関係性接頭辞を解析
            if (label === '親族' || label.includes('親族')) {
                console.log('=== 親族ラベルを処理中 ===');
                console.log('TD HTML:', td.innerHTML.substring(0, 200));
                
                // li要素を探す（NavFrame内にある）
                const liElements = td.querySelectorAll('li');
                console.log('li要素数:', liElements.length);
                
                liElements.forEach((li, liIndex) => {
                    console.log(`\n--- li要素 ${liIndex} を処理中 ---`);
                    const childNodes = Array.from(li.childNodes);
                    console.log('childNodes数:', childNodes.length);
                    
                    for (let i = 0; i < childNodes.length; i++) {
                        const node = childNodes[i];
                        
                        if (node.nodeType === Node.TEXT_NODE) {
                            const text = node.textContent.trim();
                            if (!text) continue;
                            
                            console.log('テキストノード内容:', text);
                            
                            // 関係性接頭辞を検出（より具体的なものを先にチェック）
                            // 四親等は除外
                            let relationshipType = null;
                            if (text.includes('高祖父・') || text.includes('高祖父:') || text.includes('高祖父：') ||
                                text.includes('高祖母・') || text.includes('高祖母:') || text.includes('高祖母：') ||
                                text.includes('玄孫・') || text.includes('玄孫:') || text.includes('玄孫：') ||
                                text.includes('いとこ・') || text.includes('従兄弟・') || text.includes('従姉妹・') ||
                                text.includes('大叔父・') || text.includes('大叔母・')) {
                                console.log('→ 四親等を検出（除外）');
                                relationshipType = null; // 四親等は除外
                            } else if (text.includes('曾祖父・') || text.includes('曾祖父:') || text.includes('曾祖父：') ||
                                text.includes('養祖父・') || text.includes('義祖父・')) {
                                relationshipType = 'grandparents'; // 曾祖父も祖父母として扱う
                                console.log('→ 曾祖父を検出');
                            } else if (text.includes('曾祖母・') || text.includes('曾祖母:') || text.includes('曾祖母：')) {
                                relationshipType = 'grandparents';
                                console.log('→ 曾祖母を検出');
                            } else if (text.includes('祖父・') || text.includes('祖父:') || text.includes('祖父：')) {
                                relationshipType = 'grandparents';
                                console.log('→ 祖父を検出');
                            } else if (text.includes('祖母・') || text.includes('祖母:') || text.includes('祖母：')) {
                                relationshipType = 'grandparents';
                                console.log('→ 祖母を検出');
                            } else if (text.includes('父・') || text.includes('父:') || text.includes('父：') || text.includes('父親')) {
                                relationshipType = 'parents';
                                console.log('→ 父を検出');
                            } else if (text.includes('母・') || text.includes('母:') || text.includes('母：') || text.includes('母親')) {
                                relationshipType = 'parents';
                                console.log('→ 母を検出');
                            } else if (text.includes('養孫・') || text.includes('養孫:') || text.includes('養孫：')) {
                                relationshipType = 'grandchildren';
                                console.log('→ 養孫を検出');
                            } else if (text.includes('孫・') || text.includes('孫:') || text.includes('孫：')) {
                                relationshipType = 'grandchildren';
                                console.log('→ 孫を検出');
                            } else if (text.includes('子・') || text.includes('子:') || text.includes('子：')) {
                                relationshipType = 'children';
                                console.log('→ 子を検出');
                            } else if (text.includes('兄弟・') || text.includes('姉妹・')) {
                                relationshipType = 'siblings';
                                console.log('→ 兄弟姉妹を検出');
                            } else if (text.includes('配偶者・') || text.includes('妻・') || text.includes('夫・')) {
                                relationshipType = 'spouse';
                                console.log('→ 配偶者を検出');
                            } else if (text.includes('叔父・') || text.includes('叔母・')) {
                                relationshipType = 'uncles';
                                console.log('→ 叔父叔母を検出');
                            } else if (text.includes('甥・') || text.includes('姪・')) {
                                relationshipType = 'uncles';
                                console.log('→ 甥姪を検出');
                            }
                            
                            // 関係性が見つかった場合、次のaタグを探す
                            if (relationshipType) {
                                console.log('関係性検出:', relationshipType, '次のノードを探索中...');
                                for (let j = i + 1; j < childNodes.length; j++) {
                                    const nextNode = childNodes[j];
                                    console.log(`  次のNode ${j}:`, nextNode.nodeType, nextNode.nodeName);
                                    
                                    if (nextNode.nodeType === Node.ELEMENT_NODE && nextNode.tagName === 'A') {
                                        const rawName = nextNode.textContent.trim();
                                        console.log('  → aタグ発見:', rawName);
                                        
                                        // カッコ内を除去
                                        let name = rawName.replace(/\([^)]*\)/g, '').replace(/（[^）]*）/g, '').trim();
                                        console.log('  → カッコ除去後:', name);
                                        
                                        // カッコ除去後に空文字になった場合は除外
                                        if (!name || name.length === 0) {
                                            console.log('  → カッコ除去後に空文字のため除外');
                                            break;
                                        }
                                        
                                        // 基本的な除外チェック
                                        const hasNumber = /\d/.test(name);
                                        const isCenterPerson = name === centerPersonName || centerPersonName.includes(name);
                                        
                                        console.log('  → チェック: hasNumber=', hasNumber, 'isCenterPerson=', isCenterPerson);
                                        
                                        if (name && name.length > 1 && !hasNumber && !isCenterPerson) {
                                            relations[relationshipType].push(name);
                                            console.log('  ✓ 追加成功:', name, 'to', relationshipType);
                                        } else {
                                            console.log('  ✗ 除外:', name);
                                        }
                                        break; // 次のaタグを見つけたらループを抜ける
                                    } else if (nextNode.nodeType === Node.ELEMENT_NODE && nextNode.tagName === 'BR') {
                                        // brタグは無視して次へ
                                        console.log('  → BRタグをスキップ');
                                        continue;
                                    } else if (nextNode.nodeType === Node.TEXT_NODE && nextNode.textContent.trim()) {
                                        // 次のテキストノードが来たら終了
                                        console.log('  → 次のテキストノードに到達、探索終了');
                                        break;
                                    }
                                }
                            }
                        }
                    }
                });
                
                console.log('=== 親族ラベル処理完了 ===');
                // 親族ラベルは個別処理したのでtargetArrayはnull
                targetArray = null;
            } else if (label.includes('父') || label.includes('父親') || 
                       label.includes('継父') || label.includes('先父') || label.includes('後父')) {
                console.log('=== 父ラベルを処理中 ===');
                console.log('Label:', label);
                console.log('TD HTML:', td.innerHTML);
                console.log('TD Text:', td.textContent);
                targetArray = relations.parents;
            } else if (label.includes('母') || label.includes('母親')) {
                console.log('=== 母ラベルを処理中 ===');
                console.log('Label:', label);
                console.log('TD HTML:', td.innerHTML);
                console.log('TD Text:', td.textContent);
                targetArray = relations.parents;
            } else if (label.includes('子') || label.includes('子女') || label.includes('子供') || 
                       label.includes('長女') || label.includes('次女') || label.includes('三女') || 
                       label.includes('長男') || label.includes('次男') || label.includes('三男') ||
                       label.includes('養子')) {
                targetArray = relations.children;
            } else if (label.includes('兄弟') || label.includes('姉妹') || label.includes('義兄')) {
                targetArray = relations.siblings;
            } else if (label.includes('配偶者') || label.includes('妻') || label.includes('先妻') || 
                       label.includes('後妻') || label.includes('継妻') || label.includes('夫') || 
                       label.includes('正室') || label.includes('継室') || label.includes('側室')) {
                targetArray = relations.spouse;
            } else if (label.includes('祖父') || label.includes('祖母')) {
                targetArray = relations.grandparents;
            } else if (label.includes('玄孫')) {
                targetArray = relations.greatGrandchildren;
            } else if (label.includes('孫') || label.includes('養孫')) {
                targetArray = relations.grandchildren;
            }

            // 該当する配列に名前を追加
            if (targetArray) {
                const names = extractNamesFromTd(td, centerPersonName);
                targetArray.push(...names);
            }
        });

        console.log(`抽出結果:`, relations);
        return relations;
    }

    /**
     * 人物ノードを追加
     */
    function addPersonNode(personName, degree, label = null) {
        if (processedPersons.has(personName)) {
            // 既に追加済みの場合はそのIDを返す
            const existingNode = nodes.find(n => n.label === personName);
            return existingNode ? existingNode.id : null;
        }

        const nodeId = nodeIdCounter++;
        processedPersons.add(personName);

        nodes.push({
            id: nodeId,
            label: label || personName,
            title: personName, // ツールチップ
            color: colors[degree] || '#adb5bd',
            size: sizes[typeof degree === 'string' ? parseInt(degree.split('-')[0]) : degree] || 15,
            font: { 
                size: degree === 0 ? 20 : 14,
                color: degree === ' #333'
            },
            borderWidth: 2,
            borderColor: degree === 0 ? '#c92a2a' : '#495057'
        });

        return nodeId;
    }

    /**
     * エッジを追加
     */
    function addEdge(fromId, toId, label = '') {
        edges.push({
            from: fromId,
            to: toId,
            label: label,
            color: { color: '#adb5bd' },
            width: 2,
            font: { size: 10, align: 'middle' }
        });
    }

    /**
     * 相関図を作成
     */
    async function createGraph(name) {
        const status = document.getElementById('status');
        const title = document.getElementById('title');
        
        if (!name) {
            status.textContent = "エラー: 人物名が指定されていません";
            return;
        }

        // タイトルを更新
        title.textContent = `${name}の相関図（三親等まで）`;

        // 初期化
        processedPersons.clear();
        nodeIdCounter = 0;
        nodes.length = 0;
        edges.length = 0;

        status.textContent = "検索中...";

        try {
            // 中心人物（0親等）
            const centerNodeId = addPersonNode(name, 0);
            status.textContent = `「${name}」の情報を取得中...`;
            
            const centerRelations = await fetchPersonInfo(name);
            
            if (!centerRelations) {
                status.textContent = `「${name}」の記事が見つかりませんでした`;
                return;
            }

            // 子孫として追加された人物を記録（親や祖父母として重複追加しない）
            const descendantsSet = new Set();
            descendantsSet.add(name); // 中心人物も追加
            
            // 子孫を先に名前だけセットに記録
            for (const child of centerRelations.children) {
                descendantsSet.add(child);
            }
            for (const grandchild of centerRelations.grandchildren) {
                descendantsSet.add(grandchild);
            }
            
            console.log('子孫セット:', Array.from(descendantsSet));

            // 一親等: 子を先に追加
            for (const child of centerRelations.children) {
                const childId = addPersonNode(child, '1-child');
                if (childId !== null) {
                    addEdge(centerNodeId, childId, '子');
                    
                    // 子の配偶者と子供を取得（二親等・三親等）
                    status.textContent = `「${child}」の情報を取得中...`;
                    const childRelations = await fetchPersonInfo(child);
                    if (childRelations) {
                        // 子の配偶者（義理の子）
                        for (const childSpouse of childRelations.spouse) {
                            if (!processedPersons.has(childSpouse)) {
                                const spouseId = addPersonNode(childSpouse, 2);
                                if (spouseId !== null) {
                                    addEdge(childId, spouseId, '配偶者');
                                }
                            }
                        }
                        
                        // 子の子供（孫）
                        for (const grandchild of childRelations.children) {
                            if (!processedPersons.has(grandchild)) {
                                const gcId = addPersonNode(grandchild, 2);
                                if (gcId !== null) {
                                    addEdge(childId, gcId, '子');
                                    addEdge(centerNodeId, gcId, '孫');
                                }
                            }
                        }
                    }
                }
            }

            // 二親等: 孫（中心人物のページに直接記載されている場合）
            for (const grandchild of centerRelations.grandchildren) {
                if (!processedPersons.has(grandchild)) {
                    const gcId = addPersonNode(grandchild, 2);
                    if (gcId !== null) {
                        addEdge(centerNodeId, gcId, '孫');
                    }
                }
            }

            // 一親等: 父母を追加
            for (const parent of centerRelations.parents) {
                console.log(`親を処理中: ${parent}`);
                // 子孫として既に追加されている場合はスキップ
                if (descendantsSet.has(parent)) {
                    console.log(`${parent}は子孫として既に追加済みのためスキップ`);
                    continue;
                }
                
                console.log(`${parent}を親として追加`);
                const parentId = addPersonNode(parent, '1-parent');
                if (parentId !== null) {
                    addEdge(centerNodeId, parentId, '親');
                    
                    // 親の親族情報を取得（祖父母・叔父叔母）
                    status.textContent = `「${parent}」の情報を取得中...`;
                    const parentRelations = await fetchPersonInfo(parent);
                    if (parentRelations) {
                        // 親の親（祖父母）
                        for (const grandparent of parentRelations.parents) {
                            if (!processedPersons.has(grandparent) && !descendantsSet.has(grandparent)) {
                                const gpId = addPersonNode(grandparent, 2);
                                if (gpId !== null) {
                                    addEdge(parentId, gpId, '親');
                                    addEdge(centerNodeId, gpId, '祖父母');
                                }
                            }
                        }
                        
                        // 親の配偶者（もう一方の親）
                        for (const parentSpouse of parentRelations.spouse) {
                            if (!processedPersons.has(parentSpouse) && !descendantsSet.has(parentSpouse)) {
                                const spouseId = addPersonNode(parentSpouse, '1-parent');
                                if (spouseId !== null) {
                                    addEdge(parentId, spouseId, '配偶者');
                                    addEdge(centerNodeId, spouseId, '親');
                                }
                            }
                        }
                        
                        // 親の兄弟姉妹（叔父叔母）
                        for (const uncle of parentRelations.siblings) {
                            if (!processedPersons.has(uncle)) {
                                const uncleId = addPersonNode(uncle, 3);
                                if (uncleId !== null) {
                                    addEdge(parentId, uncleId, '兄弟姉妹');
                                }
                            }
                        }
                    }
                }
            }

            // 二親等: 祖父母（中心人物のページに直接記載されている場合）
            for (const grandparent of centerRelations.grandparents) {
                if (!processedPersons.has(grandparent)) {
                    const gpId = addPersonNode(grandparent, 2);
                    if (gpId !== null) {
                        addEdge(centerNodeId, gpId, '祖父母');
                        
                        // 祖父母の配偶者（もう一方の祖父母）
                        status.textContent = `「${grandparent}」の情報を取得中...`;
                        const gpRelations = await fetchPersonInfo(grandparent);
                        if (gpRelations) {
                            for (const gpSpouse of gpRelations.spouse) {
                                if (!processedPersons.has(gpSpouse)) {
                                    const spouseId = addPersonNode(gpSpouse, 2);
                                    if (spouseId !== null) {
                                        addEdge(gpId, spouseId, '配偶者');
                                        addEdge(centerNodeId, spouseId, '祖父母');
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // 一親等: 配偶者
            for (const spouse of centerRelations.spouse) {
                const spouseId = addPersonNode(spouse, '1-spouse');
                if (spouseId !== null) {
                    addEdge(centerNodeId, spouseId, '配偶者');
                    
                    // 配偶者の親（義理の親）
                    status.textContent = `「${spouse}」の情報を取得中...`;
                    const spouseRelations = await fetchPersonInfo(spouse);
                    if (spouseRelations) {
                        for (const spouseParent of spouseRelations.parents) {
                            if (!processedPersons.has(spouseParent)) {
                                const parentId = addPersonNode(spouseParent, 2);
                                if (parentId !== null) {
                                    addEdge(spouseId, parentId, '義両親');
                                }
                            }
                        }
                    }
                }
            }

            // 二親等: 兄弟姉妹
            for (const sibling of centerRelations.siblings) {
                const sibId = addPersonNode(sibling, 2);
                if (sibId !== null) {
                    addEdge(centerNodeId, sibId, '兄弟姉妹');
                    
                    // 兄弟姉妹の配偶者と子供（甥姪）
                    status.textContent = `「${sibling}」の情報を取得中...`;
                    const siblingRelations = await fetchPersonInfo(sibling);
                    if (siblingRelations) {
                        // 兄弟姉妹の配偶者
                        for (const siblingSpouse of siblingRelations.spouse) {
                            if (!processedPersons.has(siblingSpouse)) {
                                const spouseId = addPersonNode(siblingSpouse, 2);
                                if (spouseId !== null) {
                                    addEdge(sibId, spouseId, '配偶者');
                                }
                            }
                        }
                        
                        // 兄弟姉妹の子供（甥姪）
                        for (const nephew of siblingRelations.children) {
                            if (!processedPersons.has(nephew)) {
                                const nephewId = addPersonNode(nephew, 3);
                                if (nephewId !== null) {
                                    addEdge(sibId, nephewId, '子');
                                }
                            }
                        }
                    }
                }
            }

            // 図の描画
            if (nodes.length === 1) {
                status.textContent = `「${name}」の親族情報が見つかりませんでした`;
            } else {
                const container = document.getElementById('network');
                const graphData = {
                    nodes: new vis.DataSet(nodes),
                    edges: new vis.DataSet(edges)
                };
                const options = {
                    nodes: { 
                        shape: 'dot'
                    },
                    edges: {
                        smooth: {
                            type: 'continuous'
                        }
                    },
                    physics: { 
                        stabilization: {
                            iterations: 300
                        },
                        barnesHut: { 
                            gravitationalConstant: -5000,
                            springLength: 200,
                            springConstant: 0.02
                        }
                    },
                    interaction: {
                        hover: true,
                        tooltipDelay: 100
                    },
                    layout: {
                        hierarchical: {
                            enabled: false
                        }
                    }
                };
                
                const network = new vis.Network(container, graphData, options);
                
                // ノードクリックイベント：index.htmlに戻ってその人物を検索
                network.on('click', function(params) {
                    if (params.nodes.length > 0) {
                        const nodeId = params.nodes[0];
                        const clickedNode = nodes.find(n => n.id === nodeId);
                        if (clickedNode) {
                            const personName = clickedNode.label;
                            // index.htmlに人物名をパラメータとして渡す
                            window.location.href = `/?search=${encodeURIComponent(personName)}`;
                        }
                    }
                });
                
                status.textContent = `「${name}」の相関図を表示中（${nodes.length}人）`;
            }

        } catch (error) {
            console.error("エラーが発生しました:", error);
            status.textContent = "エラーが発生しました";
        }
    }

    // ページ読み込み時に自動実行
    window.addEventListener('DOMContentLoaded', () => {
        const personName = getPersonNameFromURL();
        
        // 戻るボタンのイベントリスナーを設定
        const backButton = document.getElementById('back-button');
        if (backButton && personName) {
            backButton.href = `/?search=${encodeURIComponent(personName)}`;
        } else if (backButton) {
            backButton.href = '/';
        }
        
        if (personName) {
            createGraph(personName);
        } else {
            document.getElementById('status').textContent = "エラー: 人物名が指定されていません";
        }
    });
