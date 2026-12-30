import { useTranslate } from 'components/I18N'
import React, { useContext } from 'react'
import { Navigate, Outlet, createPath, useLocation } from 'react-router-dom'
import { LoginContext } from 'contexts/LoginProvider'
import useLocale, { localizedHref } from 'hooks/useLocale'
import Spinner from 'components/Spinner'

const RequireLogin = ({ allowChecking = false }) => {
    const translateText = useTranslate()
    const locale = useLocale()
    const location = useLocation()
    const { isLogin, sessionStatus } = useContext(LoginContext)
    if (sessionStatus === 'checking' && allowChecking) return <Outlet />
    if (sessionStatus === 'checking') return <div
        role="status" aria-busy="true" aria-label={translateText("讀取資料")}
        className="flex flex-1 items-center justify-center px-4 pt-[var(--header-height)]">
        <Spinner size={12} color="#093a7b" />
    </div>
    if (!isLogin || sessionStatus !== 'success') return <Navigate to={localizedHref('/login', locale)} replace state={{ returnTo: createPath(location) }} />
    return <Outlet />
}

export default RequireLogin
