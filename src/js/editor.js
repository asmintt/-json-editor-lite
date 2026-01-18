// editor.js - JSON編集ロジック

class JSONEditor {
    constructor() {
        // DOM要素
        this.welcomeScreen = document.getElementById('welcomeScreen');
        this.editorScreen = document.getElementById('editorScreen');
        this.openFileBtn = document.getElementById('openFileBtn');
        this.saveBtn = document.getElementById('saveBtn');
        this.saveAsBtn = document.getElementById('saveAsBtn');
        this.closeBtn = document.getElementById('closeBtn');
        this.currentFilePath = document.getElementById('currentFilePath');
        this.fileType = document.getElementById('fileType');
        this.editorForm = document.getElementById('editorForm');

        // データ
        this.filePath = null;
        this.jsonData = null;
        this.fileTypeDetected = null;
    }

    /**
     * 初期化
     */
    init() {
        // イベントリスナーの設定
        this.openFileBtn.addEventListener('click', () => this.openFile());
        this.saveBtn.addEventListener('click', () => this.saveFile());
        this.saveAsBtn.addEventListener('click', () => this.saveFileAs());
        this.closeBtn.addEventListener('click', () => this.closeFile());

        console.log('JSON Editor initialized');
    }

    /**
     * ファイルを開く
     */
    async openFile() {
        try {
            const result = await window.electronApi.openJsonFile();

            if (result.success) {
                this.filePath = result.filePath;
                this.jsonData = result.data;

                // ファイルタイプを判定
                this.detectFileType();

                // 編集画面を表示
                this.showEditorScreen();

            } else if (result.canceled) {
                console.log('ファイル選択がキャンセルされました');
            } else {
                alert('エラー: ' + result.error);
            }
        } catch (error) {
            console.error('ファイルを開くエラー:', error);
            alert('ファイルを開けませんでした');
        }
    }

    /**
     * ファイルタイプを判定
     */
    detectFileType() {
        // テキストプリセット用JSONの判定
        if (this.jsonData.version && this.jsonData.presets && Array.isArray(this.jsonData.presets)) {
            this.fileTypeDetected = 'textPresets';
        } else {
            this.fileTypeDetected = 'unknown';
        }
    }

    /**
     * 編集画面を表示
     */
    showEditorScreen() {
        this.welcomeScreen.style.display = 'none';
        this.editorScreen.style.display = 'block';

        // ファイル情報を表示
        this.currentFilePath.textContent = this.filePath;

        if (this.fileTypeDetected === 'textPresets') {
            this.fileType.textContent = 'テキストプリセット用JSON';
            this.renderTextPresetsForm();
        } else {
            this.fileType.textContent = '不明（未対応）';
            this.editorForm.innerHTML = '<p class="empty-message">このファイル形式はまだ対応していません</p>';
        }
    }

    /**
     * テキストプリセット用フォームを描画
     */
    renderTextPresetsForm() {
        this.editorForm.innerHTML = '';

        const section = document.createElement('div');
        section.className = 'form-section';

        // セクションヘッダー
        const header = document.createElement('div');
        header.className = 'section-header';
        header.innerHTML = `
            <h3>📌 テキストプリセット一覧</h3>
            <button class="btn btn-add" id="addPresetBtn">＋ 追加</button>
        `;
        section.appendChild(header);

        // プリセット項目を描画
        const presetsContainer = document.createElement('div');
        presetsContainer.id = 'presetsContainer';

        if (!this.jsonData.presets || this.jsonData.presets.length === 0) {
            presetsContainer.innerHTML = '<p class="empty-message">プリセットが登録されていません</p>';
        } else {
            this.jsonData.presets.forEach((preset, index) => {
                const item = this.createPresetItem(preset, index);
                presetsContainer.appendChild(item);
            });
        }

        section.appendChild(presetsContainer);
        this.editorForm.appendChild(section);

        // 追加ボタンのイベントリスナー
        document.getElementById('addPresetBtn').addEventListener('click', () => this.addPreset());
    }

    /**
     * プリセット項目を作成
     */
    createPresetItem(preset, index) {
        const item = document.createElement('div');
        item.className = 'preset-item';
        item.dataset.index = index;

        item.innerHTML = `
            <div class="preset-item-header">
                <span class="preset-number">プリセット ${index + 1}</span>
                <button class="btn btn-danger" onclick="editor.deletePreset(${index})">削除</button>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>テキスト（10文字まで）</label>
                    <input type="text" maxlength="10" value="${preset.text || ''}" data-field="text" data-index="${index}">
                </div>
                <div class="form-group">
                    <label>色</label>
                    <input type="color" value="${preset.color || '#000000'}" data-field="color" data-index="${index}">
                </div>
            </div>
        `;

        // 入力イベントリスナー
        const inputs = item.querySelectorAll('input');
        inputs.forEach(input => {
            input.addEventListener('input', (e) => this.updatePreset(e));
        });

        return item;
    }

    /**
     * プリセットを追加
     */
    addPreset() {
        this.jsonData.presets.push({
            text: '',
            color: '#000000'
        });

        this.renderTextPresetsForm();
    }

    /**
     * プリセットを削除
     */
    deletePreset(index) {
        if (confirm('このプリセットを削除しますか？')) {
            this.jsonData.presets.splice(index, 1);
            this.renderTextPresetsForm();
        }
    }

    /**
     * プリセットを更新
     */
    updatePreset(e) {
        const index = parseInt(e.target.dataset.index);
        const field = e.target.dataset.field;
        const value = e.target.value;

        this.jsonData.presets[index][field] = value;

        console.log('更新:', index, field, value);
    }

    /**
     * ファイルを保存
     */
    async saveFile() {
        try {
            const result = await window.electronApi.saveJsonFile(this.filePath, this.jsonData);

            if (result.success) {
                alert('保存しました！');
            } else {
                alert('エラー: ' + result.error);
            }
        } catch (error) {
            console.error('保存エラー:', error);
            alert('保存に失敗しました');
        }
    }

    /**
     * 別名保存
     */
    async saveFileAs() {
        try {
            const fileName = this.filePath ? this.filePath.split('/').pop() : 'edited-file.json';
            const result = await window.electronApi.saveJsonFileAs(this.jsonData, fileName);

            if (result.success) {
                this.filePath = result.filePath;
                this.currentFilePath.textContent = result.filePath;
                alert('別名保存しました！\n保存先フォルダを開きます');
            } else if (result.canceled) {
                console.log('別名保存がキャンセルされました');
            } else {
                alert('エラー: ' + result.error);
            }
        } catch (error) {
            console.error('別名保存エラー:', error);
            alert('別名保存に失敗しました');
        }
    }

    /**
     * ファイルを閉じる
     */
    closeFile() {
        if (confirm('編集中の内容を保存しましたか？\n閉じてもよろしいですか？')) {
            this.filePath = null;
            this.jsonData = null;
            this.fileTypeDetected = null;

            this.editorScreen.style.display = 'none';
            this.welcomeScreen.style.display = 'flex';
        }
    }
}

// グローバルインスタンス
const editor = new JSONEditor();

// 初期化
document.addEventListener('DOMContentLoaded', () => {
    editor.init();
});
