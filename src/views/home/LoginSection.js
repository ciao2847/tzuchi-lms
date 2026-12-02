import { adaptLoginUser } from 'adapters/authAdapter'
import { login as requestLogin } from 'api/auth'
import I18N, { useTranslate } from 'components/I18N'
import Spinner from 'components/Spinner'
import { LoginContext } from 'contexts/LoginProvider'
import React, { useContext, useEffect, useId, useState } from 'react'

const LoginSection = ({ onLogin, onForgotPassword, className = '', autoFocusAccount = false }) => {
    const translateText = useTranslate()
    const sectionId = useId()
    const { sessionExpired, sessionStatus, sessionError, retrySession } = useContext(LoginContext)
    const [showPassword, setShowPassword] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [errorMessage, setErrorMessage] = useState('')
    const accountDescription = [
        sessionExpired && `${sectionId}-session-expired`,
        errorMessage && `${sectionId}-login-error`
    ].filter(Boolean).join(' ') || undefined

    useEffect(() => {
        if (!autoFocusAccount) return undefined
        const frame = window.requestAnimationFrame(() => {
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
            document.getElementById(`${sectionId}-account`)?.focus({ preventScroll: true })
        })
        return () => window.cancelAnimationFrame(frame)
    }, [autoFocusAccount, sectionId])

    const handleSubmit = async (event) => {
        event.preventDefault()
        const { currentTarget } = event
        const values = new FormData(currentTarget)
        const { account = null, password = null } = Object.fromEntries(values)
        const remember = values.has('remember')

        if (!onLogin || isSubmitting || sessionStatus === 'checking') return

        setErrorMessage('')
        setIsSubmitting(true)

        try {
            const uid = String(account || '').trim()
            if (!uid || !password) throw new Error('請輸入帳號與密碼。')

            const result = await requestLogin({ uid, pwd: password, keeplogin: remember ? 1 : 0 })

            await onLogin({
                user: adaptLoginUser(result.data, uid),
                remember
            })
        } catch (error) {
            setErrorMessage(error instanceof TypeError
                ? '無法連線至登入服務，請確認網路及 API 跨來源存取設定。'
                : error?.message || '登入失敗，請稍後再試。')
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div
            className={`flex min-w-0 scroll-mt-[calc(var(--header-height)+16px)] flex-col justify-center rounded-[20px] border border-solid border-gray-200 bg-white/95 p-6 shadow-sm lg:min-h-[404px] ${className}`}
        >
            <div className="mb-6 text-center text-primary">
                <h2
                    id={`${sectionId}-login-title`}
                    className="text-[20px] font-bold leading-7"
                >
                    <I18N>歡迎登入</I18N>
                </h2>
                <p className="mt-1 text-gray-500 text-[13px] leading-4">
                    <I18N>慈濟醫療學習平台</I18N>
                </p>
            </div>
            {sessionStatus === 'error' && <div role="alert" className="mb-4 text-[13px] text-danger">
                <p><I18N>{sessionError}</I18N></p>
                <button type="button" className="mt-1 text-secondary underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary" onClick={retrySession}><I18N>重新確認登入狀態</I18N></button>
            </div>}
            <form
                className="flex flex-col gap-5"
                aria-labelledby={`${sectionId}-login-title`}
                aria-busy={isSubmitting || sessionStatus === 'checking'}
                onSubmit={handleSubmit}
            >
                <div>
                    <div className="mb-2 flex items-baseline gap-2">
                        <label htmlFor={`${sectionId}-account`} className="shrink-0 text-[16px] font-medium leading-5 text-primary">
                            <I18N>帳號</I18N>
                        </label>
                        <span id={`${sectionId}-session-expired`} role={sessionExpired ? 'alert' : undefined}
                            aria-hidden={sessionExpired ? undefined : true}
                            className={`min-w-0 text-[13px] leading-5 text-danger ${sessionExpired ? '' : 'invisible'}`}>
                            <I18N>登入時效已過期，請重新登入。</I18N>
                        </span>
                    </div>
                    <div className="relative">
                        <i
                            className="icon icon-avatar pointer-events-none absolute inset-y-0 left-3 text-[16px] leading-6 text-gray-400"
                            aria-hidden="true"
                        />
                        <input
                            id={`${sectionId}-account`}
                            name="account"
                            type="text"
                            autoComplete="username"
                            aria-invalid={Boolean(errorMessage)}
                            aria-describedby={accountDescription}
                            required
                            className="block h-10 w-full min-w-0 rounded border border-gray-200 bg-transparent py-2 pl-9 pr-3 text-[14px] leading-5 text-primary outline-none placeholder:text-gray-400 focus:border-secondary focus:ring-2 focus:ring-secondary/20"
                        />
                    </div>
                </div>
                <div>
                    <label
                        htmlFor={`${sectionId}-password`}
                        className="mb-2 block text-[16px] font-medium leading-5 text-primary"
                    >
                        <I18N>密碼</I18N>
                        <span className="ml-1 text-[12px] md:text-[13px]">
                            <I18N>（密碼已重置，請使用 lms＋帳號後 6 碼登入）</I18N>
                        </span>
                    </label>
                    <div className="relative">
                        <i
                            className="icon icon-lock pointer-events-none absolute inset-y-0 left-3 text-[16px] leading-6 text-gray-400"
                            aria-hidden="true"
                        />
                        <input
                            id={`${sectionId}-password`}
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            aria-invalid={Boolean(errorMessage)}
                            aria-describedby={
                                errorMessage
                                    ? `${sectionId}-login-error`
                                    : undefined
                            }
                            required
                            className="block h-10 w-full min-w-0 rounded border border-gray-200 bg-transparent py-2 pl-9 pr-11 text-[14px] leading-5 text-primary outline-none placeholder:text-gray-400 focus:border-secondary focus:ring-2 focus:ring-secondary/20"
                        />
                        <button
                            type="button"
                            aria-label={showPassword ? translateText("隱藏密碼") : translateText("顯示密碼")}
                            aria-pressed={showPassword}
                            onClick={() =>
                                setShowPassword((current) => !current)
                            }
                            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded text-gray-400 hover:text-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
                        >
                            <i
                                className={`icon ${
                                    showPassword ? 'icon-eye' : 'icon-eye-slash'
                                } text-[16px] leading-6`}
                                aria-hidden="true"
                            />
                        </button>
                    </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] leading-5 text-primary">
                    <label className="inline-flex cursor-pointer items-center gap-2">
                        <input
                            type="checkbox"
                            name="remember"
                            value="1"
                            defaultChecked
                            className="h-4 w-4 appearance-auto accent-primary"
                        />
                        <I18N>保持登入</I18N>
                    </label>
                    <button
                        type="button"
                        onClick={onForgotPassword}
                        className="text-secondary transition-colors hover:text-main focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary"
                    >
                        <I18N>忘記密碼</I18N>
                    </button>
                </div>
                {errorMessage && (
                    <p
                        id={`${sectionId}-login-error`}
                        className="-my-2 text-[12px] leading-5 text-danger"
                        role="alert"
                    >
                        <I18N>{errorMessage}</I18N>
                    </p>
                )}
                <button
                    type="submit"
                    disabled={isSubmitting || sessionStatus === 'checking'}
                    aria-busy={isSubmitting || sessionStatus === 'checking'}
                    aria-label={isSubmitting || sessionStatus === 'checking' ? translateText("確認登入狀態") : undefined}
                    className="flex h-10 w-full shrink-0 items-center justify-center rounded bg-main text-[16px] font-bold leading-6 text-white transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-main disabled:cursor-wait disabled:opacity-60"
                >
                    {isSubmitting || sessionStatus === 'checking' ? <Spinner color="#fff" /> : translateText("登入")}
                </button>
            </form>
        </div>
    )
}

export default React.memo(LoginSection)
