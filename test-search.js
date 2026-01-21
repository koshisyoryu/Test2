// 検索機能のテストスクリプト

async function testSearch(personName) {
    const response = await fetch('http://localhost:3000/api/generate-timeline', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ personName })
    });
    
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
}

async function main() {
    console.log('=== 検索機能テスト ===\n');
    
    // テスト1: スティーブ・ジョブズ
    console.log('テスト1: スティーブ・ジョブズ');
    try {
        const result1 = await testSearch('スティーブ・ジョブズ');
        console.log(`✓ 成功: ${result1.events.length}件のイベントを取得`);
        console.log(`  最初のイベント: ${result1.events[0].title} (${result1.events[0].date})`);
        console.log(`  最後のイベント: ${result1.events[result1.events.length - 1].title} (${result1.events[result1.events.length - 1].date})\n`);
    } catch (error) {
        console.error('✗ 失敗:', error.message, '\n');
    }
    
    // テスト2: 織田信長
    console.log('テスト2: 織田信長');
    try {
        const result2 = await testSearch('織田信長');
        console.log(`✓ 成功: ${result2.events.length}件のイベントを取得`);
        console.log(`  最初のイベント: ${result2.events[0].title} (${result2.events[0].date})`);
        console.log(`  最後のイベント: ${result2.events[result2.events.length - 1].title} (${result2.events[result2.events.length - 1].date})\n`);
    } catch (error) {
        console.error('✗ 失敗:', error.message, '\n');
    }
    
    // テスト3: 存在しない人物
    console.log('テスト3: 存在しない人物（テスト太郎）');
    try {
        const result3 = await testSearch('テスト太郎');
        console.log(`✓ 成功: ${result3.events.length}件のイベントを取得`);
        console.log(`  メッセージ: ${result3.events[0].description}\n`);
    } catch (error) {
        console.error('✗ 失敗:', error.message, '\n');
    }
    
    console.log('=== テスト完了 ===');
}

main();
