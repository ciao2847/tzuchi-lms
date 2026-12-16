import I18N, { useTranslate } from 'components/I18N'
import React, { useContext } from 'react'
import AutoSwitchLink from 'components/AutoSwitchLink'
import Spinner from 'components/Spinner'
import { DashboardContext } from 'contexts/DashboardProvider'
import { LoginContext } from 'contexts/LoginProvider'

const DashboardStatus = () => {
    const translateText = useTranslate()
    const { status, error, refresh } = useContext(DashboardContext)
    const { sessionExpired, sessionStatus, sessionError, retrySession } = useContext(LoginContext)
    if (sessionStatus === 'checking') return <Spinner block />
    if (sessionStatus === 'error') return <div role="alert" className="rounded border border-gray-200 bg-white p-4 text-[14px] text-primary">
        {translateText(sessionError)}<button type="button" onClick={retrySession} className="ml-3 text-secondary underline"><I18N>重新確認登入狀態</I18N></button>
    </div>
    if (status === 'success') return null
    if (status === 'loading') return <Spinner block />
    if (status === 'error') {
        const isFormatError = error?.name === 'DashboardFormatError'
        return <div role="alert" className="rounded border border-gray-200 bg-white p-4 text-[14px] text-primary">
            {isFormatError ? translateText('學習歷程回應格式異常，請稍後再試。') : translateText('無法取得學習歷程。')}
            <button type="button" onClick={refresh} className="ml-3 text-secondary underline"><I18N>重試</I18N></button>
            {isFormatError && process.env.NODE_ENV === 'development' && <p className="mt-2 break-words">{error.message}</p>}
        </div>
    }
    return (
        <div className="rounded border border-gray-200 bg-white p-4 text-[14px] text-primary" role={sessionExpired ? 'alert' : 'status'}>
            <AutoSwitchLink href="/login">{sessionExpired ? translateText("登入時效已過期，請重新登入。") : translateText("請先登入以查看個人學習歷程。")}</AutoSwitchLink>
        </div>
    )
}
export default DashboardStatus
