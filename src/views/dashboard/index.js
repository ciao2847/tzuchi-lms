import React, { useContext, useEffect, useMemo, useRef, useState } from 'react'
import useLocale, { localizedHref, useLocalizedNavigate } from 'hooks/useLocale'
import { useHref, useSearchParams } from 'react-router-dom'
import { DashboardContext } from 'contexts/DashboardProvider'
import DashboardStatus from 'components/DashboardStatus'
import AnchorFix from 'components/AnchorFix'
import { ANNUAL_COURSE_STATUSES, getTaipeiYear } from 'adapters/learningHistoryAdapter'
import { getCalendarEvents } from 'adapters/dashboardAdapter'
import LearningHistory from './AnnualLearningHistory'
import ExternalHistory from './ExternalHistory'
import ProgramSummary from './ProgramSummary'
import SearchableProgramSelector from './SearchableProgramSelector'
import useDashboardPreference from './useDashboardPreference'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/react/daygrid'
import classicThemePlugin from '@fullcalendar/react/themes/classic'
import I18N, { useTranslate } from 'components/I18N'
import AutoSwitchLink, { textLinkClassName } from 'components/AutoSwitchLink'
import NotificationDetailDialog from 'components/NotificationDetailDialog'
import Select from 'components/Select'
import TitleBlk from 'components/TitleBlk'
import Spinner from 'components/Spinner'
import useMedia from 'hooks/useMedia'
import { getProgramInfo } from 'api/dashboard'
import { LoginContext } from 'contexts/LoginProvider'

const WEEKDAY_LABELS = ['日', '一', '二', '三', '四', '五', '六']

const HISTORY_TABS = [
    { id: 'program', title: '我的學程' },
    { id: 'learning', title: '學習歷程' },
    { id: 'external', title: '外訓歷程' },
    { id: 'finished', title: '已結束的學程' }
]

const isHistoryTab = value => HISTORY_TABS.some(tab => tab.id === value)

const COURSE_STATUS_CONFIG = {
    notStarted: {
        label: '尚未選課之學分數',
        image: 'state-01.png'
    },
    inProgress: {
        label: '已選課，但尚未完成之學分數',
        image: 'state-02.png'
    },
    complete: {
        label: '已完成之學分數',
        image: 'state-03.png'
    },
    overdueComplete: {
        label: '超過修課期限完成之學分數',
        image: 'state-05.png'
    },
    failed: {
        label: '未通過之學分數',
        image: 'state-04.png'
    }
}

const COURSE_STATUS_LEGEND = [
    'notStarted',
    'inProgress',
    'complete',
    'overdueComplete',
    'failed'
]

const LINE_ICON_MAP = {
    bulb: 'bulb',
    calendar: 'calendar',
    chart: 'grid',
    chevron: 'arrow-right',
    document: 'doc',
    help: 'info',
    user: 'avatar'
}

const getLineIconSizeClass = (name, className) => {
    if (className.includes('h-3')) return 'text-[10px] md:text-[12px]'
    if (className.includes('h-4')) return 'text-[12px] md:text-[16px]'
    if (className.includes('h-7')) return 'text-[22px] md:text-[28px]'
    if (name === 'bulb') return 'h-5 w-5 text-[18px] md:text-[20px]'
    return 'h-5 w-5 text-[14px] md:text-[20px]'
}

const LineIcon = ({ name, className = '' }) => (
    <i
        className={`icon icon-${
            LINE_ICON_MAP[name] || 'arrow-right'
        } shrink-0 ${getLineIconSizeClass(name, className)} ${className}`}
        aria-hidden="true"
    />
)

const CALENDAR_STATUSES = [
    { id: 'pending', title: '未完成', color: 'border-main bg-main text-white' },
    { id: 'registered', title: '已報名', color: 'border-primary bg-primary text-white' },
    { id: 'complete', title: '已完成', color: 'border-success bg-success text-white' }
]

