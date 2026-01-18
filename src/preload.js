// preload.js - ElectronのBridge

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronApi', {
    /**
     * JSONファイルを開く
     */
    openJsonFile: () => ipcRenderer.invoke('open-json-file'),

    /**
     * JSONファイルを保存（上書き）
     */
    saveJsonFile: (filePath, data) => ipcRenderer.invoke('save-json-file', { filePath, data }),

    /**
     * JSONファイルを別名保存
     */
    saveJsonFileAs: (data, suggestedName) => ipcRenderer.invoke('save-json-file-as', { data, suggestedName })
});
