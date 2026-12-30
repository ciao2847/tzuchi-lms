import { forgetPassword } from 'api/auth'
import AutoSwitchLink from 'components/AutoSwitchLink'
import I18N, { useTranslate } from 'components/I18N'
import Spinner from 'components/Spinner'
import { DashboardContext } from 'contexts/DashboardProvider'
import { LoginContext } from 'contexts/LoginProvider'
import React, { useContext, useId, useRef, useState } from 'react'

const CONTACTS = [
    { campus: '花蓮', extension: '13643' },
    { campus: '台北', extension: '7304' },
    { campus: '台中', extension: '3345' },
    { campus: '大林', extension: '3345' }
]
const inputClass = 'block h-10 w-full min-w-0 rounded border border-gray-200 bg-transparent px-3 py-2 text-[14px] leading-5 text-primary outline-none placeholder:text-gray-400 focus:border-secondary focus:ring-2 focus:ring-secondary/20'

const ForgotPassword = () => {
    const translateText = useTranslate()
    const { isLogin, user, expireSession } = useContext(LoginContext)
    const { refresh } = useContext(DashboardContext)
    const sectionId = useId()
    const pending = useRef(false)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')
    const [sent, setSent] = useState(false)
    const handleSubmit = async event => {
        event.preventDefault()
        if (pending.current) return
        const form = event.currentTarget
        const uid = String(new FormData(form).get('uid') || '').trim()
        setError('')
        setSent(false)
        if (!uid) { setError('請輸入身分證字號。'); return }
        pending.current = true
        setSubmitting(true)
        try {
            await forgetPassword({ uid, userkey: user.userkey })
            if (isLogin) refresh()
            form.reset()
            setSent(true)
        } catch (error) {
            if (error.status === 401 && user.userkey) expireSession()
            setError(error instanceof TypeError ? '無法連線，請稍後再試。' : error.message || '寄信失敗，請稍後再試。')
        } finally { pending.current = false; setSubmitting(false) }
    }
    return <main className="pt-[var(--header-height)]">
        <section className="relative isolate flex min-h-[calc(100dvh-var(--header-height))] items-center justify-center bg-light px-4 py-10 md:px-6 xl:px-10" aria-labelledby={`${sectionId}-title`}>
            <img src={`${process.env.BASE_PATH}/images/index/login-bg-deco.png`} alt="" aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-auto w-full object-cover object-bottom" />
            <div className="relative z-[1] w-full max-w-[560px] rounded-[20px] border border-solid border-gray-200 bg-white/95 p-6 shadow-sm md:p-8">
                <div className="mb-6 text-center text-primary">
                    <h1 id={`${sectionId}-title`} className="text-[20px] font-bold leading-7"><I18N>忘記密碼</I18N></h1>
                    <p className="mt-1 text-[13px] leading-4 text-gray-500"><I18N>慈濟醫療志業學習網</I18N></p>
                </div>
                <div className="mb-6 space-y-2 text-[14px] leading-6 text-primary">
                    <p><I18N>請輸入您的身分證字號，申請密碼變更通知。登入後可在「通知信」查看。</I18N></p>
                </div>
                <aside aria-labelledby={`${sectionId}-reminder`} className="mb-6 rounded-[12px] border border-solid border-secondary/20 bg-secondary/5 p-4">
                    <h2 id={`${sectionId}-reminder`} className="mb-2 flex items-center gap-2 text-[14px] font-bold leading-5 text-primary"><i className="icon icon-info text-[16px]" aria-hidden="true" /><I18N>提醒</I18N></h2>
                    <p className="text-[13px] leading-6 text-primary"><I18N>若無法登入查看通知信，請聯絡所屬院區的教學部。</I18N></p>
                    <div className="mt-4 overflow-hidden rounded-[8px] border border-solid border-gray-200">
                        <table className="w-full table-fixed border-collapse text-center text-[12px] leading-5 text-primary sm:text-[13px]">
                            <caption className="sr-only"><I18N>各院區教學部聯絡分機</I18N></caption>
                            <thead><tr className="bg-white/70"><th scope="col" className="px-1 py-2 font-medium"><I18N>院區</I18N></th>
                                {CONTACTS.map(({ campus }) => <th scope="col" key={campus} className="px-1 py-2 font-medium"><I18N>{campus}</I18N></th>)}
                            </tr></thead>
                            <tbody><tr className="border-t border-solid border-gray-200 bg-white/40"><th scope="row" className="px-1 py-2 font-medium"><I18N>分機</I18N></th>
                                {CONTACTS.map(({ campus, extension }) => <td key={campus} className="px-1 py-2 tabular-nums">{extension}</td>)}
                            </tr></tbody>
                        </table>
                    </div>
                </aside>
                <form onSubmit={handleSubmit} className="flex flex-col gap-5" aria-busy={submitting}>
                    <div>
                        <label htmlFor={`${sectionId}-account`} className="mb-2 block text-[16px] font-medium leading-5 text-primary"><I18N>身分證字號</I18N></label>
                        <div className="relative">
                            <i className="icon icon-avatar pointer-events-none absolute inset-y-0 left-3 text-[16px] leading-6 text-gray-400" aria-hidden="true" />
                            <input id={`${sectionId}-account`} name="uid" type="text" autoComplete="username" placeholder={translateText("請輸入身分證字號")} required aria-describedby={error ? `${sectionId}-error` : undefined} className={`${inputClass} pl-9`} />
                        </div>
                    </div>
                    {error && <p id={`${sectionId}-error`} role="alert" className="text-[13px] text-danger"><I18N>{error}</I18N></p>}
                    {sent && <div className="space-y-1 text-[14px] text-primary">
                        <p role="status"><I18N>已送出申請，請在登入後的「通知信」查看密碼變更通知。</I18N></p>
                        {isLogin && <AutoSwitchLink href="/dashboard" className="text-blue-light underline underline-offset-2">
                            <I18N>我的學習行事曆</I18N>
                        </AutoSwitchLink>}
                    </div>}
                    <button type="submit" disabled={submitting} aria-busy={submitting} aria-label={submitting ? translateText("寄送通知信") : undefined} className="flex h-10 w-full items-center justify-center rounded bg-main text-[16px] font-bold text-white disabled:opacity-60">{submitting ? <Spinner color="#fff" /> : translateText("寄送通知信")}</button>
                </form>
            </div>
        </section>
    </main>
}

export default ForgotPassword
