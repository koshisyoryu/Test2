const wiki = require('./wikipedia.js');

async function test() {
    console.log('=== 菅原道真のデバッグ ===\n');
    
    const searchResult = await wiki.searchPerson('菅原道真');
    let html = await wiki.fetchArticleContent(searchResult.title);
    
    // パターン5を適用する前
    const idx1 = html.indexOf('貞観9年');
    if (idx1 !== -1) {
        console.log('適用前:');
        console.log(html.substring(idx1, idx1 + 150));
        console.log('');
    }
    
    // パターン5を適用
    const eras = '明治|大正|昭和|平成|令和|貞観|延喜|天平|承和|仁寿|斉衡|天安|貞元|元慶|仁和|寛平|昌泰|延長|承平|天慶|天暦|天徳|応和|康保|安和|天禄|天延|天元|永観|寛和|永延|永祚|正暦|長徳|長保|寛弘|長和|寛仁|治安|万寿|長元|長暦|長久|寛徳|永承|天喜|康平|治暦|延久|承保|承暦|嘉保|永長|承徳|康和|長治|嘉承|天仁|天永|永久|元永|保安|天治|大治|天承|長承|保延|永治|康治|天養|久安|仁平|久寿|保元|平治|永暦|応保|長寛|永万|仁安|嘉応|承安|安元|治承|養和|寿永|元暦|文治|建久|正治|建仁|元久|建永|承元|建暦|建保|承久|貞応|元仁|嘉禄|安貞|寛喜|貞永|天福|文暦|嘉禎|暦仁|延応|仁治|寛元|宝治|建長|康元|正嘉|正元|文応|弘長|文永|建治|弘安|正応|永仁|正安|乾元|嘉元|徳治|延慶|応長|正和|文保|元応|元亨|正中|嘉暦|元徳|元弘|建武|延元|興国|正平|建徳|文中|天授|康暦|永徳|至徳|嘉慶|康応|明徳|応永|正長|永享|嘉吉|文安|宝徳|享徳|康正|長禄|寛正|文正|応仁|文明|長享|延徳|明応|文亀|永正|大永|享禄|天文|弘治|永禄|元亀|天正|文禄|慶長|元和|寛永|正保|慶安|承応|明暦|万治|寛文|延宝|天和|貞享|元禄|宝永|正徳|享保|元文|寛保|延享|寛延|宝暦|明和|安永|天明|寛政|享和|文化|文政|天保|弘化|嘉永|安政|万延|文久|慶応';
    const pattern5 = new RegExp(`(?:${eras})\\d+年[（(]<a[^>]*>(\\d+)年</a>[）)]`, 'g');
    
    const matches = html.match(pattern5);
    console.log('パターン5のマッチ数:', matches ? matches.length : 0);
    if (matches) {
        console.log('最初の3件:');
        matches.slice(0, 3).forEach(m => console.log('  ', m));
    }
    
    html = html.replace(pattern5, '$1年');
    
    // パターン5を適用した後
    const idx2 = html.indexOf('867年');
    if (idx2 !== -1) {
        console.log('\n適用後（867年の周辺）:');
        console.log(html.substring(idx2 - 50, idx2 + 150));
    }
}

test();
