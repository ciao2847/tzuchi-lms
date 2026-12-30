import I18N, { useTranslate } from 'components/I18N'
import React, { useContext, useEffect, useId, useRef, useState } from 'react'
import Spinner from 'components/Spinner'
import { useLocation } from 'react-router-dom'
import Link from 'components/Link'
import { stripLocalePrefix } from 'hooks/useLocale'
import { LoginContext } from 'contexts/LoginProvider'
import { keepPassword } from 'api/auth'

const ReminderDialog = ({ user, markPasswordChanged, expireSession }) => {
    const translateText = useTranslate()
    const dialog = useRef(null)
    const request = useRef(null)
    const titleId = useId()
    const descriptionId = useId()
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        const element = dialog.current
        if (!element || element.open) return
        element.showModal()
        return () => {
            request.current?.abort()
            element.close()
        }
    }, [])

    const handleKeepPassword = async () => {
        if (request.current) return
        const controller = new AbortController()
        request.current = controller
        setSubmitting(true)
        setError('')
        try {
            await keepPassword({ uid: user.id, userkey: user.userkey }, controller.signal)
            if (!controller.signal.aborted) markPasswordChanged(user.id)
        } catch (error) {
            if (controller.signal.aborted) return
            if (error.status === 401) expireSession()
            else setError(error instanceof TypeError ? '無法連線，請稍後再試。' : error.message || '無法維持密碼，請稍後再試。')
        } finally {
            request.current = null
            if (!controller.signal.aborted) setSubmitting(false)
        }
    }

    return (
        <dialog
            ref={dialog}
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            onCancel={event => event.preventDefault()}
            className="m-auto max-h-[90dvh] w-[min(92vw,480px)] overflow-y-auto rounded-xl bg-white p-6 text-primary shadow-xl backdrop:bg-black/40"
        >
            <h2 id={titleId} className="text-lg font-bold"><I18N>親愛的使用者您好：</I18N></h2>
            <div id={descriptionId} className="mt-3 space-y-1 text-sm leading-6">
                <p><I18N>基於保護您的資訊安全，建議定期六個月更新使用者密碼</I18N></p>
                <p><I18N>來維護您在「慈濟醫療志業學習網」上的學習資料，感恩 !!</I18N></p>
            </div>
            {error && (
                <p role="alert" className="mt-3 text-sm text-danger"><I18N>{error}</I18N></p>
            )}
            <div className="mt-5 flex flex-wrap gap-3 border-t border-solid border-gray-200 pt-4">
                <Link href="/change-password" className="rounded bg-main px-4 py-2 text-sm font-bold text-white">
                    <I18N>修改密碼</I18N>
                </Link>
                <button type="button" onClick={handleKeepPassword} disabled={submitting} aria-busy={submitting} aria-label={submitting ? translateText("處理中") : undefined}
                    className="rounded border border-gray-300 px-4 py-2 text-sm font-bold disabled:opacity-60">
                    {submitting ? <Spinner /> : translateText("使用舊密碼")}
                </button>
            </div>
        </dialog>
    )
}

const PasswordReminder = () => {
    const { isLogin, user, markPasswordChanged, expireSession } = useContext(LoginContext)
    const { pathname } = useLocation()
    if (!isLogin || !user.id || user.changepassword !== 'Y' || stripLocalePrefix(pathname) === '/change-password') return null

    return <ReminderDialog key={user.id} user={user} markPasswordChanged={markPasswordChanged} expireSession={expireSession} />
}

export default PasswordReminder
