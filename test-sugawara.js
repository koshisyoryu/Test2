const wiki = require('./wikipedia.js');

async function test() {
    console.log('=== 菅原道真のテスト ===\n');
    
    const result = await wiki.fetchPersonTimeline('菅原道真');
    
    console.log('成功:', result.success);
    console.log('件数:', result.events.length);
    console.log('\n最初の10件:');
    
    result.events.slice(0, 10).forEach((e, i) => {
        console.log(`  ${i+1}. ${e.date} - ${e.title}`);
        console.log(`     ${e.description.substring(0, 150)}...`);
    });
}

test();
