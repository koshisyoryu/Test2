// Wikipedia連携モジュールの詳細デバッグテスト
const { fetchPersonTimeline } = require('./wikipedia');

async function testWikipediaDebug() {
    console.log('=== Wikipedia連携デバッグテスト ===\n');
    
    const person = '夏目漱石';
    
    console.log(`--- ${person} のテスト ---`);
    
    try {
        const result = await fetchPersonTimeline(person);
        
        console.log(`\n成功: ${result.success}`);
        console.log(`メッセージ: ${result.message}`);
        console.log(`取得件数: ${result.events.length}件`);
        
        if (result.events.length > 0) {
            console.log('\n全件表示:');
            result.events.forEach((event, index) => {
                console.log(`\n${index + 1}. ${event.date}`);
                console.log(`   タイトル: ${event.title}`);
                console.log(`   説明: ${event.description.substring(0, 100)}...`);
            });
        }
        
    } catch (error) {
        console.error(`エラー: ${error.message}`);
    }
    
    console.log('\n=== テスト完了 ===');
}

testWikipediaDebug();
