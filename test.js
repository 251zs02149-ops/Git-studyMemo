// test.js
async function sendTestData() {
    // サーバーに送信するテスト用のメモデータ
    const testData = {
        subjectId: "subject-001",
        sectionNo: 1,
        content: "<b>テストデータ</b><br>テスト中だよ"
    };

    try {
        // fetchを使って、POST（作成）のリクエストを送信します
        const response = await fetch('http://localhost:3000/api/memos', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json' // JSON形式で送ることを伝えます
            },
            body: JSON.stringify(testData) // データをJSONの文字列に変換して送信
        });

        const result = await response.json();
        console.log("✅ テストデータの送信に成功しました！");
        console.log("サーバーからの返答:", result);
    } catch (error) {
        console.error("❌ エラーが発生しました:", error);
    }
}

// 関数の実行
sendTestData();