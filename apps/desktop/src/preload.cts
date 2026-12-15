import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('polarisStorage', {
  settings: () => ipcRenderer.invoke('storage:settings'),
  prepareGuides: () => ipcRenderer.invoke('storage:prepareGuides'),
  list: () => ipcRenderer.invoke('storage:list'),
  choose: () => ipcRenderer.invoke('storage:choose'),
  show: () => ipcRenderer.invoke('storage:show'),
  autoSave: (enabled: boolean) => ipcRenderer.invoke('storage:autoSave', enabled),
  create: (stem: string, text: string) => ipcRenderer.invoke('storage:create', stem, text),
  read: (id: string) => ipcRenderer.invoke('storage:read', id),
  pick: (suggested?: string) => ipcRenderer.invoke('storage:pick', suggested),
  write: (id: string, original: string, text: string, stem?: string) =>
    ipcRenderer.invoke('storage:write', id, original, text, stem),
})
