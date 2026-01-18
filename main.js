// main.js - Electronメインプロセス
// JSON Editor Lite

const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

/**
 * メインウィンドウを作成
 */
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 900,
        height: 700,
        minWidth: 700,
        minHeight: 500,
        title: 'JSON Editor Lite',
        webPreferences: {
            preload: path.join(__dirname, 'src', 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            zoomFactor: process.platform === 'win32' ? 0.85 : 1.0
        }
    });

    mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

    // 開発者ツール（開発時のみ）
    // mainWindow.webContents.openDevTools();

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

/**
 * IPC通信: JSONファイルを開く
 */
ipcMain.handle('open-json-file', async (event) => {
    try {
        const result = await dialog.showOpenDialog(mainWindow, {
            title: 'JSONファイルを開く',
            filters: [
                { name: 'JSON Files', extensions: ['json'] }
            ],
            properties: ['openFile']
        });

        if (result.canceled) {
            return { success: false, canceled: true };
        }

        const filePath = result.filePaths[0];
        const fileContent = fs.readFileSync(filePath, 'utf-8');

        // JSON形式を検証
        let jsonData;
        try {
            jsonData = JSON.parse(fileContent);
        } catch (parseError) {
            return {
                success: false,
                error: 'JSONファイルの形式が正しくありません'
            };
        }

        return {
            success: true,
            filePath: filePath,
            data: jsonData
        };

    } catch (error) {
        console.error('ファイル読み込みエラー:', error);
        return { success: false, error: error.message };
    }
});

/**
 * IPC通信: JSONファイルを保存（上書き）
 */
ipcMain.handle('save-json-file', async (event, { filePath, data }) => {
    try {
        const jsonString = JSON.stringify(data, null, 2);
        fs.writeFileSync(filePath, jsonString, 'utf-8');

        console.log('ファイルを保存しました:', filePath);

        return { success: true, filePath: filePath };

    } catch (error) {
        console.error('保存エラー:', error);
        return { success: false, error: error.message };
    }
});

/**
 * IPC通信: JSONファイルを別名保存
 */
ipcMain.handle('save-json-file-as', async (event, { data, suggestedName }) => {
    try {
        const result = await dialog.showSaveDialog(mainWindow, {
            title: 'JSONファイルを保存',
            defaultPath: suggestedName || 'edited-file.json',
            filters: [
                { name: 'JSON Files', extensions: ['json'] }
            ]
        });

        if (result.canceled) {
            return { success: false, canceled: true };
        }

        const filePath = result.filePath;
        const jsonString = JSON.stringify(data, null, 2);
        fs.writeFileSync(filePath, jsonString, 'utf-8');

        console.log('ファイルを別名保存しました:', filePath);

        // 保存先フォルダを開く
        const { shell } = require('electron');
        shell.showItemInFolder(filePath);

        return { success: true, filePath: filePath };

    } catch (error) {
        console.error('別名保存エラー:', error);
        return { success: false, error: error.message };
    }
});
