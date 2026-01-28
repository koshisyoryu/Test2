const wiki = require('./wikipedia.js');

async function test() {
    console.log('=== 菅原道真の段落確認 ===\n');
    
    const searchResult = await wiki.searchPerson('菅原道真');
    let html = await wiki.fetchArticleContent(searchResult.title);
    
    // パターン5を適用
    const eras = '明治|大正|昭和|平成|令和|貞観|延喜|天平|承和|仁寿|斉衡|天安|貞元|元慶|仁和|寛平|昌泰|延長|承平|天慶|天暦|天徳|応和|康保|安和|天禄|天延|天元|永観|寛和|永延|永祚|正暦|長徳|長保|寛弘|長和|寛仁|治安|万寿|長元|長暦|長久|寛徳|永承|天喜|康平|治暦|延久|承保|承暦|嘉保|永長|承徳|康和|長治|嘉承|天仁|天永|永久|元永|保安|天治|大治|天承|長承|保延|永治|康治|天養|久安|仁平|久寿|保元|平治|永暦|応保|長寛|永万|仁安|嘉応|承安|安元|治承|養和|寿永|元暦|文治|建久|正治|建仁|元久|建永|承元|建暦|建保|承久|貞応|元仁|嘉禄|安貞|寛喜|貞永|天福|文暦|嘉禎|暦仁|延応|仁治|寛元|宝治|建長|康元|正嘉|正元|文応|弘長|文永|建治|弘安|正応|永仁|正安|乾元|嘉元|徳治|延慶|応長|正和|文保|元応|元亨|正中|嘉暦|元徳|元弘|建武|延元|興国|正平|建徳|文中|天授|康暦|永徳|至徳|嘉慶|康応|明徳|応永|正長|永享|嘉吉|文安|宝徳|享徳|康正|長禄|寛正|文正|応仁|文明|長享|延徳|明応|文亀|永正|大永|享禄|天文|弘治|永禄|元亀|天正|文禄|慶長|元和|寛永|正保|慶安|承応|明暦|万治|寛文|延宝|天和|貞享|元禄|宝永|正徳|享保|元文|寛保|延享|寛延|宝暦|明和|安永|天明|寛政|享和|文化|文政|天保|弘化|嘉永|安政|万延|文久|慶応';
    const pattern5 = new RegExp(`(?:${eras})\\d+年[（(]<a[^>]*>(\\d+)年</a>[）)]`, 'g');
    html = html.replace(pattern5, '$1年');
    
    // 脚注セクションまでを抽出
    const excludeSections = ['脚注', '注釈', '出典', '参考文献', '関連項目', '外部リンク'];
    const sectionPattern = /<h[23][^>]*>(.*?)<\/h[23]>/gi;
    const sections = [];
    let match;
    
    while ((match = sectionPattern.exec(html)) !== null) {
        const sectionTitle = match[1].replace(/<[^>]*>/g, '').trim();
        const sectionStart = match.index;
        sections.push({ title: sectionTitle, start: sectionStart });
    }
    
    let excludeStart = html.length;
    for (const section of sections) {
        if (excludeSections.some(keyword => section.title.includes(keyword))) {
            excludeStart = Math.min(excludeStart, section.start);
            break;
        }
    }
    
    const relevantContent = html.substring(0, excludeStart);
    
    // pタグとliタグから抽出
    const paragraphs = [];
    
    const pPattern = /<p[^>]*>(.*?)<\/p>/gs;
    let pMatch;
    while ((pMatch = pPattern.exec(relevantContent)) !== null) {
        paragraphs.push(pMatch[1]);
    }
    
    const liPattern = /<li[^>]*>(.*?)<\/li>/gs;
    let liMatch;
    while ((liMatch = liPattern.exec(relevantContent)) !== null) {
        const liContent = liMatch[1];
        if (/\d{3,4}年/.test(liContent)) {
            paragraphs.push(liContent);
        }
    }
    
    console.log('段落数:', paragraphs.length);
    
    // 867年を含む段落を探す
    const paragraphsWith867 = paragraphs.filter(p => p.includes('867年'));
    console.log('867年を含む段落:', paragraphsWith867.length);
    
    if (paragraphsWith867.length > 0) {
        console.log(`\n867年を含む段落（全${paragraphsWith867.length}件）:`);
        paragraphsWith867.forEach((p, i) => {
            console.log(`\n--- 段落 ${i+1} ---`);
            const cleanP = wiki.cleanDescription(p);
            console.log(cleanP.substring(0, 200));
        });
    } else {
        console.log('\n867年を含む段落が見つかりません');
        
        // relevantContentに867年が含まれているか確認
        if (relevantContent.includes('867年')) {
            console.log('relevantContentには867年が含まれています');
            const idx = relevantContent.indexOf('867年');
            console.log('867年の周辺:');
            console.log(relevantContent.substring(idx - 100, idx + 200));
        }
    }
}

test();
