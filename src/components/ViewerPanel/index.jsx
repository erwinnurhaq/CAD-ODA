import { useEffect, useMemo, useRef, useState } from 'react'
import { notification } from 'antd'
import { useFileStore } from '../../hooks/useFileStore'
import ClientFactory from '../../ClientFactory'
import ODAWebViewer from '../Viewer/ODAWebViewer'
import MainBar from '../MainBar'
import { diffJsonDeep } from '../../utils/diffJsonDeep'

const ViewerPanel = () => {
    const { selectedFileId, comparedFileId, getFileById } = useFileStore()
    const [isViewerReady, setIsViewerReady] = useState(false)
    const [isOpening, setIsOpening] = useState(false)
    const [models, setModels] = useState([])
    const [activeModel, setActiveModel] = useState(null)
    const [visualStyles, setVisualStyles] = useState([])
    const [layers, setLayers] = useState([])

    const [isComparing, setIsComparing] = useState(false)
    const [comparedResult, setComparedResult] = useState(null)
    const [isHighlighted, setIsHighlighted] = useState(false)
    const [isIsolated, setIsIsolated] = useState(false)

    const viewerRef = useRef(null)
    const clientRef = useRef(ClientFactory.get())

    const getHiglightedHandleList = (diff) => {
        const added = diff.added.map((i) => i.path.match(/\[(.*?)\]/)?.[1])
        const modified = diff.modified.map(
            (i) => i.path.match(/\[(.*?)\]/)?.[1]
        )
        const removed = diff.removed.map((i) => i.path.match(/\[(.*?)\]/)?.[1])
        return [...added, ...modified, ...removed]
    }

    const highlighted = useMemo(
        () => (comparedResult ? getHiglightedHandleList(comparedResult) : null),
        [comparedResult]
    )

    const viewerStyleSetup = (viewer) => {
        if (!viewerRef.current) return

        const visViewer = viewer.visViewer()

        // Override default visual style (default is either "Realistic" or "OpenCloud")
        const device = visViewer.getActiveDevice()
        const view = device.getActiveView()
        visViewer.setBackgroundColor('#000000')
        view.setDefaultLightingIntensity(0)
        view.visualStyle = visViewer.findVisualStyle('2dWireframe')
        view.delete()
        device.delete()
        visViewer.update()

        viewer.update()
    }

    const getVisualStyleList = (viewer) => {
        if (!viewerRef.current) return []

        const visViewer = viewer.visViewer()
        const result = []
        const it = visViewer.getVisualStylesIterator()
        for (; !it.done(); it.step()) {
            const visualStyle = it.getVisualStyle().openObject()
            const name = visualStyle.getName()
            result.push({ name, visualStyle })
        }
        it.delete()

        return result
    }

    const getLayerList = (viewer) => {
        if (!viewerRef.current) return []

        const visViewer = viewer.visViewer()
        const result = []
        const iter = visViewer.getLayersIterator()
        for (; !iter.done(); iter.step()) {
            const layer = iter.getLayer().openObject()
            const name = layer.getName()
            result.push({ name, layer })
        }
        iter.delete()

        return result
    }

    const loadModels = async (file) => {
        const _models = await file.getModels()
        const _activeModel =
            _models.find((item) => item.default) || _models[0] || file

        return { models: _models, activeModel: _activeModel }
    }

    const openFileToViewer = async (fileId) => {
        try {
            setIsOpening(true)

            const file = getFileById(fileId)
            const loadedModels = await loadModels(file)
            setModels(loadedModels.models)
            setActiveModel(loadedModels.activeModel)

            const viewer = viewerRef.current.getViewer()
            await viewer.open(loadedModels.activeModel)

            const visualStyles = getVisualStyleList(viewer)
            const layers = getLayerList(viewer)
            setVisualStyles(visualStyles)
            setLayers(layers)

            viewerStyleSetup(viewer)
            viewer.setActiveDragger(viewer.is3D() ? 'Orbit' : 'Pan')
            viewer.clearOverlay()
            viewer.update()
        } catch (err) {
            console.log(err.message)
            notification.error({ message: err.message })
        } finally {
            setIsOpening(false)
        }
    }

    const compareFiles = async (currentId, previousId) => {
        const current = getFileById(currentId)
        const previous = getFileById(previousId)

        const propertiesCurrent = await current.getProperties()
        const propertiesPrevious = await previous.getProperties()

        const diff = diffJsonDeep(propertiesPrevious, propertiesCurrent, '', {
            arrayMatcher: 'handle',
        })
        console.log('Diff result:', diff)
        return diff
    }

    const showHighlightDiff = () => {
        if (!viewerRef.current) return

        const viewer = viewerRef.current.getViewer()
        viewer.visViewer().setEnableAutoSelect(false)
        viewer.setSelected(highlighted)
    }

    const clearHighlightDiff = () => {
        if (!viewerRef.current) return

        const viewer = viewerRef.current.getViewer()
        viewer.clearSelected()
        viewer.visViewer().setEnableAutoSelect(true)
    }

    const showDiffOnly = () => {
        if (!viewerRef.current) return

        const viewer = viewerRef.current.getViewer()

        viewer.isolateSelected(highlighted)
        setTimeout(() => {
            viewer.setSelected(highlighted)
        }, 0)
    }

    const showAll = () => {
        if (!viewerRef.current) return

        const viewer = viewerRef.current.getViewer()
        viewer.showAll()
        setTimeout(() => {
            viewer.setSelected(highlighted)
        }, 0)
    }

    const handleComparedFile = async (currentId, previousId) => {
        if (!previousId) {
            setComparedResult(null)
            return
        }

        try {
            setIsComparing(true)
            setComparedResult(null)
            const diff = await compareFiles(currentId, previousId)
            console.log('>>>>>', diff)
            setComparedResult(diff)
            setIsHighlighted(true)
            setIsIsolated(false)
        } catch (err) {
            console.error('Error handling compared file:', err)
            notification.error({ message: err.message })
        } finally {
            setIsComparing(false)
        }
    }

    useEffect(() => {
        if (!isViewerReady || !selectedFileId) return

        openFileToViewer(selectedFileId)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedFileId, isViewerReady])

    useEffect(() => {
        if (!isViewerReady || !selectedFileId) return

        handleComparedFile(selectedFileId, comparedFileId)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedFileId, comparedFileId, isViewerReady])

    useEffect(() => {
        if (!isViewerReady) return

        if (highlighted && isHighlighted) {
            showHighlightDiff()
        } else {
            clearHighlightDiff()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [highlighted, isHighlighted, isViewerReady])

    useEffect(() => {
        if (!isViewerReady) return

        if (highlighted && isIsolated) {
            showDiffOnly()
        } else {
            showAll()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [highlighted, isIsolated, isViewerReady])

    console.log(selectedFileId, models, activeModel, visualStyles, layers)

    return (
        <>
            <div className="flex-1 h-full">
                <ODAWebViewer
                    ref={viewerRef}
                    client={clientRef.current}
                    loading={isOpening || isComparing}
                    onInit={() => setIsViewerReady(true)}
                    onError={(err) => {
                        console.error('Viewer initialization error:', err)
                        notification.error({ message: err.message })
                        setIsViewerReady(false)
                    }}
                />
            </div>
            <MainBar
                {...{
                    comparedResult,
                    isComparing,
                    isHighlighted,
                    setIsHighlighted,
                    isIsolated,
                    setIsIsolated,
                }}
            />
        </>
    )
}

export default ViewerPanel
