const express = require('express');
const fs = require('fs');       
const path = require('path');   
const cors = require('cors'); // ★追加：CORSモジュールを読み込む
const app = express();

// ★変更：Renderが指定するポート番号を優先し、ローカルでは3000番を使う設定
const PORT = process.env.PORT || 3000;

// ★追加：GitHub Pagesからのアクセスを許可する（とりあえずすべてのドメインを許可）
app.use(cors());

// 画像容量上限を400MBに引き上げ
app.use(express.json({ limit: '400mb' }));
app.use(express.urlencoded({ limit: '200mb', extended: true }));
app.use(express.static('public'));

const DATA_FILE = path.join(__dirname, 'data.json');
const UPLOADS_DIR = path.join(__dirname, 'public', 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

let memos = [];
let nextId = 1;
let subjects = [
    { id: 'subject-001', name: 'マクロ経済学', theme: 'teal' },
    { id: 'subject-002', name: '情報倫理', theme: 'indigo' },
    { id: 'subject-003', name: 'ゲーム産業史', theme: 'rose' }
];
let tasks = [];

function loadData() {
    if (fs.existsSync(DATA_FILE)) {
        try {
            const fileData = fs.readFileSync(DATA_FILE, 'utf8');
            const parsed = JSON.parse(fileData);
            memos = parsed.memos || []; nextId = parsed.nextId || 1; subjects = parsed.subjects || subjects; tasks = parsed.tasks || [];
            console.log('💾 data.json から過去のデータを読み込みました！');
        } catch (error) { console.error('データの読み込みに失敗しました:', error); }
    }
}

function saveData() {
    try {
        const dataToSave = { memos, nextId, subjects, tasks };
        fs.writeFileSync(DATA_FILE, JSON.stringify(dataToSave, null, 2), 'utf8');
    } catch (error) { console.error('データの保存に失敗しました:', error); }
}

loadData();

// ==========================================
// 【画像アップロードのAPI】
// ==========================================
app.post('/api/upload', (req, res) => {
    const { image } = req.body;
    if (!image) return res.status(400).json({ error: '画像がありません' });

    try {
        const matches = image.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
        if (!matches || matches.length !== 3) {
            return res.status(400).json({ error: '不正な画像データです' });
        }

        const extension = matches[1].split('/')[1];
        const imageData = Buffer.from(matches[2], 'base64');
        const fileName = `img-${Date.now()}.${extension}`;
        const filePath = path.join(UPLOADS_DIR, fileName);

        fs.writeFileSync(filePath, imageData);
        res.json({ url: `/uploads/${fileName}` });
    } catch (error) {
        console.error('画像保存エラー:', error);
        res.status(500).json({ error: '画像の保存に失敗しました' });
    }
});

// ==========================================
// 【科目・タスク・メモのAPI】
// ==========================================
app.get('/api/subjects', (req, res) => res.json(subjects));
app.post('/api/subjects', (req, res) => { const newSubject = { id: 'subject-' + Date.now(), name: req.body.name, theme: req.body.theme }; subjects.push(newSubject); saveData(); res.status(201).json(newSubject); });
app.put('/api/subjects/reorder', (req, res) => { const { orderedIds } = req.body; if (orderedIds && Array.isArray(orderedIds)) { subjects.sort((a, b) => orderedIds.indexOf(a.id) - orderedIds.indexOf(b.id)); saveData(); res.json({ message: '順番更新' }); } else { res.status(400).json({ message: 'エラー' }); } });
app.put('/api/subjects/:id', (req, res) => { const subject = subjects.find(s => s.id === req.params.id); if (subject) { if (req.body.name) subject.name = req.body.name; if (req.body.theme) subject.theme = req.body.theme; saveData(); res.json(subject); } else { res.status(404).json({ message: 'エラー' }); } });

app.get('/api/tasks', (req, res) => res.json(tasks));
app.post('/api/tasks/toggle', (req, res) => { const { taskId } = req.body; if (tasks.includes(taskId)) { tasks = tasks.filter(id => id !== taskId); } else { tasks.push(taskId); } saveData(); res.json(tasks); });

app.get('/api/memos', (req, res) => res.json(memos));
app.post('/api/memos', (req, res) => { const newMemo = { id: nextId++, subjectId: req.body.subjectId, sectionNo: req.body.sectionNo, content: req.body.content, createdAt: new Date().toISOString() }; memos.push(newMemo); saveData(); res.status(201).json(newMemo); });
app.put('/api/memos/:id', (req, res) => { const memo = memos.find(m => m.id === parseInt(req.params.id)); if (memo) { memo.subjectId = req.body.subjectId; memo.sectionNo = req.body.sectionNo; memo.content = req.body.content; memo.updatedAt = new Date().toISOString(); saveData(); res.json(memo); } else { res.status(404).json({ message: 'エラー' }); } });
app.delete('/api/memos/:id', (req, res) => { memos = memos.filter(m => m.id !== parseInt(req.params.id)); saveData(); res.json({ message: '削除' }); });

// ★変更：PORT変数を使用するように変更
app.listen(PORT, () => { console.log(`StudyMemoサーバーが http://localhost:${PORT} で起動しました`); });
