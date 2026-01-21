// 複数人物のAPIテスト
const fetch = require('node-fetch');

async function testMultiplePeople() {
    console.log('=== 複数人物のAPIテスト ===\n');
    
    const people = [
        '織田信長',
        'アルベルト・アインシュタイン',
        '存在しない人物XYZ'
    ];
    
    for (const person of people) {
        console.log(`\n--- ${person} ---`);
        
        try {
            const response = await fetch('http://localhost:3000/api/generate-timeline', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ personName: person })
            });
            
            const data = await response.json();
            console.log(`ステータス: ${response.status}`);
            console.log(`データソース: ${data.source}`);
            console.log(`メッセージ: ${data.message}`);
            console.log(`取得件数: ${data.events.length}件`);
            
            if (data.events.length > 0) {
                console.log(`\n最初の2件:`);
                data.events.slice(0, 2).forEach((event, index) => {
                    console.log(`  ${index + 1}. ${event.date} - ${event.title.substring(0, 40)}...`);
                    console.log(`     ソース: ${event.source}`);
                });
            }
            
        } catch (error) {
            console.error(`エラー: ${error.message}`);
        }
        
        // レート制限のため待機
        await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log('\n=== テスト完了 ===');
}

testMultiplePeople();
