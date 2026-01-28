const wiki = require('./wikipedia.js');

async function test() {
    console.log('=== 菅原道真のHTML構造確認 ===\n');
    
    const searchResult = await wiki.searchPerson('菅原道真');
    const html = await wiki.fetchArticleContent(searchResult.title);
    
    // 「貞観」を含む部分を抽出
    const pattern = /貞観.{0,200}/g;
    const matches = html.match(pattern);
    
    if (matches) {
        console.log(`「貞観」を含む箇所: ${matches.length}件\n`);
        matches.slice(0, 5).forEach((match, i) => {
            console.log(`--- ${i+1} ---`);
            console.log(match);
            console.log('');
        });
    }
    
    // 「867年」を含む部分を抽出
    const pattern2 = /867年.{0,200}/g;
    const matches2 = html.match(pattern2);
    
    if (matches2) {
        console.log(`\n「867年」を含む箇所: ${matches2.length}件\n`);
        matches2.slice(0, 5).forEach((match, i) => {
            console.log(`--- ${i+1} ---`);
            console.log(match);
            console.log('');
        });
    }
    
    // title属性に867年を含む部分を抽出
    const pattern3 = /title="[^"]*867[^"]*"[^>]*>[^<]{0,100}/g;
    const matches3 = html.match(pattern3);
    
    if (matches3) {
        console.log(`\ntitle属性に「867」を含む箇所: ${matches3.length}件\n`);
        matches3.slice(0, 5).forEach((match, i) => {
            console.log(`--- ${i+1} ---`);
            console.log(match);
            console.log('');
        });
    }
}

test();
