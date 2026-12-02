import React, { useId, useState } from 'react'
import { saveAs } from 'file-saver'
import I18N, { useTranslate } from 'components/I18N'
import PaginatedList from 'components/PaginatedList'
import Select from 'components/Select'

const COURSES = [
    { id: 1, type: '實體課程', time: '2026-11-18 09:00', title: '臨床溝通與同理心', minutes: 90, enrollment: 32, views: 0 },
    { id: 2, type: '數位課程', time: '2026-09-10 14:00', title: '病人安全與異常事件通報', minutes: 60, enrollment: 86, views: 124 },
    { id: 3, type: '實體課程', time: '2026-05-21 10:00', title: '感染管制實務', minutes: 120, enrollment: 28, views: 0 },
    { id: 4, type: '數位課程', time: '2025-10-07 13:30', title: '資訊安全與個人資料保護', minutes: 45, enrollment: 74, views: 101 },
    { id: 5, type: '實體課程', time: '2025-06-12 09:00', title: '跨團隊照護工作坊', minutes: 120, enrollment: 24, views: 0 },
    { id: 6, type: '數位課程', time: '2024-12-03 15:00', title: '職場安全與健康', minutes: 60, enrollment: 68, views: 91 }
]
const YEARS = [...new Set(COURSES.map(({ time }) => time.slice(0, 4)))].sort().reverse()
const COLUMNS = [
    ['type', '類型'],
    ['time', '上課時間'],
    ['title', '課名'],
    ['minutes', '長度（分鐘）'],
    ['enrollment', '選課人數'],
    ['views', '點閱次數']
]

const TeachingHistoryTable = ({ data }) => {
    const translateText = useTranslate()
    return (
        <div role="region" aria-label={translateText('教學歷程')} tabIndex={0}
            className="overflow-x-auto rounded-[10px] border border-solid border-[#dce5f0] bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary">
            <table className="w-full min-w-[700px] border-collapse text-left text-[13px] leading-5 md:text-[14px]">
                <caption className="sr-only"><I18N>教學歷程</I18N></caption>
                <thead>
                    <tr className="bg-slate-100">
                        {COLUMNS.map(([key, label]) => (
                            <th key={key} scope="col" className="whitespace-nowrap px-3 py-4 font-semibold"><I18N>{label}</I18N></th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {data.map(course => (
                        <tr key={course.id} className="border-t border-solid border-[#e5ebf3] hover:bg-[#eaf3ff]">
                            {COLUMNS.map(([key]) => (
                                <td key={key} className={key === 'title' ? 'min-w-[180px] break-words px-3 py-3 font-semibold' : 'whitespace-nowrap px-3 py-3'}>
                                    {key === 'type' ? translateText(course.type) : course[key]}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

const escapeCsv = value => `"${String(value).replaceAll('"', '""')}"`

const TeachingHistory = () => {
    const translateText = useTranslate()
    const yearId = useId()
    const [year, setYear] = useState('')
    const courses = React.useMemo(() => year ? COURSES.filter(course => course.time.startsWith(`${year}-`)) : COURSES, [year])
    const formatNumber = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 })
    const summary = [
        ['實體課程數', courses.filter(course => course.type === '實體課程').length, '堂'],
        ['數位課程數', courses.filter(course => course.type === '數位課程').length, '堂'],
        ['累積總時數', courses.reduce((sum, course) => sum + course.minutes, 0) / 60, '小時'],
        ['選課總人數', courses.reduce((sum, course) => sum + course.enrollment, 0), '人次'],
        ['點閱總次數', courses.reduce((sum, course) => sum + course.views, 0), '次']
    ]

    const download = () => {
        const rows = [
            COLUMNS.map(([, label]) => translateText(label)),
            ...courses.map(course => COLUMNS.map(([key]) => key === 'type' ? translateText(course.type) : course[key]))
        ]
        const csv = rows.map(row => row.map(escapeCsv).join(',')).join('\r\n')
        saveAs(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }), `teaching-history-${year || 'all'}.csv`)
    }

    return (
        <section aria-label={translateText('教學歷程')} className="page-content-width pb-10 pt-4 text-primary md:pt-6 xl:py-10">
            <div className="rounded-[12px] border border-solid border-[#dce5f0] bg-white p-4 md:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="w-full sm:w-[190px]">
                        <label htmlFor={yearId} className="sr-only"><I18N>選擇開課年份</I18N></label>
                        <Select id={yearId} value={year} onChange={event => setYear(event.target.value)}
                            className="!h-[42px] !rounded-full !border-[#1769d2] !bg-[#edf3fc] !px-5 !text-[13px] !text-[#0755cf]">
                            <option value="">{translateText('所有年份')}</option>
                            {YEARS.map(option => <option key={option} value={option}>{translateText('{0}年', [option])}</option>)}
                        </Select>
                    </div>
                    <button type="button" onClick={download}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-solid border-primary px-4 text-[13px] font-bold text-primary hover:bg-primary hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                        <i className="icon icon-download" aria-hidden="true" /><I18N>教學歷程檔案下載</I18N>
                    </button>
                </div>
                <dl className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                    {summary.map(([label, value, unit]) => (
                        <div key={label} className="rounded-[8px] border border-solid border-[#dce5f0] bg-[#f6f9fe] px-3 py-3">
                            <dt className="text-[12px] font-semibold text-[#486785] md:text-[13px]"><I18N>{label}</I18N></dt>
                            <dd className="mt-1 text-[18px] font-bold">{formatNumber.format(value)} <span className="text-[12px] font-normal"><I18N>{unit}</I18N></span></dd>
                        </div>
                    ))}
                </dl>
                <ul className="mb-4 list-disc space-y-1 pl-5 text-[13px] leading-6 text-[#486785]">
                    <li><I18N>若課程未出現在清單，請聯絡開課單位，確認已在開課系統將您指定為講師。</I18N></li>
                    <li><I18N>若課程資料缺少簽到退紀錄，請聯絡開課單位補登簽到退碼。</I18N></li>
                </ul>
                <PaginatedList data={courses} component={TeachingHistoryTable}
                    emptyClassName="rounded-[10px] border border-solid border-[#dce5f0] py-10 text-center text-[14px] text-[#607994]" />
            </div>
        </section>
    )
}

export default TeachingHistory
