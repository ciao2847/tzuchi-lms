import React, { useContext } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import useLocale, { localizedHref, stripLocalePrefix, useLocalizedNavigate } from 'hooks/useLocale'
import { LoginContext } from 'contexts/LoginProvider'
import EntranceSection from './EntranceSection'
import LoginSection from './LoginSection'
import LearningSummarySection from './LearningSummarySection'
import AnnouncementSection from './AnnouncementSection'
import FeaturedVideoSection from './FeaturedVideoSection'
import CategoryVideoSection from './CategoryVideoSection'
import useSdmVideos from 'api/useSdmVideos'

const Page = () => {
    const navigate = useLocalizedNavigate()
    const locale = useLocale()
    const { pathname, search } = useLocation()
    const isLoginPage = stripLocalePrefix(pathname).replace(/\/$/, '') === '/login'
    const { isLogin, login, user } = useContext(LoginContext)
    const { videos, status: sdmStatus } = useSdmVideos()

    if (isLoginPage && isLogin) return <Navigate replace to={localizedHref(`/${search}`, locale)} />

    return (
        <div className="bg-light pt-[var(--header-height)]">
            <section id="login" className="relative isolate flex min-h-[calc(100dvh-var(--header-height))] scroll-mt-[var(--header-height)] items-center justify-center bg-light px-4 py-10 md:px-6 xl:px-10">
                <img
                    src={`${process.env.BASE_PATH}/images/index/login-bg-deco.png`}
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-auto w-full object-cover object-bottom md:h-auto"
                    alt=""
                    aria-hidden="true"
                />
                <div className="relative z-[1] mx-auto grid w-full gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)] xl:max-w-[1200px] xl:gap-8 2xl:max-w-[1400px]">
                    {isLogin ? (
                        <LearningSummarySection
                            user={user}
                            className="lg:order-2"
                        />
                    ) : (
                        <LoginSection className="lg:order-2" onLogin={login} onForgotPassword={() => navigate('/forgot-password')} autoFocusAccount={isLoginPage} />
                    )}
                    <AnnouncementSection
                        className="h-full lg:order-1"
                    />
                </div>
            </section>
            <EntranceSection />
            <FeaturedVideoSection videos={videos} status={sdmStatus} />
            <CategoryVideoSection />
        </div>
    )
}

export default React.memo(Page)
