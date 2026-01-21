// Wikipedia連携モジュールのテストスクリプト
const { fetchPersonTimeline } = require('./wikipedia');

async function testWikipedia() {
    console.log('=== Wikipedia連携テスト ===\n');
    
    // テスト対象の人物
    const testPersons = ['夏目漱石', '織田信長', 'スティーブ・ジョブズ'];
    
    for (const person of testPersons) {
        console.log(`\n--- ${person} のテスト ---`);
        
        try {
            const result = await fetchPersonTimeline(person);
            
            console.log(`成功: ${result.success}`);
            console.log(`メッセージ: ${result.message}`);
            console.log(`取得件数: ${result.events.length}件`);
            
            if (result.events.length > 0) {
                console.log('\n最初の3件:');
                result.events.slice(0, 3).forEach((event, index) => {
                    console.log(`  ${index + 1}. ${event.date} - ${event.title}`);
                    console.log(`     ${event.description.substring(0, 80)}...`);
                });
            }
            
        } catch (error) {
            console.error(`エラー: ${error.message}`);
        }
        
        // レート制限のため少し待機
        await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    console.log('\n=== テスト完了 ===');
}

testWikipedia();
