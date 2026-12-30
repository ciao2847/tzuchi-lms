const taipeiYear = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Taipei' })

export const getTaipeiYear = () => Number(taipeiYear.format(new Date()))

export const getLearningHistoryYears = (courses, currentYear = new Date().getFullYear()) => {
    const courseYears = courses.map(course => Number(course.start?.slice(0, 4)))
        .filter(year => Number.isInteger(year) && year >= 1900 && year <= 9999)
    const latest = Math.max(currentYear, ...courseYears)
    const earliest = Math.min(currentYear - 9, ...courseYears)
    return Array.from({ length: latest - earliest + 1 }, (_, index) => latest - index)
}

export const filterLearningHistory = (courses, year) => courses
    .filter(course => course.start?.startsWith(`${year}-`))
    .sort((first, second) => second.start.localeCompare(first.start) || first.id.localeCompare(second.id))

export const ANNUAL_COURSE_STATUSES = [
    { id: 'in-progress', label: '進行中' },
    { id: 'completed', label: '已完成' }
]

const activityYear = value => {
    const date = String(value ?? '').trim()
    const localDate = date.match(/^(\d{4})[-/]\d{2}[-/]\d{2}(?:$|[ T].*)/)
    if (localDate && !/(?:Z|[+-]\d{2}:?\d{2})$/i.test(date)) {
        return Number.isFinite(Date.parse(date.replaceAll('/', '-'))) ? Number(localDate[1]) : null
    }
    const isTimestamp = /^[1-9]\d{9}(?:\d{3})?$/.test(date)
    const instant = isTimestamp ? Number(date) * (date.length === 10 ? 1000 : 1)
        : localDate ? Date.parse(date) : NaN
    return Number.isFinite(instant) ? Number(taipeiYear.format(instant)) : null
}

export const groupAnnualCourses = (courses, year) => {
    const completed = new Map()
    const inProgress = new Map()
    for (const course of courses) {
        const passedYear = activityYear(course.passedAt)
        if (course.status === 'pass' || passedYear) {
            if (passedYear === year || !passedYear) completed.set(course.id, { ...course, status: 'pass' })
        } else if (course.status === '進行中' || course.status === 'inProgress' ||
            (['yet', 'yat'].includes(course.status) && activityYear(course.signedAt))) {
            inProgress.set(course.id, { ...course, status: 'inProgress' })
        }
    }
    for (const id of completed.keys()) inProgress.delete(id)
    return { 'in-progress': [...inProgress.values()], completed: [...completed.values()] }
}
