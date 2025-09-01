import { loadScript } from './loadScript'

export const defaultVisualizeJsUrl =
    'https://opencloud.azureedge.net/libs/visualizejs/26.6/Visualize.js'

function loadVisuazlizeJsScript(url, params) {
    if (window['getVisualizeLibInst']) {
        const script = window['getVisualizeLibInst'].script
        if (script) {
            if (script.src === url) return Promise.resolve(script)
            script.remove()
        }
        delete window['getVisualizeLibInst']
    }
    return loadScript(url, params)
}

export const loadVisualizeJs = async (
    url = defaultVisualizeJsUrl,
    onprogress,
    params = {}
) => {
    const script = await loadVisuazlizeJsScript(url, params)
    return await new Promise((resolve, reject) => {
        const options = {
            urlMemFile: url + '.wasm',
            TOTAL_MEMORY: 134217728,
            onprogress,
        }
        const instance = window['getVisualizeLibInst'](options)
        instance.loadWasmError = reject
        instance.postRun.push(() => {
            window['getVisualizeLibInst'].script = script
            resolve(instance)
        })
    })
}
