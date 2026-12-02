import React, { useId, useMemo, useState } from 'react'
import I18N, { useTranslate } from 'components/I18N'
import KeywordSearchRow from 'components/KeywordSearchRow'
import PaginatedList from 'components/PaginatedList'
import Select from 'components/Select'
import ViewModeToggle from 'components/ViewModeToggle'
import useMedia from 'hooks/useMedia'

const YEARS = [2027, 2026, 2025]
const DEFAULT_FILTERS = { year: YEARS[0], keyword: '' }
const COURSES = ['晨間人文', '資訊安全教育訓練', '病人安全與異常事件通報', '職場安全與健康']
const RECORDS = YEARS.slice(0, 2).flatMap(year =>
    Array.from({ length: 15 }, (_, index) => {
        const date = `${year - 1}-11-${String(28 - index).padStart(2, '0')}`
        return {
            year,
            employeeId: 'DEMO001',
            code: `DEMO-${date.replaceAll('-', '')}`,
            campus: index % 2 ? 'n2' : 'dl',
            attendanceTime: `${date} 08:45:00`,
            importedTime: `${date} 14:00:00`,
            course: COURSES[(index + year) % COURSES.length]
        }
    })
)

const attendanceFields = [
    ['employeeId', '員工編號'],
    ['code', '簽到退代碼'],
    ['campus', '院區'],
    ['attendanceTime', '簽到退時間'],
    ['importedTime', '系統轉入時間']
]
const columns = [...attendanceFields, ['course', '課程名稱／備註']]

const AttendanceTable = ({ data }) => {
    const translateText = useTranslate()
    return (
        <div role="region" aria-label={translateText('簽到退紀錄列表')} tabIndex={0}
            className="overflow-x-auto rounded-[10px] border border-solid border-[#dce5f0] bg-white text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary">
            <table className="w-full min-w-[740px] border-collapse text-left text-[13px] leading-5 md:text-[14px]">
                <caption className="sr-only"><I18N>簽到退紀錄列表</I18N></caption>
                <thead>
                    <tr className="bg-slate-100">
                        {columns.map(([key, label]) => (
                            <th key={key} scope="col" className="whitespace-nowrap px-3 py-4 font-semibold"><I18N>{label}</I18N></th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {data.map(record => (
                        <tr key={record.code} className="border-t border-solid border-[#e5ebf3] hover:bg-[#eaf3ff]">
                            {columns.map(([key]) => (
                                <td key={key} className={key === 'course' ? 'min-w-[160px] break-words px-3 py-3 font-semibold' : 'whitespace-nowrap px-3 py-3'}>
                                    {record[key]}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

const AttendanceCards = ({ data }) => (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {data.map(record => (
            <li key={record.code} className="rounded-[7px] border border-solid border-[#dce5f0] bg-white px-4 py-3 text-primary">
                <h3 className="mb-2 break-words text-[15px] font-bold leading-5">{record.course}</h3>
                <dl className="space-y-1 text-[12px] leading-[18px] text-[#486785]">
                    {attendanceFields.map(([key, label]) => (
                        <div key={key} className="flex items-baseline gap-1">
                            <dt className="shrink-0"><I18N>{label}</I18N>：</dt>
                            <dd className="min-w-0 break-words">{record[key]}</dd>
                        </div>
                    ))}
                </dl>
            </li>
        ))}
    </ul>
)

const AttendanceResults = ({ data, viewMode }) => viewMode === 'list'
    ? <AttendanceTable data={data} />
    : <AttendanceCards data={data} />

const AttendanceInquiry = () => {
    const translateText = useTranslate()
    const yearId = useId()
    const [filters, setFilters] = useState(DEFAULT_FILTERS)
    const [appliedFilters, setAppliedFilters] = useState(DEFAULT_FILTERS)
    const { year, keyword } = appliedFilters
    const isDesktopLayout = useMedia('(min-width: 1200px)')
    const [selectedViewMode, setSelectedViewMode] = useState(null)
    const viewMode = selectedViewMode || (isDesktopLayout ? 'list' : 'card')
    const records = useMemo(() => {
        const search = keyword.trim().toLowerCase()
        return RECORDS.filter(record => record.year === year && record.course.toLowerCase().includes(search))
    }, [year, keyword])

    const clearFilters = () => {
        setFilters(DEFAULT_FILTERS)
        setAppliedFilters(DEFAULT_FILTERS)
    }

    return (
        <section aria-label={translateText('簽到退查詢')} className="attendance-content-width pb-10 pt-4 md:pt-6">
            <div className="rounded-[12px] border border-solid border-[#dce5f0] bg-white p-4 md:p-6">
                <form className="mb-4 grid items-center gap-2 md:gap-3 xl:grid-cols-[132px_minmax(0,1fr)]"
                    onSubmit={event => {
                        event.preventDefault()
                        setAppliedFilters(filters)
                    }}>
                    <Select id={yearId} aria-label={translateText('查詢年度')} value={filters.year} wrapperClassName="md:w-[132px]"
                        onChange={event => setFilters(current => ({ ...current, year: Number(event.target.value) }))}
                        className="!h-[42px] !rounded-full !border-[#1769d2] !bg-[#edf3fc] !px-5 !text-[13px] !text-[#0755cf]">
                        {YEARS.map(option => <option key={option} value={option}>{translateText('{0}年', [option])}</option>)}
                    </Select>
                    <KeywordSearchRow inline rounded mobileIconActions id={`${yearId}-course`} label="課程名稱搜尋"
                        placeholder={translateText('想找什麼課程呢？')}
                        value={filters.keyword}
                        onChange={value => setFilters(current => ({ ...current, keyword: value }))}
                        onClear={clearFilters} />
                </form>
                <div className="mb-3 mt-4 flex flex-wrap items-center justify-between gap-3 md:mb-4 md:mt-5">
                    <h2 aria-live="polite" className="text-[13px] font-bold leading-5 text-primary md:text-[15px] xl:text-[17px] xl:leading-6">
                        <I18N>課程數</I18N>：{records.length}{' '}<I18N>筆</I18N>
                    </h2>
                    <ViewModeToggle ariaLabel={translateText('課程顯示方式')} value={viewMode} onChange={setSelectedViewMode} />
                </div>
                <PaginatedList data={records} component={AttendanceResults} componentProps={{ viewMode }}
                    emptyClassName="rounded-[10px] border border-solid border-[#dce5f0] py-10 text-center text-[14px] text-[#607994]" />
            </div>
        </section>
    )
}

export default AttendanceInquiry
