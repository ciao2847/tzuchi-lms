import React, { useContext } from 'react'
import Spinner from 'components/Spinner'
import { DashboardContext } from 'contexts/DashboardProvider'
import DashboardStatus from 'components/DashboardStatus'
import I18N, { useTranslate } from 'components/I18N'
import AutoSwitchLink from 'components/AutoSwitchLink'

const LearningSummarySection = ({
    user = {},
    className = ''
}) => {
    const translateText = useTranslate()
    const { name = '' } = user
    const { data, status } = useContext(DashboardContext)
    const completed = new Set(data.passed.map(course => course.id))
    const total = new Set([...completed, ...data.history.map(course => course.id), ...data.coming.map(course => course.id)]).size
    const stats = [
        { id: 'upcoming', label: '待上課', count: data.coming.length, color: 'text-[#d96d21]' },
        { id: 'programs', label: '進行中學程', count: data.programs.inProgress.length, color: 'text-primary', href: '/dashboard?programs=1#learning-history' },
        { id: 'completed', label: '已完成課程', count: `${completed.size} / ${total}`, color: 'text-success' }
    ]
    const cardColors = 'border border-solid border-[#dfe7f1] bg-[#f8fbff]'
    const recent = [...data.coming].filter(course => course.start).sort((a, b) => a.start.localeCompare(b.start))[0]
    const title = recent?.title || '暫無資料'
    const dateTime = recent?.start || ''
    const displayTime = dateTime.replace('T', ' ') + (recent?.end ? ` ～ ${recent.end.replace('T', ' ')}` : '')
    const sectionClass = `flex min-h-[480px] min-w-0 flex-col justify-center rounded-[20px] border border-solid border-gray-200 bg-white/95 p-5 shadow-sm sm:min-h-[440px] sm:p-6 lg:min-h-[480px] xl:min-h-[440px] ${className}`

    if (status === 'loading' || status === 'idle') return <section
        className={sectionClass} aria-label={translateText("我的學習摘要")} aria-busy="true"
    >
        <Spinner block />
    </section>

    return (
        <section
            className={sectionClass}
            aria-labelledby="learning-summary-title"
        >
            <header className="mb-5 flex items-center gap-3">
                <span
                    className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#eaf3ff] text-secondary"
                    aria-hidden="true"
                >
                    <i className="icon icon-avatar text-[22px]" />
                </span>
                <div className="min-w-0">
                    <p className="text-[12px] font-medium leading-5 text-[#687d95]">
                        <I18N>我的學習摘要</I18N>
                    </p>
                    <h2
                        id="learning-summary-title"
                        className="truncate text-[20px] font-bold leading-7 text-primary"
                    >
                        {name}，<I18N>歡迎回來</I18N>
                    </h2>
                </div>
            </header>

            {status !== 'loading' && status !== 'success' && <DashboardStatus />}
            <ul className="mb-4 grid grid-cols-3 gap-2" aria-label={translateText('學習狀態')}>
                {stats.map(({ id, label, count, color, href }) => {
                    const className = `flex h-full min-w-0 flex-col items-center justify-center rounded-[8px] px-2 py-3 text-center ${cardColors} ${color}`
                    const content = <>
                        <strong className="text-[22px] font-bold leading-7">{status === 'success' ? count : '—'}</strong>
                        <span className="mt-0.5 inline-flex items-center gap-1 text-[12px] font-bold leading-4">
                            <I18N>{label}</I18N>
                            {href && <i className="icon icon-arrow-right shrink-0 text-[10px]" aria-hidden="true" />}
                        </span>
                    </>
                    return <li key={id} className="min-w-0">
                        {href ? <AutoSwitchLink href={href} className={className}>{content}</AutoSwitchLink>
                            : <div className={className}>{content}</div>}
                    </li>
                })}
            </ul>

            <article className={`mb-5 min-h-[128px] rounded-[10px] p-4 ${cardColors}`}>
                <p className="mb-1 text-[12px] font-bold leading-5 text-secondary">
                    <I18N>下一堂課程</I18N>
                </p>
                <h3 className="line-clamp-2 min-h-10 text-[14px] font-bold leading-5 text-primary">
                    {status === 'success' ? title : '—'}
                </h3>
                <p className="mt-2 flex min-h-5 items-center gap-2 text-[12px] leading-5 text-[#55718f]">
                    {dateTime && <i
                        className="icon icon-calendar shrink-0 text-[13px] text-secondary"
                        aria-hidden="true"
                    />}
                    <time dateTime={dateTime}>{displayTime}</time>
                </p>
            </article>

            <AutoSwitchLink
                href="/forgot-password"
                className="inline-flex min-h-10 items-center justify-center rounded-[6px] bg-main px-3 py-2 text-center text-[13px] font-bold leading-5 text-white transition-colors hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
                <I18N>忘記密碼</I18N>
            </AutoSwitchLink>
        </section>
    )
}

export default React.memo(LearningSummarySection)
