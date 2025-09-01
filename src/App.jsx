import { useEffect, useState } from 'react'
import { notification, Spin } from 'antd'
import { useAppStore } from './hooks/useAppStore'
import ViewerPanel from './components/ViewerPanel'

function App() {
    const { loginWithToken } = useAppStore()
    const [notif] = notification.useNotification()
    const [isInitialLoad, setIsInitialLoad] = useState(true)

    useEffect(() => {
        const trialToken = 'df1dceb8e2d6f6b0894363b085801e36'
        loginWithToken(trialToken)
            .then(() => setIsInitialLoad(false))
            .catch((err) => notif.error({ message: err.message }))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    if (isInitialLoad) {
        return (
            <div className="h-screen w-screen grid place-content-center">
                <Spin />
            </div>
        )
    }

    return (
        <div className="relative flex h-screen w-screen">
            <ViewerPanel />
        </div>
    )
}

export default App
