import { changePassword } from 'api/auth'
import I18N, { useTranslate } from 'components/I18N'
import Spinner from 'components/Spinner'
import { LoginContext } from 'contexts/LoginProvider'
import React, { useContext, useId, useState } from 'react'
import swal from 'sweetalert'

const FIELDS = [
    { name: 'oldPassword', label: '輸入舊密碼', autoComplete: 'current-password' },
    { name: 'newPassword', label: '輸入新密碼', autoComplete: 'new-password' },
    { name: 'confirmPassword', label: '確認新密碼', autoComplete: 'new-password' }
]

export const validatePasswordChange = ({ oldPassword, newPassword, confirmPassword }) => {
    if (!oldPassword || !newPassword || !confirmPassword) return '請完整輸入舊密碼、新密碼及確認新密碼。'
    if (!newPassword.trim()) return '新密碼不可全部為空白。'
    if (!/[a-z]/i.test(newPassword) || !/[0-9]/.test(newPassword)) return '新密碼須包含英文及數字。'
    if (oldPassword === newPassword) return '新密碼不可與舊密碼相同。'
    if (newPassword !== confirmPassword) return '兩次輸入的新密碼不一致，請重新確認。'
    return ''
}

const ChangePassword = () => {
    const translateText = useTranslate()
    const { user, expireSession, markPasswordChanged } = useContext(LoginContext)
    const sectionId = useId()
    const [error, setError] = useState('')
    const [confirming, setConfirming] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [status, setStatus] = useState('')
    const handleSubmit = async event => {
        event.preventDefault()
        if (confirming) return
        const { currentTarget: form } = event
        const values = Object.fromEntries(new FormData(form))
        const message = validatePasswordChange(values)
        setError(message)
        setStatus('')
        setConfirming(true)
        try {
            if (message) {
                await swal({ title: translateText('請確認密碼'), text: translateText(message), icon: 'warning', button: translateText('返回修改') })
                return
            }
            const confirmed = await swal({
                title: translateText('確認修改密碼？'), text: translateText('請確認您已記住新密碼，修改後請使用新密碼登入。'),
                icon: 'warning', buttons: { cancel: translateText('返回檢查'), confirm: translateText('確認修改') }, dangerMode: false
            })
            if (confirmed) {
                if (!user.id) throw new Error('缺少登入身分資料，請重新登入。')
                setSubmitting(true)
                await changePassword({ uid: user.id, oldpwd: values.oldPassword, newpwd: values.newPassword, userkey: user.userkey })
                setSubmitting(false)
                setStatus('密碼已修改，下次登入請使用新密碼。')
                markPasswordChanged?.(user.id)
                form.reset()
                await swal({ title: translateText('密碼已修改'), text: translateText('下次登入請使用新密碼。'), icon: 'success', button: translateText('我知道了') })
            }
        } catch (error) {
            setStatus('')
            setError(error instanceof TypeError ? '無法連線，請稍後再試。' : error.message || '密碼修改失敗。')
            if (error.status === 401 || error.code === 'SESSION_EXPIRED') expireSession()
        } finally {
            setSubmitting(false)
            setConfirming(false)
        }
    }
    return <main className="pt-[var(--header-height)]">
        <section className="relative isolate flex min-h-[calc(100dvh-var(--header-height))] items-center justify-center bg-light px-4 py-10 md:px-6 xl:px-10" aria-labelledby={`${sectionId}-title`}>
            <img src={`${process.env.BASE_PATH}/images/index/login-bg-deco.png`} alt="" aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-auto w-full object-cover object-bottom" />
            <div className="relative z-[1] w-full max-w-[560px] rounded-[20px] border border-solid border-gray-200 bg-white/95 p-6 shadow-sm md:p-8">
                <div className="mb-6 text-center text-primary">
                    <h1 id={`${sectionId}-title`} className="text-[20px] font-bold leading-7"><I18N>修改密碼</I18N></h1>
                    <p className="mt-1 text-[13px] leading-4 text-gray-500"><I18N>慈濟醫療志業學習網</I18N></p>
                </div>
                <div className="mb-6 border-b border-solid border-gray-200 pb-6">
                    <h2 className="mb-2 text-[16px] font-medium leading-5 text-primary"><I18N>系統通知信箱</I18N></h2>
                    <p className="flex items-start gap-2 text-[14px] leading-6 text-primary"><i className="icon icon-mail mt-1 shrink-0 text-[16px] text-success" aria-hidden="true" /><span className="min-w-0 break-all">{user.mail || translateText("尚未設定通知信箱")}</span></p>
                </div>
                <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5" aria-labelledby={`${sectionId}-title`}>
                    <input type="text" name="username" value={user.account || ''} autoComplete="username" readOnly hidden />
                    {FIELDS.map(field => <div key={field.name}>
                        <label htmlFor={`${sectionId}-${field.name}`} className="mb-2 block text-[16px] font-medium leading-5 text-primary"><I18N>{field.label}</I18N></label>
                        <div className="relative">
                            <i className="icon icon-lock pointer-events-none absolute inset-y-0 left-3 text-[16px] leading-6 text-gray-400" aria-hidden="true" />
                            <input id={`${sectionId}-${field.name}`} name={field.name} type="password" autoComplete={field.autoComplete} placeholder={translateText(field.label)} required
                                aria-invalid={Boolean(error)} aria-describedby={error ? `${sectionId}-error` : undefined}
                                className="block h-10 w-full min-w-0 rounded border border-gray-200 bg-transparent py-2 pl-9 pr-3 text-[14px] leading-5 text-primary outline-none placeholder:text-gray-400 focus:border-secondary focus:ring-2 focus:ring-secondary/20" />
                        </div>
                    </div>)}
                    {error && <p id={`${sectionId}-error`} role="alert" className="text-[13px] leading-5 text-danger"><I18N>{error}</I18N></p>}
                    {status && <p role="status" className="text-[13px] leading-5 text-secondary"><I18N>{status}</I18N></p>}
                    <button type="submit" disabled={confirming} aria-busy={submitting} aria-label={submitting ? translateText("修改密碼") : undefined} className="flex h-10 w-full items-center justify-center rounded bg-main text-[16px] font-bold leading-6 text-white transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-main disabled:cursor-wait disabled:opacity-60">{submitting ? <Spinner color="#fff" /> : translateText("確認修改")}</button>
                </form>
            </div>
        </section>
    </main>
}

export default ChangePassword
