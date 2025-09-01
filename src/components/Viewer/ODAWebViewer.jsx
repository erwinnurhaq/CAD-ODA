import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import { notification, Progress, Spin } from 'antd'
import { Viewer } from '@inweb/viewer-visualize'

const ODAWebViewer = ({
    ref,
    client,
    loading,
    onInit,
    onError,
    options = {},
}) => {
    const { visualizeJsUrl = '' } = options

    const [isLoadingViewer, setIsLoadingViewer] = useState(false)
    const [progress, setProgress] = useState(0)

    const viewerRef = useRef(null)
    const canvasRef = useRef(null)
    const canvasId = useRef(
        `viewer-canvas_${Math.random()
            .toString(36)
            .substring(2, 15)}_${new Date().getTime()}`
    )

    useImperativeHandle(ref, () => ({
        getViewer() {
            return viewerRef.current
        },
    }))

    useEffect(() => {
        viewerRef.current = new Viewer(client, { visualizeJsUrl })

        const onProgress = (event) => {
            const progress = event.total
                ? (100 * event.loaded) / event.total
                : 0
            setProgress(progress)
        }

        const load = async () => {
            try {
                setIsLoadingViewer(true)
                setProgress(0)

                viewerRef.current = await viewerRef.current.initialize(
                    canvasRef.current,
                    onProgress
                )

                onInit?.(viewerRef.current)
                setIsLoadingViewer(false)
            } catch (err) {
                console.log(err.message)
                notification.error({ message: err.message })
                onError?.(err)
            }
        }
        load()

        return () => {
            viewerRef.current?.dispose()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [client, visualizeJsUrl])

    return (
        <div className="relative h-full w-full">
            <canvas
                id={canvasId.current}
                className="w-full h-full"
                ref={canvasRef}
            />

            {(isLoadingViewer || loading) && (
                <div className="absolute top-0 left-0 h-full w-full">
                    <div className="h-full w-full grid place-content-center">
                        {isLoadingViewer && (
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
                        {loading && !isLoadingViewer && <Spin />}
                    </div>
                </div>
            )}
        </div>
    )
}

export default ODAWebViewer
