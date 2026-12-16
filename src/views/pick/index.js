import React, { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { getQuickCourses, getCourseCategories, applyQuickCourseRegistration } from 'api/quickCourses'
import { DashboardContext } from 'contexts/DashboardProvider'
import { LoginContext } from 'contexts/LoginProvider'
import DashboardStatus from 'components/DashboardStatus'
import I18N, { useTranslate } from 'components/I18N'
import PaginatedList from 'components/PaginatedList'
import Select from 'components/Select'
import Spinner from 'components/Spinner'
import TitleBlk from 'components/TitleBlk'
import KeywordSearchRow from 'components/KeywordSearchRow'
import ViewModeToggle from 'components/ViewModeToggle'
import FilterButtons from 'components/pick/FilterButtons'
import Results from 'components/pick/Results'
import useMedia from 'hooks/useMedia'

const CAMPUS_OPTIONS = [
    { id: 'all', title: '全部' },
    { id: 'n2', title: '志業中心' },
    { id: 'fd', title: '基金會' },
    { id: 'mf', title: '法人' },
    { id: 'sy', title: '三義' },
    { id: 'dl', title: '大林' },
    { id: 'hl', title: '花蓮' },
    { id: 'xd', title: '台北' },
    { id: 'tc', title: '台中' }
]

const TYPE_OPTIONS = [
    { id: 'all', title: '全部' },
    { id: '2', title: '實體' },
    { id: '1', title: '數位' }
]

const PROGRAM_OPTIONS = [
    { id: 'all', title: '全部' },
    { id: 'my', title: '我的學程' }
]

const normalizeCampus = branch => typeof branch === 'string' ? branch.trim().toLowerCase() : ''

const PAGE_SIZES = [12, 24, 48]
const LEGACY_PAGE_SIZES = { 10: 12, 20: 24, 50: 48 }
const DEFAULT_PAGE_SIZE = 24

const readSearchState = () => {
    const params = new URLSearchParams(typeof window === 'undefined' ? '' : window.location?.search || '')
    const branch = normalizeCampus(params.get('branch'))
    const requestedPageSize = Number(params.get('pagesize'))
    const legacyPageSize = LEGACY_PAGE_SIZES[requestedPageSize]
    const pageSize = PAGE_SIZES.includes(requestedPageSize)
        ? requestedPageSize : legacyPageSize ?? DEFAULT_PAGE_SIZE
    const page = Math.max(1, Math.trunc(Number(params.get('page')) || 1))
    return {
        branch: CAMPUS_OPTIONS.some(option => option.id === branch) ? branch : null,
        type: TYPE_OPTIONS.some(option => option.id === params.get('type')) ? params.get('type') : 'all',
        program: params.get('program') === 'my' ? 'my' : 'all',
        category: params.get('category') || '', keyword: params.get('keyword') || '',
        oldcourse: params.get('oldcourse') === '1' ? 1 : 0,
        page: legacyPageSize ? Math.floor((page - 1) * requestedPageSize / pageSize) + 1 : page,
        pageSize,
        viewMode: ['list', 'card'].includes(params.get('view')) ? params.get('view') : null
    }
}

const Page = () => {
    const translateText = useTranslate()
    const { isLogin, user, expireSession, sessionStatus } = useContext(LoginContext)
    const isVerified = isLogin && sessionStatus === 'success'
    const loginCampus = normalizeCampus(user.branch)
    const userCampus = loginCampus !== 'all' && CAMPUS_OPTIONS.some(option => option.id === loginCampus) ? loginCampus : ''
    const [apiCampus, setApiCampus] = useState(null)
    const defaultCampus = apiCampus && apiCampus.owner === user.id ? apiCampus.branch : userCampus
    const [savedSearch] = useState(readSearchState)
    const searchOwner = useRef(null)
    const initialCampusApplied = useRef(Boolean(savedSearch.branch))
    const isDesktopLayout = useMedia('(min-width: 1200px)')
    const [campus, setCampus] = useState(savedSearch.branch || defaultCampus)
    const [type, setType] = useState(savedSearch.type)
    const [program, setProgram] = useState(savedSearch.program)
    const [attribute, setAttribute] = useState(savedSearch.category)
    const [keyword, setKeyword] = useState(savedSearch.keyword)
    const [oldcourse, setOldcourse] = useState(savedSearch.oldcourse === 1)
    const [pageSize, setPageSize] = useState(savedSearch.pageSize)
    const [selectedViewMode, setSelectedViewMode] = useState(savedSearch.viewMode)
    const viewMode = selectedViewMode || (isDesktopLayout ? 'list' : 'card')
    const [page, setPage] = useState(savedSearch.page)
    const [filters, setFilters] = useState({ branch: savedSearch.branch || defaultCampus, type: savedSearch.type, program: savedSearch.program, oldcourse: savedSearch.oldcourse, category: savedSearch.category, keyword: savedSearch.keyword })
    const [result, setResult] = useState({ status: 'loading', courses: [], total: 0 })
    const { data: dashboard } = useContext(DashboardContext)
    const courses = useMemo(() => applyQuickCourseRegistration(result.courses, dashboard), [result.courses, dashboard])
    const [categories, setCategories] = useState({ status: 'idle', items: [], owner: null })
    const categoryStatus = categories.owner === user.id ? categories.status : 'idle'
    const isLoadingCategories = sessionStatus === 'checking' ||
        (isVerified && (categoryStatus === 'idle' || categoryStatus === 'loading'))
    const categoryPlaceholder = isLoadingCategories ? translateText("讀取資料") :
        categoryStatus === 'error' ? translateText("無法取得課程屬性") : translateText("全部")
    const visibleCategories = categories.owner === user.id
        ? categories.items.filter(item => campus === 'all' || item.branch === campus) : []
    useEffect(() => {
        if (!isVerified) {
            setCategories({ status: 'idle', items: [], owner: null })
            return undefined
        }
        const controller = new AbortController()
        setCategories({ status: 'loading', items: [], owner: user.id })
        getCourseCategories(controller.signal, user.userkey).then(items => {
            if (!controller.signal.aborted) setCategories({ status: 'success', items, owner: user.id })
        }).catch(error => {
            if (controller.signal.aborted) return
            if (error.status === 401) expireSession()
            setCategories({ status: 'error', items: [], owner: user.id })
        })
        return () => controller.abort()
    }, [isVerified, user.id, user.userkey, expireSession])
    useEffect(() => {
        if (!isVerified) return
        if (searchOwner.current === null) {
            searchOwner.current = user.id
            if (!savedSearch.branch) {
                setCampus(userCampus)
                setFilters(current => current.branch === userCampus ? current : { ...current, branch: userCampus })
            }
            return
        }
        if (searchOwner.current === user.id) return
        searchOwner.current = user.id
        initialCampusApplied.current = false
        setApiCampus(null)
        setCampus(userCampus)
        setAttribute('')
        setFilters(current => ({ ...current, branch: userCampus, category: '' }))
        setPage(1)
    }, [isVerified, userCampus, user.id, savedSearch])
    useEffect(() => {
        if (!isVerified || typeof window === 'undefined' || !window.history?.replaceState) return
        const url = new URL(window.location.href)
        Object.entries({ ...filters, page, pagesize: pageSize }).forEach(([key, value]) => url.searchParams.set(key, String(value)))
        if (selectedViewMode) url.searchParams.set('view', selectedViewMode)
        window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
    }, [isVerified, filters, page, pageSize, selectedViewMode])
    useEffect(() => {
        if (!isVerified) {
            setResult({ status: 'idle', courses: [], total: 0 })
            return undefined
        }
        const controller = new AbortController()
        setResult({ status: 'loading', owner: user.id, courses: [], total: 0 })
        getQuickCourses({ ...filters, page, pagesize: pageSize }, controller.signal, user.userkey).then(data => {
            if (controller.signal.aborted) return
            const apiBranch = normalizeCampus(data.branch)
            if (!initialCampusApplied.current && CAMPUS_OPTIONS.some(option => option.id === apiBranch) && !(apiBranch === 'all' && userCampus)) {
                initialCampusApplied.current = true
                setApiCampus({ owner: user.id, branch: apiBranch })
                setCampus(apiBranch)
                setAttribute('')
                setFilters(current => current.branch === apiBranch ? current : { ...current, branch: apiBranch, category: '' })
            }
            setResult({ status: 'success', owner: user.id, ...data })
        }).catch(error => {
            if (controller.signal.aborted) return
            if (error.status === 401) expireSession()
            setResult({ status: 'error', owner: user.id, courses: [], total: 0 })
        })
        return () => controller.abort()
    }, [isVerified, filters, page, pageSize, user.id, user.userkey, userCampus, expireSession])
    const isLoadingCourses = sessionStatus === 'checking' || (isVerified &&
        (result.owner !== user.id || result.status === 'loading' || result.status === 'idle'))

    const changeFilter = (key, value, updateField) => {
        updateField(value)
        setPage(1)
        setFilters(current => ({ ...current, [key]: value }))
    }

    const submitSearch = (event) => {
        event.preventDefault()
        if (!isVerified) return
        setPage(1)
        setFilters({ branch: campus, type, program, category: attribute, keyword: keyword.trim(), oldcourse: oldcourse ? 1 : 0 })
    }

    const clearFilters = () => {
        setCampus(defaultCampus)
        setType('all')
        setProgram('all')
        setAttribute('')
        setKeyword('')
        setOldcourse(false)
        setPage(1)
        setFilters({ branch: defaultCampus, type: 'all', program: 'all', category: '', keyword: '', oldcourse: 0 })
    }
    return (
        <div className="min-h-[calc(100dvh-48px)] pt-[var(--header-height)]">
            <TitleBlk
                title={translateText("快速選課")}
                icon="pencil"
                breadcrumbs={[{ title: '快速選課' }]}
            />
            <section className="page-content-width py-4 md:py-5 xl:py-10">
                <div className="overflow-hidden rounded-[8px] border border-solid border-[#dce5f0] bg-white xl:rounded-[12px]">
                    <form
                        className="p-3 md:p-6"
                        aria-describedby="course-filter-keyboard-help"
                        onSubmit={submitSearch}
                    >
                        <fieldset disabled={!isVerified} aria-busy={!isVerified} className={`min-w-0 border-0 p-0 ${!isVerified ? 'animate-pulse motion-reduce:animate-none' : ''}`}>
                        <p id="course-filter-keyboard-help" className="sr-only">
                            <I18N>使用 Tab 鍵在篩選欄位間移動，在選項群組內使用方向鍵切換選項。</I18N>
                        </p>
                        <label className="mb-5 flex cursor-pointer items-center justify-end gap-2 text-[13px] text-primary">
                            <input
                                type="checkbox"
                                role="switch"
                                checked={oldcourse}
                                onChange={event => changeFilter('oldcourse', event.target.checked ? 1 : 0, value => setOldcourse(value === 1))}
                                className="peer sr-only"
                            />
                            <span aria-hidden="true" className="relative h-5 w-[34px] shrink-0 rounded-full bg-[#8190a2] transition-colors after:absolute after:left-[2px] after:top-[2px] after:size-4 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-primary peer-checked:after:translate-x-[14px] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary" />
                            <span><I18N>查詢包含舊課程（</I18N>{oldcourse ? translateText("開啟") : translateText("關閉")}）</span>
                        </label>
                        <div className="grid gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-[minmax(0,200fr)_minmax(0,206fr)_minmax(0,292fr)_280px] xl:gap-6 xl:[&_label]:text-[13px] xl:[&_label]:font-normal">
                            <div className="min-w-0">
                                <label
                                    htmlFor="campus-filter"
                                    className="mb-1 block text-[12px] font-bold leading-4 text-primary md:mb-2 md:text-[13px] md:leading-5 xl:text-[12px] xl:font-normal xl:leading-4"
                                >
                                    <I18N>院區</I18N>
                                </label>
                                <Select
                                    id="campus-filter"
                                    name="campus"
                                    value={campus}
                                    onChange={({ target: { value } }) =>
                                        {
                                            initialCampusApplied.current = true
                                            setCampus(value)
                                            setAttribute('')
                                            setPage(1)
                                            setFilters(current => ({ ...current, branch: value, category: '' }))
                                        }
                                    }
                                >
                                    <option value="" disabled>{translateText("請選擇院區")}</option>
                                    {CAMPUS_OPTIONS.map(({ id, title }) => (
                                        <option key={id} value={id}>
                                            <I18N>{title}</I18N>
                                        </option>
                                    ))}
                                </Select>
                            </div>

                            <div className="block min-w-0">
                                <label
                                    htmlFor="attribute-filter"
                                    className="mb-1 block text-[12px] font-bold leading-4 text-primary md:mb-2 md:text-[13px] md:leading-5 xl:text-[12px] xl:font-normal xl:leading-4"
                                >
                                    <I18N>屬性</I18N>
                                </label>
                                <Select
                                    id="attribute-filter"
                                    value={attribute}
                                    disabled={!isVerified || categoryStatus !== 'success'}
                                    aria-busy={isLoadingCategories}
                                    onChange={({ target: { value } }) =>
                                        changeFilter('category', value, setAttribute)
                                    }
                                >
                                    <option value="">{categoryPlaceholder}</option>
                                    {visibleCategories.map(({ branch, id, name }) => <option key={`${branch}-${id}`} value={id}>{name}</option>)}
                                </Select>
                                {isVerified && categoryStatus === 'error' && <div role="status" className="sr-only">
                                    <I18N>暫無資料</I18N>
                                </div>}
                            </div>

                            <FilterButtons
                                desktopSearch
                                label={translateText("類型")}
                                name="course-type"
                                options={TYPE_OPTIONS}
                                value={type}
                                onChange={value => changeFilter('type', value, setType)}
                            />

                            <FilterButtons
                                desktopSearch
                                label={translateText("認列學程")}
                                name="recognized-program"
                                options={PROGRAM_OPTIONS}
                                value={program}
                                onChange={value => changeFilter('program', value, setProgram)}
                                tone="green"
                            />
                        </div>

                        <KeywordSearchRow
                            desktopSearch
                            className="mt-3 md:mt-4 xl:mt-6"
                            id="course-keyword"
                            label={translateText("課程名稱")}
                            placeholder={isDesktopLayout ? translateText("想找什麼課程呢？可用空格分隔多個關鍵字") : translateText("想找什麼課程呢？")}
                            value={keyword}
                            onChange={setKeyword}
                            onClear={clearFilters}
                        />
                        </fieldset>
                    </form>
                </div>

                <div className="mb-3 mt-4 flex flex-wrap items-center justify-between gap-3 md:mb-4 md:mt-5">
                    <h2 className="text-[13px] font-bold leading-5 text-primary md:text-[15px] xl:text-[17px] xl:leading-6">
                        <I18N>課程數</I18N>：{isVerified && !isLoadingCourses && result.status === 'success' ? result.total : '—'}{' '}
                        <I18N>筆</I18N>
                    </h2>
                    <ViewModeToggle
                        ariaLabel="課程顯示方式"
                        value={viewMode}
                        onChange={setSelectedViewMode}
                    />
                </div>

                {!isVerified && sessionStatus !== 'checking' && <DashboardStatus />}
                {isLoadingCourses && <Spinner block />}
                {isVerified && !isLoadingCourses && result.status === 'error' &&
                    <p role="alert" className="py-8 text-center text-[14px] text-danger"><I18N>無法取得快速選課清單。</I18N></p>}
                {isVerified && !isLoadingCourses && result.status === 'success' && <PaginatedList
                    data={courses}
                    component={Results}
                    componentProps={{ viewMode }}
                    pageSizeOptions={PAGE_SIZES}
                    pagination={{ page, pageSize, total: result.total, onPageChange: setPage, onPageSizeChange: size => { setPageSize(size); setPage(1) } }}
                />}
            </section>
        </div>
    )
}

export default React.memo(Page)