const CalendarStatusFilters = ({ selected, onToggle }) => {
    const translateText = useTranslate()
    return (
        <div role="group" aria-label={translateText('行事曆課程狀態篩選')} className="flex shrink-0 flex-col gap-1 md:flex-row md:items-center md:gap-2">
            {CALENDAR_STATUSES.map(({ id, title, color }) => {
                const pressed = selected.includes(id)
                return (
                    <button key={id} type="button" data-single-line aria-pressed={pressed} onClick={() => onToggle(id)}
                        className={`inline-flex min-h-8 items-center justify-center whitespace-nowrap rounded-full border border-solid px-2.5 py-1 text-[12px] font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary md:min-h-9 md:px-3 xl:text-[14px] ${pressed ? 'border-[#68747c] bg-[#68747c] text-white hover:border-[#55616a] hover:bg-[#55616a]' : color}`}>
                        <I18N>{title}</I18N>
                    </button>
                )
            })}
        </div>
    )
}

const CalendarControls = ({ calendarTitle, onMove }) => {
    const translateText = useTranslate()
    return (
        <div className="ml-auto flex max-w-full flex-col items-end gap-1.5 md:flex-row md:flex-wrap md:items-center md:justify-end md:gap-3">
        <h2 className="text-right text-[23px] font-bold leading-6 xl:text-[27px] xl:leading-8">
            {calendarTitle}
        </h2>
        <div className="flex min-h-8 shrink-0 items-end gap-1 md:min-h-9 md:items-stretch md:gap-2">
            <button
                type="button"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-[4px] bg-primary max-md:!min-h-8 md:h-auto text-white transition-colors hover:bg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary md:w-14"
                aria-label={translateText("上一個月")}
                onClick={() => onMove('prev')}
            >
                <LineIcon name="chevron" className="h-3 w-3 rotate-180" />
            </button>
            <button
                type="button"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-[4px] bg-primary max-md:!min-h-8 md:h-auto text-white transition-colors hover:bg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary md:w-14"
                aria-label={translateText("下一個月")}
                onClick={() => onMove('next')}
            >
                <LineIcon name="chevron" className="h-3 w-3" />
            </button>
            <button
                type="button"
                data-single-line
                className="inline-flex min-h-8 items-center justify-center rounded-[4px] bg-[#8995aa] px-2 py-1 text-[12px] font-bold text-white transition-colors hover:bg-[#6e7d95] focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary md:px-4 xl:text-[14px]"
                onClick={() => onMove('today')}
            >
                <I18N>回到今天</I18N>
            </button>
        </div>
    </div>
    )
}

const HistoryTabs = ({ activeTab, onChange }) => (
    <ul className="grid grid-cols-4 border-b border-solid border-[#dce5f0]">
        {HISTORY_TABS.map(({ icon, id, title }) => {
            const isActive = activeTab === id

            return (
                <li key={id} className="min-w-0">
                    <button
                        type="button"
                        className={`relative flex h-[52px] w-full items-center justify-center gap-1 px-1 text-[13px] font-bold leading-4 transition-colors md:h-[66px] md:gap-2 md:text-[15px] xl:text-[17px] xl:leading-6 ${
                            isActive
                                ? 'text-main after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-full after:bg-main'
                                : 'text-primary hover:text-secondary'
                        }`}
                        aria-pressed={isActive}
                        onClick={() => onChange(id)}
                    >
                        <span
                            className="shrink-0 text-[13px] md:text-[22px]"
                            aria-hidden="true"
                        >
                            {icon}
                        </span>
                        <span className="history-tab-label min-w-0 truncate" title={title}>
                            <I18N>{title}</I18N>
                        </span>
                    </button>
                </li>
            )
        })}
    </ul>
)

