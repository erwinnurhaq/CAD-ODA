import { Button, Card, notification, Select, Switch } from 'antd'
import { useEffect, useState } from 'react'
import { useAppStore } from '../../hooks/useAppStore'
import { useFileStore } from '../../hooks/useFileStore'

export default function MainBar({
    comparedResult,
    isComparing,
    isHighlighted,
    setIsHighlighted,
    isIsolated,
    setIsIsolated,
}) {
    const { user } = useAppStore()
    const { files, loadFiles, setSelectedFileId, setComparedFileId } =
        useFileStore()
    const [notif] = notification.useNotification()
    const [isShow, setIsShow] = useState(true)
    const [isLoading, setIsLoading] = useState(false)
    const [file1, setFile1] = useState()
    const [file2, setFile2] = useState()

    useEffect(() => {
        if (user) {
            setIsLoading(true)
            loadFiles()
                .then(() => setIsLoading(false))
                .catch((err) => notif.error({ message: err.message }))
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user])

    return (
        <div className="absolute top-4 left-4">
            <div className="relative">
                <Button onClick={() => setIsShow(!isShow)}>
                    {isShow ? 'Hide' : 'Show'}
                </Button>
                <Card className={`${isShow ? '' : 'hidden'}`}>
                    <div className="grid grid-cols-[13rem_auto_auto_auto] items-center gap-2">
                        <Select
                            className="w-full"
                            placeholder="Select File"
                            value={file1}
                            options={files.map((item) => ({
                                value: item.id,
                                label: <span>{item.name}</span>,
                            }))}
                            onChange={(val) => {
                                setFile1(val)
                                setFile2()
                            }}
                            disabled={!files.length || isLoading || isComparing}
                        />
                        <Button
                            type="primary"
                            disabled={!file1 || isLoading || isComparing}
                            onClick={() => {
                                setSelectedFileId(file1)
                                setComparedFileId()
                            }}
                        >
                            View
                        </Button>
                        <div />
                        <div />
                        <Select
                            className="w-full"
                            placeholder="Select File to Compare"
                            value={file2}
                            disabled={
                                !files.length ||
                                !file1 ||
                                isLoading ||
                                isComparing
                            }
                            options={files
                                .filter((item) => item.id !== file1)
                                .map((item) => ({
                                    value: item.id,
                                    label: <span>{item.name}</span>,
                                }))}
                            onChange={setFile2}
                        />
                        <Button
                            type="primary"
                            disabled={
                                !file1 || !file2 || isLoading || isComparing
                            }
                            onClick={() => setComparedFileId(file2)}
                        >
                            Compare
                        </Button>
                        <Switch
                            checkedChildren="Highligt"
                            unCheckedChildren="Highlight"
                            checked={isHighlighted}
                            onChange={(checked) => setIsHighlighted(checked)}
                            disabled={
                                !file1 ||
                                !file2 ||
                                !comparedResult ||
                                isLoading ||
                                isComparing
                            }
                        />
                        <Switch
                            checkedChildren="Show Diff Only"
                            unCheckedChildren="Show Diff Only"
                            checked={isIsolated}
                            onChange={(checked) => setIsIsolated(checked)}
                            disabled={
                                !file1 ||
                                !file2 ||
                                !comparedResult ||
                                isLoading ||
                                isComparing
                            }
                        />
                    </div>
                    {isComparing && <p>Comparing files, please wait...</p>}
                </Card>
            </div>
        </div>
    )
}
