import { create } from 'zustand'
import ClientFactory from '../ClientFactory'

export const useFileStore = create((set, get) => ({
    // State
    files: [],
    selectedFileId: undefined,
    comparedFileId: undefined,

    // Actions
    loadFiles: async () => {
        const client = ClientFactory.get()
        const userFiles = await client.getFiles()
        set({ files: userFiles.result })
        return userFiles.result
    },

    setSelectedFileId: (fileId) => {
        set({ selectedFileId: fileId, comparedFileId: undefined })
        return fileId
    },

    setComparedFileId: (fileId) => {
        set({ comparedFileId: fileId })
        return fileId
    },

    getFileById: (fileId) => {
        const files = get().files
        return files.find(file => file.id === fileId)
    }
}))