const ProgramSelector = ({ programs, selectedProgram, onChange, status }) => {
    const translateText = useTranslate()
    if (status === 'loading') return <Spinner block />
    if (!programs.length) return <p className="py-3 text-[14px] text-[#8292a7]">
        {status === 'idle' ? translateText("請先登入以查看學程") : translateText("暫無資料")}
    </p>
    return (
        <div className="py-2 md:px-1 md:py-3">
            <label className="sr-only" htmlFor="program-select">
                <I18N>選擇學程</I18N>
            </label>
            <Select
                id="program-select"
                wrapperClassName="md:hidden"
                className="!h-[42px] !rounded-none !border-[#1769d2] !bg-[#edf3fc] !px-5 !text-[14px] !text-[#0755cf]"
                menuClassName="!rounded-none"
                truncateOptions
                value={selectedProgram}
                title={programs.find(program => program.id === selectedProgram)?.title || ''}
                onChange={({ target: { value } }) => onChange(value)}
            >
                {programs.map(({ id, title }) => (
                    <option key={id} value={id} title={title}>
                        {title}
                    </option>
                ))}
            </Select>

            <ul className="hidden grid-cols-3 gap-2 md:grid">
                {programs.map(({ id, title }) => {
                    const isSelected = selectedProgram === id

                    return (
                        <li key={id} className="min-w-0">
                            <button
                                type="button"
                                title={title}
                                className={`block h-10 w-full min-w-0 max-w-full overflow-hidden rounded-full border border-solid px-4 py-2 text-[13px] font-normal leading-5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary xl:text-[14px] ${
                                    isSelected
                                        ? 'border-blue bg-[#eaf3ff] text-blue ring-2 ring-blue/15'
                                        : 'border-[#dce5f0] bg-white text-default hover:border-secondary hover:bg-[#f3f7fd]'
                                }`}
                                aria-pressed={isSelected}
                                onClick={() => onChange(id)}
                            >
                                <span className="block w-full truncate text-center"><I18N>{title}</I18N></span>
                            </button>
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}

const ProgramInfoRow = ({ children, icon, iconColor = 'text-secondary' }) => (
    <div className="flex items-start gap-2 border-b border-solid border-[#e1e8f1] px-2 py-2.5 last:border-b-0 md:px-5 md:py-3">
        <LineIcon name={icon} className={`mt-[1px] ${iconColor}`} />
        <div className="min-w-0 flex-1 text-[13px] font-medium leading-5 text-[#405a78] md:text-[13px] md:leading-6 xl:text-[15px] xl:leading-7">
            {children}
        </div>
    </div>
)

const CourseStatusIcon = ({ status, decorative = false, large = false }) => {
    const translateText = useTranslate()
    const { image, label } = COURSE_STATUS_CONFIG[status] || {}
    if (!image) return <span aria-label={translateText("未知燈號")}>？</span>

    return (
        <img
            src={`${process.env.BASE_PATH}/images/global/${image}`}
            alt={decorative ? '' : label}
            title={decorative ? undefined : label}
            aria-hidden={decorative || undefined}
            className={`shrink-0 object-contain h-[13px] w-[13px] md:h-4 md:w-4 xl:h-5 xl:w-5`}
        />
    )
}

export const ProgressCourseList = ({ courses, emptyText, showStatus = false }) =>
    courses.length ? (
        <ul className="space-y-1 md:space-y-2">
            {courses.map(({ id, status, title, type }, index) => (
                <li key={`${id}-${index}`} className="break-words">
                    {showStatus && (
                        <>
                            <span>{status}</span>{' '}
                        </>
                    )}
                    {type && <span className="mr-1">【{type}】</span>}
                    {!id || ["morning", "other", "[morning]", "[other]"].includes(status.trim().toLowerCase()) ? <span className="text-primary">{title}</span> : <AutoSwitchLink
                        href={`/course/${encodeURIComponent(id)}`}
                        className={textLinkClassName}
                    >
                        {title}
                    </AutoSwitchLink>}
                </li>
            ))}
        </ul>
    ) : (
        <p>{emptyText}</p>
    )

const CourseProgressDetails = ({
    availableCourses,
    completedCourses,
    title
}) => {
    const translateText = useTranslate()
    return (
        <div
        className="space-y-2 break-words md:space-y-4"
        aria-live="polite"
        aria-atomic="true"
    >
        <p className="font-bold">{title}</p>
        <section>
            <h3 className="mb-1 font-bold"><I18N>◎已上課程資訊</I18N></h3>
            <ProgressCourseList
                courses={completedCourses}
                emptyText={translateText("暫無資料")}
                showStatus={true}
            />
        </section>
        <section>
            <h3 className="mb-1 font-bold"><I18N>◎其他可選之課程</I18N></h3>
            <ProgressCourseList
                courses={availableCourses}
                emptyText={translateText("暫無資料")}
            />
        </section>
    </div>
    )
}

export const CourseProgressTable = ({ categories, preferenceOwner, programId }) => {
    const translateText = useTranslate()
    const detailsRef = useRef(null)
    const [selectedCategoryId, setSelectedCategoryId] = useDashboardPreference(
        preferenceOwner, `program-category:${encodeURIComponent(programId || '')}`, ''
    )
    const selectedCategory = categories.find(({ id }) => id === selectedCategoryId) || categories[0]
    if (!selectedCategory) return <p role="status" className="min-h-[340px] p-4 text-default md:min-h-[480px]"><I18N>暫無資料</I18N></p>
    const rowCount = Math.max(categories.length, 11)
    const emptyRowCount = rowCount - categories.length
    const { title, courses } = selectedCategory
    const completedCourses = courses.filter(course => course.status !== '')
    const availableCourses = courses.filter(course => course.status === '')

    const selectCategory = (categoryId) => {
        if (categoryId !== selectedCategory.id && detailsRef.current) {
            detailsRef.current.scrollTop = 0
        }
        setSelectedCategoryId(categoryId)
    }

    return (
        <div className="overflow-x-auto border-t border-solid border-[#dfe7f1]">
            <table className="h-[340px] w-full table-fixed border-collapse text-left text-[11px] leading-4 text-default md:h-[480px] md:text-[12px] xl:text-[15px] xl:leading-6">
                <thead>
                    <tr className="bg-[#f3f7fd]">
                        <th
                            scope="col"
                            className="w-[32%] border-b border-r border-solid border-[#dfe7f1] px-2 py-1.5 font-bold md:w-[35%] md:px-4 md:py-2"
                        >
                            <I18N>類別</I18N>
                        </th>
                        <th
                            scope="col"
                            className="w-[23%] border-b border-r border-solid border-[#dfe7f1] px-1 py-1.5 font-bold md:px-4 md:py-2"
                        >
                            <I18N>修課情況</I18N>
                        </th>
                        <th
                            scope="col"
                            className="w-[45%] border-b border-solid border-[#dfe7f1] px-2 py-1.5 font-bold md:w-[42%] md:px-4 md:py-2"
                        >
                            <I18N>詳細說明</I18N>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {categories.map((category, index) => {
                        const isSelected = category.id === selectedCategory.id
                        const isLastRow = index === rowCount - 1
                        const cellClass = `${
                            isLastRow ? '' : 'border-b'
                        } border-r border-solid border-[#dfe7f1] align-middle ${
                            isSelected ? 'bg-[#eaf3ff]' : 'bg-white'
                        }`

                        return (
                            <tr key={category.id}>
                                <td
                                    colSpan={2}
                                    className={cellClass}
                                    onMouseEnter={() =>
                                        selectCategory(category.id)
                                    }
                                >
                                    <button
                                        type="button"
                                        className="grid min-h-7 w-full grid-cols-[32fr_23fr] items-stretch text-left font-medium hover:text-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-secondary md:min-h-10 md:grid-cols-[35fr_23fr]"
                                        aria-pressed={isSelected}
                                        onFocus={() =>
                                            selectCategory(category.id)
                                        }
                                        onClick={() =>
                                            selectCategory(category.id)
                                        }
                                    >
                                        <span className="flex items-center border-r border-solid border-[#dfe7f1] px-2 py-1 md:px-4 md:py-2">
                                            <I18N params={[category.title, category.credit]}>{'{0}（{1} 學分）'}</I18N>
                                        </span>
                                        <span className="flex flex-wrap content-center items-center gap-1 px-1 py-1 md:gap-2 md:px-4 md:py-2">
                                        <span className="sr-only"><I18N>修課情況：</I18N></span>
                                        {category.states.map(
                                            (status, stateIndex) => (
                                                <CourseStatusIcon
                                                    key={`${category.id}-${status}-${stateIndex}`}
                                                    status={status}
                                                />
                                            )
                                        )}
                                        </span>
                                    </button>
                                </td>
                                {index === 0 && (
                                    <td
                                        rowSpan={rowCount}
                                        className="bg-white px-2 py-2 align-top md:px-4 md:py-3"
                                    >
                                        <div
                                            ref={detailsRef}
                                            role="region"
                                            aria-label={translateText("詳細說明")}
                                            tabIndex={0}
                                            className="h-[300px] overflow-y-auto break-words p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-secondary md:h-[430px]"
                                        >
                                            <CourseProgressDetails
                                                title={title}
                                                completedCourses={
                                                    completedCourses
                                                }
                                                availableCourses={
                                                    availableCourses
                                                }
                                            />
                                        </div>
                                    </td>
                                )}
                            </tr>
                        )
                    })}
                    {Array.from({ length: emptyRowCount }, (_, index) => (
                        <tr key={`empty-${index}`} aria-hidden="true">
                            <td className={`border-r border-solid border-[#dfe7f1] bg-white ${index < emptyRowCount - 1 ? 'border-b' : ''}`}>
                                <div className="min-h-7 md:min-h-10" />
                            </td>
                            <td className={`border-r border-solid border-[#dfe7f1] bg-white ${index < emptyRowCount - 1 ? 'border-b' : ''}`} />
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

const CollapsiblePanel = ({ children, icon, isDefaultOpen = false, title }) => {
    const [isOpen, setIsOpen] = useState(isDefaultOpen)

    return (
        <section className="overflow-hidden rounded-[6px] border border-solid border-[#e0e8f2] bg-white">
            <button
                type="button"
                className="flex min-h-[42px] w-full items-center gap-2 bg-[#f3f7fd] px-3 py-2 text-left text-[14px] font-bold text-default transition-colors hover:bg-[#eaf1fb] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-secondary md:min-h-[48px] md:px-5 md:text-[16px] xl:text-[18px]"
                aria-expanded={isOpen}
                onClick={() => setIsOpen((currentValue) => !currentValue)}
            >
                {icon && <LineIcon name={icon} className="text-blue-light" />}
                <span className="min-w-0 flex-1">
                    <I18N>{title}</I18N>
                </span>
                <LineIcon
                    name="chevron"
                    className={`h-4 w-4 text-blue transition-transform ${
                        isOpen ? '-rotate-90' : 'rotate-90'
                    }`}
                />
            </button>
            {isOpen && children}
        </section>
    )
}

export const NoticeCard = ({ items, onSelect, title, tone, emptyText, status }) => {
    const translateText = useTranslate()
    return (
        <section className="overflow-hidden rounded-[9px] border border-solid border-[#dce5f0] bg-white [box-shadow:0_2px_12px_rgba(9,58,123,0.04)]">
            <header className="flex h-[58px] items-center justify-between border-b border-solid border-[#e6ecf4] px-5">
                <h2 className="text-[17px] font-bold text-primary xl:text-[19px]">
                    <I18N>{title}</I18N>
                </h2>
            </header>
            {status === 'loading' || status === 'idle' ? <Spinner block className="h-[256px]" /> : <ul className="max-h-[256px] overflow-y-auto overscroll-contain px-5 py-2">
                {!items.length && <li role="status" className="py-3 text-[13px] text-[#8292a7]"><I18N>暫無資料</I18N></li>}
                {items.map((item) => (
                    <li key={item.id}>
                        <button
                            type="button"
                            className="flex h-12 w-full items-center gap-3 rounded-[4px] py-3 text-left transition-colors hover:bg-[#f7f9fd] focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
                            aria-haspopup="dialog"
                            aria-label={translateText('查看{0}', [item.title])}
                            onClick={() => onSelect(item)}
                        >
                            <span
                                className={`h-2 w-2 shrink-0 rounded-full ${
                                    tone === 'red' ? 'bg-danger' : 'bg-blue-light'
                                } ${item.isUnread ? '' : 'opacity-45'}`}
                                aria-hidden="true"
                            />
                            <span title={item.title} className="min-w-0 flex-1 truncate text-[11px] font-semibold text-default xl:text-[13px]">
                                {item.title}
                            </span>
                            <time className="shrink-0 text-[10px] text-[#8292a7] xl:text-[12px]">
                                {item.date}
                            </time>
                        </button>
                    </li>
                ))}
            </ul>}
        </section>
    )
}

export const ProgramDetails = ({ programId, renderSummary }) => {
    const translateText = useTranslate()
    const { expireSession, user } = useContext(LoginContext)
    const [result, setResult] = useState({ status: 'loading' })
    useEffect(() => {
        const controller = new AbortController()
        setResult({ status: 'loading', programId, owner: user.id })
        getProgramInfo(programId, controller.signal, user.userkey).then(data => {
            if (!controller.signal.aborted) setResult({ status: 'success', data, programId, owner: user.id })
        }).catch(error => {
            if (controller.signal.aborted) return
            if (error.status === 401) {
                setResult({ status: 'expired', programId, owner: user.id })
                expireSession()
                return
            }
            setResult({ status: 'error', programId, owner: user.id })
        })
        return () => controller.abort()
    }, [programId, user.id, user.userkey, expireSession])
    if (result.programId !== programId || result.owner !== user.id || result.status === 'loading') return (
        <Spinner block className="h-[480px] p-4 md:h-[640px]" />
    )
    if (result.status === 'expired') return <p role="alert" className="min-h-[480px] p-4 md:min-h-[640px]"><AutoSwitchLink href="/login"><I18N>登入時效已過期或尚未登入，請重新登入。</I18N></AutoSwitchLink></p>
    if (result.status === 'error') return <div role="status" className="min-h-[480px] p-4 md:min-h-[640px]">
        <p><I18N>暫無資料</I18N></p>
    </div>
    return <>
        {renderSummary?.(result.data.summary)}
        <div className="mt-3 space-y-2">
            <CollapsiblePanel title={translateText("修課列表")} isDefaultOpen={true}>
                <CourseProgressTable categories={result.data.categories} preferenceOwner={user.id} programId={programId} />
            </CollapsiblePanel>
            <CollapsiblePanel title={translateText("修課說明")} icon="help">
                <ul className="grid xl:gap-3 border-t border-solid border-[#e1e8f1] p-2 xl:p-4 text-[13px] leading-5 text-default md:grid-cols-2 md:px-5 xl:grid-cols-3 xl:text-[15px] xl:leading-6">
                    {COURSE_STATUS_LEGEND.map((status) => (
                        <li key={status} className="flex items-center gap-2">
                            <CourseStatusIcon
                                status={status}
                                decorative
                                large
                            />
                            <span className="min-w-0 pt-0.5">
                                <I18N>
                                    {COURSE_STATUS_CONFIG[status].label}
                                </I18N>
                            </span>
                        </li>
                    ))}
                </ul>
            </CollapsiblePanel>
        </div>
    </>
}

const Page = () => {
    const translateText = useTranslate()
    const navigate = useLocalizedNavigate()
    const isMobile = useMedia('(max-width: 767px)')
    const { data, status, markRead } = useContext(DashboardContext)
    const { isLogin, user } = useContext(LoginContext)
    const preferenceOwner = isLogin ? user.id : null
    const locale = useLocale()
    const courseBasePath = useHref(localizedHref('/course', locale))
    const [calendarStatuses, setCalendarStatuses] = useState([])
    const toggleCalendarStatus = id => setCalendarStatuses(current =>
        current.includes(id) ? current.filter(status => status !== id) : [...current, id])
    const calendarEvents = useMemo(() => {
        const events = getCalendarEvents(data, courseBasePath)
        return calendarStatuses.length
            ? events.filter(event => calendarStatuses.includes(event.extendedProps.tone)) : events
    }, [data, courseBasePath, calendarStatuses])
    const calendarRef = useRef(null)
    const [calendarMonthTime, setCalendarMonthTime] = useState(Date.now)
    const calendarMonth = new Date(calendarMonthTime)
    const calendarTitle = locale !== 'zh-tw'
        ? new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(calendarMonth)
        : `${calendarMonth.getFullYear()}年${calendarMonth.getMonth() + 1}月`
    const [preferredTab, setPreferredTab] = useDashboardPreference(preferenceOwner, 'tab', 'program', isHistoryTab)
    const [search, setSearch] = useSearchParams()
    const requestedStatus = search.get('courseStatus')
    const courseStatus = ANNUAL_COURSE_STATUSES.some(({ id }) => id === requestedStatus) ? requestedStatus : null
    const showAnnualCourses = Boolean(courseStatus)
    const showPrograms = search.get('programs') === '1'
    const focusHistory = showAnnualCourses || showPrograms
    const activeTab = showAnnualCourses ? 'learning' : showPrograms ? 'program' : preferredTab
    const requestedYear = search.get('year')
    const year = /^[1-9]\d{3}$/.test(requestedYear || '') ? Number(requestedYear) : getTaipeiYear()
    useEffect(() => {
        if (!focusHistory) return undefined
        const frame = requestAnimationFrame(() => {
            document.getElementById('learning-history')?.scrollIntoView({ block: 'start' })
        })
        return () => cancelAnimationFrame(frame)
    }, [focusHistory, showPrograms])

    const changeTab = tab => {
        setPreferredTab(tab)
        if (!focusHistory) return
        const next = new URLSearchParams(search)
        next.delete('programs')
        next.delete('courseStatus')
        next.delete('year')
        setSearch(next)
    }

    const changeAnnualFilter = (nextStatus, nextYear) => {
        const next = new URLSearchParams(search)
        next.set('courseStatus', nextStatus)
        next.set('year', String(nextYear))
        setSearch(next)
    }
    const [inProgressProgram, setInProgressProgram] = useDashboardPreference(preferenceOwner, 'in-progress-program', '')
    const [finishedProgram, setFinishedProgram] = useDashboardPreference(preferenceOwner, 'finished-program', '')
    const isFinishedTab = activeTab === 'finished'
    const programs = isFinishedTab ? data.programs.past : data.programs.inProgress
    const selectedProgram = isFinishedTab ? finishedProgram : inProgressProgram
    const selectedProgramId = programs.some(program => program.id === selectedProgram)
        ? selectedProgram : programs[0]?.id || ''
    const selectedProgramSummary = programs.find(program => program.id === selectedProgramId)
    const [selectedNotice, setSelectedNotice] = useState(null)
    useEffect(() => setSelectedNotice(null), [status])
    const selectNotice = notice => { setSelectedNotice(notice); markRead?.(notice) }

    const moveCalendar = (action) => {
        const calendarApi = calendarRef.current?.getApi()
        if (calendarApi && typeof calendarApi[action] === 'function') {
            calendarApi[action]()
        }
    }

    const handleDatesSet = ({ view: { currentStart } }) => {
        setCalendarMonthTime(currentStart.getTime())
    }

    const getDayCellClass = ({ date, isOther, isToday }) => {
        return [
            'learning-fc-cell',
            date.getDay() === 0 ? 'is-sunday' : '',
            isOther ? 'is-other-month' : '',
            isToday ? '!bg-primary-light' : ''
        ]
            .filter(Boolean)
            .join(' ')
    }

    const getEventClass = ({ event: { extendedProps } }) => {
        const { tone = 'registered' } = extendedProps
        return `learning-fc-event is-${tone}`
    }

    return (
        <div className="min-h-screen pt-[var(--header-height)] text-primary">
            <TitleBlk
                title={translateText("我的學習行事曆")}
                icon="calendar"
                breadcrumbs={[{ title: '我的學習歷程' }]}
            />
            <div className="pb-10 pt-4 md:pt-6 xl:py-10">
                <div className="page-content-width">
                    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_330px] xl:items-start xl:gap-3">
                        <div className="min-w-0">
                            <section className="overflow-visible rounded-[8px] border border-solid border-[#dce5f0] bg-white px-2 pb-3 pt-2 [box-shadow:0_2px_14px_rgba(9,58,123,0.035)] md:px-4 md:pb-5 md:pt-4">
                                <div className="flex items-end gap-x-1.5 px-1 md:flex-wrap md:items-center md:gap-2 md:px-2">
                                    <CalendarStatusFilters selected={calendarStatuses} onToggle={toggleCalendarStatus} />
                                    <CalendarControls
                                        calendarTitle={calendarTitle}
                                        onMove={moveCalendar}
                                    />
                                </div>

                                <div className="learning-calendar__fullcalendar mt-2 md:mt-3">
                                    <FullCalendar
                                        ref={calendarRef}
                                        plugins={[
                                            dayGridPlugin,
                                            classicThemePlugin
                                        ]}
                                        themeSystem="classic"
                                        initialView="dayGridMonth"
                                        headerToolbar={false}
                                        height={isMobile ? 340 : 540}
                                        firstDay={0}
                                        fixedWeekCount={false}
                                        expandRows={true}
                                        showNonCurrentDates={true}
                                        dayHeaders={true}
                                        dayHeaderContent={({ date, inPopover }) =>
                                            inPopover
                                                ? date.toLocaleDateString(locale, { dateStyle: 'long' })
                                                : translateText(WEEKDAY_LABELS[date.getDay()])
                                        }
                                        dayHeaderClass="learning-fc-header-cell"
                                        dayHeaderInnerClass={({ inPopover }) =>
                                            inPopover ? 'sr-only' : 'learning-fc-header-inner'
                                        }
                                        dayCellClass={getDayCellClass}
                                        dayCellInnerClass="learning-fc-cell-inner"
                                        dayCellTopClass="learning-fc-cell-top"
                                        dayCellTopInnerClass="learning-fc-cell-top-inner"
                                        dayCellTopContent={({ date }) =>
                                            date.getDate()
                                        }
                                        eventClass={getEventClass}
                                        eventContent={({ event }) => <span className="block w-full truncate"
                                            title={`${event.extendedProps.course.start.replace('T', ' ')} ${event.title} ${event.extendedProps.course.classroom}`}>
                                            {event.extendedProps.course.start.slice(11, 16)} {event.title}
                                        </span>}
                                        events={calendarEvents}
                                        eventClick={({ event, jsEvent }) => {
                                            if (jsEvent.ctrlKey || jsEvent.metaKey || jsEvent.shiftKey || jsEvent.altKey) return
                                            jsEvent.preventDefault()
                                            navigate(`/course/${encodeURIComponent(event.extendedProps.course.id)}`)
                                        }}
                                        eventOrder="sortTime,title,id"
                                        eventOrderStrict={true}
                                        dayMaxEvents={isMobile ? 0 : 1}
                                        moreLinkText={(count) => `${count}+`}
                                        moreLinkContent={({ num }) => <span className="text-primary">{num}+</span>}
                                        moreLinkHint={(count) => `另有 ${count} 筆課程`}
                                        moreLinkClick="popover"
                                        popoverClass="learning-calendar-popover"
                                        popoverCloseClass="learning-calendar-popover__close"
                                        popoverCloseContent={() => <span aria-hidden="true">×</span>}
                                        moreLinkClass="learning-fc-more"
                                        displayEventTime={false}
                                        eventDisplay="block"
                                        editable={false}
                                        selectable={false}
                                        datesSet={handleDatesSet}
                                    />
                                </div>

                                <div className={`relative mt-1 md:mt-3 ${showPrograms ? 'min-h-[calc(100dvh-var(--header-height))]' : ''}`}>
                                    <AnchorFix id="learning-history" offset={0} mdOffset={0} xlOffset={0}
                                        className={showPrograms ? undefined : 'scroll-mt-4'} />
                                    <HistoryTabs
                                        activeTab={activeTab}
                                        onChange={changeTab}
                                    />
                                    {activeTab === 'learning' ? <>
                                        {courseStatus && (
                                            <div role="group" aria-label={translateText('課程狀態')} className="mt-3 flex flex-wrap gap-2">
                                                {ANNUAL_COURSE_STATUSES.map(({ id, label }) => (
                                                    <button key={id} type="button" aria-pressed={courseStatus === id}
                                                        onClick={() => changeAnnualFilter(id, year)}
                                                        className={`rounded-full border border-secondary px-4 py-2 text-sm font-bold ${courseStatus === id ? 'bg-secondary text-white' : 'bg-white text-secondary'}`}>
                                                        <I18N>{label}</I18N>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                        <LearningHistory courseStatus={courseStatus} selectedYear={courseStatus ? year : undefined}
                                            onYearChange={courseStatus ? nextYear => changeAnnualFilter(courseStatus, nextYear) : undefined} />
                                    </> : activeTab === 'external' ? <ExternalHistory /> : <>
                                    {isFinishedTab ? <SearchableProgramSelector
                                        searchWithButtons
                                        preferenceOwner={preferenceOwner}
                                        programs={programs}
                                        status={status}
                                        selectedProgram={selectedProgramId}
                                        onChange={setFinishedProgram}
                                    /> : <ProgramSelector
                                        programs={programs}
                                        status={status}
                                        selectedProgram={selectedProgramId}
                                        onChange={setInProgressProgram}
                                    />}
                                    {selectedProgramId && <ProgramDetails key={selectedProgramId} programId={selectedProgramId}
                                        renderSummary={summary => <ProgramSummary summary={summary} listed={selectedProgramSummary} />} />}
                                    </>}
                                </div>
                            </section>
                        </div>

                        <aside className="mt-3 hidden space-y-3 xl:mt-0 xl:block">
                            {status !== 'loading' && status !== 'idle' && <DashboardStatus />}
                            <NoticeCard
                                status={status}
                                title={translateText("通知信")}
                                items={data.messages}
                                emptyText={status === 'success' ? translateText("目前沒有通知信") : ''}
                                tone="blue"
                                onSelect={selectNotice}
                            />
                            <NoticeCard
                                status={status}
                                title={translateText("系統公告")}
                                items={data.announcements}
                                emptyText={status === 'success' ? translateText("目前沒有系統公告") : ''}
                                tone="red"
                                onSelect={selectNotice}
                            />
                        </aside>
                    </div>
                </div>
            </div>
            {selectedNotice && status === 'success' && (
                <NotificationDetailDialog
                    notice={selectedNotice}
                    onClose={() => setSelectedNotice(null)}
                />
            )}
        </div>
    )
}

export default React.memo(Page)
