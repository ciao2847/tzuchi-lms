import AutoSwitchLink from 'components/AutoSwitchLink'
import I18N, { useTranslate } from 'components/I18N'
import DashboardStatus from 'components/DashboardStatus'
import NotificationDetailDialog from 'components/NotificationDetailDialog'
import Spinner from 'components/Spinner'
import ThumbFrame from 'components/ThumbFrame'
import { HOME_ANNOUNCEMENTS } from 'constants'
import { DashboardContext } from 'contexts/DashboardProvider'
import { LoginContext } from 'contexts/LoginProvider'
import React, { useContext, useEffect, useMemo, useState } from 'react'

export const AnnouncementCarousel = ({
    announcements,
    onSelect,
    loading = false,
    statusContent = null
}) => {
    const translateText = useTranslate()
    const [activeIndex, setActiveIndex] = useState(0)
    const currentIndex = activeIndex < announcements.length ? activeIndex : 0
    const { image } = announcements[currentIndex] || {}
    const { length: announcementCount } = announcements
    const Action = onSelect ? 'button' : AutoSwitchLink
    const showNavigation = !loading && !statusContent && announcementCount > 1

    useEffect(() => {
        if (!showNavigation) return undefined
        const timer = window.setInterval(() => {
            setActiveIndex(current => (current + 1) % announcementCount)
        }, 5000)
        return () => window.clearInterval(timer)
    }, [showNavigation, announcementCount])

    const changeAnnouncement = (direction) => {
        setActiveIndex(
            (current) =>
                (current + direction + announcementCount) % announcementCount
        )
    }

    return (
        <div
            className="relative min-w-0"
            role="region"
            aria-label={translateText("公告")}
            aria-busy={loading}
        >
            <article className="relative h-full overflow-hidden rounded-[20px] border border-solid border-gray-200 bg-[#e7effb] shadow-sm">
                {!loading && !statusContent && image && <ThumbFrame
                    src={image}
                    alt=""
                    ratio="16by9"
                    lazy={false}
                    className="!absolute inset-0 !h-full w-full !pb-0"
                />}
                <div className="announcement-backdrop absolute inset-0 bg-gradient-to-r from-[#e7effb] via-[#e7effb]/90 to-transparent" />
                <div className={`relative z-[1] flex min-h-[400px] flex-col items-start justify-center px-8 pt-12 lg:h-full lg:px-10 ${showNavigation ? 'pb-0 md:pb-12' : 'pb-12'}`}>
                    {loading ? <Spinner block className="h-[224px] w-full" /> : statusContent || (!announcementCount ? <p role="status" className="text-primary"><I18N>暫無資料</I18N></p> : <div
                        className="grid w-full sm:max-w-[65%]"
                        aria-live="polite"
                        aria-atomic="true"
                    >
                        {announcements.map((announcement, index) => {
                            const { id, category, title, description, link, isLinkOut } = announcement
                            const isActive = index === currentIndex

                            return (
                                <div
                                    key={id}
                                    className={`col-start-1 row-start-1 min-w-0 self-center ${isActive ? '' : 'invisible'}`}
                                    aria-hidden={!isActive}
                                >
                                    <span className="mb-5 inline-block rounded-full bg-[#e7f5df] px-3 py-1 text-[12px] font-bold leading-4 text-[#329500]">
                                        <I18N>{category}</I18N>
                                    </span>
                                    <h2 className="announcement-title mb-4 line-clamp-2 whitespace-pre-line text-[24px] font-bold leading-snug text-primary md:text-[28px]">
                                        <I18N>{title}</I18N>
                                    </h2>
                                    <p className="announcement-description mb-6 line-clamp-3 text-[14px] leading-6 text-primary md:line-clamp-2">
                                        <I18N>{description}</I18N>
                                    </p>
                                    <Action
                                        {...(onSelect ? { type: 'button', onClick: () => onSelect(announcement) } : { href: link, isLinkOut })}
                                        className="inline-flex items-center gap-3 rounded-full border border-solid border-secondary px-4 py-2 text-[14px] font-bold leading-5 text-secondary transition-colors hover:bg-secondary hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-secondary"
                                    >
                                        <I18N>查看詳細內容</I18N>
                                        <i
                                            className="icon icon-arrow-right text-[16px] leading-6"
                                            aria-hidden="true"
                                        />
                                    </Action>
                                </div>
                            )
                        })}
                    </div>)}
                </div>
                {showNavigation && (
                    <div className="relative z-[1] mb-5 mt-4 flex justify-center gap-2 md:absolute md:inset-x-0 md:bottom-5 md:m-0">
                        {announcements.map(({ id }, index) => (
                            <button
                                key={id}
                                type="button"
                                aria-label={`切換至第 ${index + 1} 則公告`}
                                aria-current={
                                    currentIndex === index ? 'true' : undefined
                                }
                                onClick={() => setActiveIndex(index)}
                                className="flex h-6 w-8 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
                            >
                                <span
                                    className={`h-2 w-6 rounded-full transition-colors ${
                                        currentIndex === index
                                            ? 'bg-main'
                                            : 'bg-secondary/50'
                                    }`}
                                    aria-hidden="true"
                                />
                            </button>
                        ))}
                    </div>
                )}
            </article>
            {showNavigation && (
                <>
                    <button
                        type="button"
                        aria-label={translateText("上一則")}
                        onClick={() => changeAnnouncement(-1)}
                        className="carousel-arrow absolute left-0 top-1/2 z-[2] flex size-10 -translate-x-1/3 -translate-y-1/2 items-center justify-center rounded-full bg-gray-200 text-primary transition-colors hover:bg-secondary hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary xl:-translate-x-1/2"
                    >
                        <i
                            className="icon icon-arrow-left"
                            aria-hidden="true"
                        />
                    </button>
                    <button
                        type="button"
                        aria-label={translateText("下一則")}
                        onClick={() => changeAnnouncement(1)}
                        className="carousel-arrow absolute right-0 top-1/2 z-[2] flex size-10 translate-x-1/3 -translate-y-1/2 items-center justify-center rounded-full bg-gray-200 text-primary transition-colors hover:bg-secondary hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary xl:translate-x-1/2"
                    >
                        <i
                            className="icon icon-arrow-right"
                            aria-hidden="true"
                        />
                    </button>
                </>
            )}
        </div>
    )
}

const AnnouncementSection = () => {
    const { isLogin } = useContext(LoginContext)
    const { data, status, markRead } = useContext(DashboardContext)
    const [selectedId, setSelectedId] = useState(null)
    const announcements = useMemo(() => data.announcements.map(notice => ({
        ...notice,
        category: '系統公告',
        description: notice.publishedAt
    })), [data.announcements])
    const selected = isLogin && status === 'success'
        ? data.announcements.find(({ id }) => id === selectedId)
        : undefined

    useEffect(() => { setSelectedId(null) }, [isLogin, status])

    const selectNotice = notice => {
        setSelectedId(notice.id)
        markRead(notice)
    }

    return <>
        <AnnouncementCarousel
            announcements={isLogin ? announcements : HOME_ANNOUNCEMENTS}
            onSelect={isLogin ? selectNotice : undefined}
            loading={isLogin && (status === 'loading' || status === 'idle')}
            statusContent={isLogin && status === 'error' ? <DashboardStatus /> : null}
        />
        {selected && <NotificationDetailDialog notice={selected} onClose={() => setSelectedId(null)} />}
    </>
}

export default React.memo(AnnouncementSection)
