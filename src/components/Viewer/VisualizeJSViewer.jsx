import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import { notification, Progress, Spin } from 'antd'
import { loadVisualizeJs } from '../../utils/visualizeLoader'

const VisualizeJSViewer = ({ ref, loading, onLoad }) => {
    const [loadingVisualizeJs, setLoadingVisualizeJs] = useState(false)
    const [progress, setProgress] = useState(0)

    const visualizeJsRef = useRef(null)
    const viewerRef = useRef(null)
    const canvasRef = useRef(null)
    const canvasId = useRef(
        `viewer-canvas_${Math.random()
            .toString(36)
            .substring(2, 15)}_${new Date().getTime()}`
    )

    useImperativeHandle(ref, () => ({
        getVisualizeJs() {
            return visualizeJsRef.current
        },
        getViewer() {
            return viewerRef.current
        },
    }))

    useEffect(() => {
        const onProgress = (event) => {
            const progress = event.total
                ? (100 * event.loaded) / event.total
                : 0
            setProgress(progress)
        }
        const render = () => {
            viewerRef.current.update()
            requestAnimationFrame(render)
        }
        const resize = () => {
            if (
                !visualizeJsRef.current ||
                !visualizeJsRef.current.canvas ||
                !viewerRef.current
            )
                return

            const rect = visualizeJsRef.current.canvas.getBoundingClientRect()

            visualizeJsRef.current.canvas.width =
                visualizeJsRef.current.canvas.clientWidth
            visualizeJsRef.current.canvas.height =
                visualizeJsRef.current.canvas.clientHeight
            viewerRef.current.resize(0, rect.width, rect.height, 0)
        }
        const load = async () => {
            try {
                setLoadingVisualizeJs(true)
                const libModule = await loadVisualizeJs(undefined, onProgress)
                if (!libModule) {
                    throw new Error('Failed to load VisualizeJS library')
                }

                const canvas = canvasRef.current

                libModule.canvas = canvas //assign canvas element to visualizejs for rendering
                libModule.canvas.width = canvas.clientWidth
                libModule.canvas.height = canvas.clientHeight
                libModule.canvas.style.backgroundColor = '#000000'

                viewerRef.current = libModule.Viewer.create()
                visualizeJsRef.current = libModule

                render() // start render loop
                setLoadingVisualizeJs(false)
                onLoad?.(visualizeJsRef.current, viewerRef.current)
            } catch (err) {
                console.log(err.message)
                notification.error({ message: err.message })
            }
        }
        load()
        resize() // initial resize
        window.addEventListener('resize', resize)

        return () => {
            if (viewerRef.current) {
                viewerRef.current.clear()
            }
            window.removeEventListener('resize', resize)
        }
    }, [])

    console.log('here')

    return (
        <div className="relative h-full w-full">
            <canvas
                id={canvasId.current}
                className="w-full h-full"
                ref={canvasRef}
            />

            {(loadingVisualizeJs || loading) && (
                <div className="absolute top-0 left-0 h-full w-full">
                    <div className="h-full w-full grid place-content-center">
                        {loadingVisualizeJs && (
                            <Progress
                                type="circle"
                                percent={progress}
                                status="normal"
                                format={(percent) => `${percent.toFixed(0)}%`}
                                aria-label="VisualizeJS Progress"
                                aria-valuenow={progress}
                                aria-valuemin="0"
                                aria-valuemax="100"
                            />
                        )}
                        {loading && !loadingVisualizeJs && <Spin />}
                    </div>
                </div>
            )}
        </div>
    )
}

export default VisualizeJSViewer
