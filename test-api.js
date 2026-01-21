// API エンドポイントのテストスクリプト
const fetch = require('node-fetch');

async function testAPI() {
    console.log('=== API テスト ===\n');
    
    // テスト1: 夏目漱石でWikipedia連携
    console.log('--- テスト1: 夏目漱石 ---');
    try {
        const response = await fetch('http://localhost:3000/api/generate-timeline', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ personName: '夏目漱石' })
        });
        
        const data = await response.json();
        console.log(`ステータス: ${response.status}`);
        console.log(`取得件数: ${data.events.length}件`);
        console.log(`データソース: ${data.source}`);
        console.log(`メッセージ: ${data.message}`);
        
        if (data.events.length > 0) {
            console.log('\n最初の3件:');
            data.events.slice(0, 3).forEach((event, index) => {
                console.log(`  ${index + 1}. ${event.date} - ${event.title}`);
                console.log(`     ソース: ${event.source}`);
            });
        }
    } catch (error) {
        console.error(`エラー: ${error.message}`);
    }
    
    console.log('\n--- テスト完了 ---');
}

testAPI();
