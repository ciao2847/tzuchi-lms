import { apiClient, ApiError, requireApiSuccess, requireUserKey } from 'lib/apiClient'
import { AUTH_API_BASE } from 'constants'

export const getCourseCategories = async (signal, userkey) => {
    const result = await apiClient(`${AUTH_API_BASE}/course/category`, {
        method: 'GET', credentials: 'include', cache: 'no-store', signal,
        headers: { Accept: 'application/json', 'X-API-Key': requireUserKey(userkey) }
    })
    requireApiSuccess(result, '無法取得課程屬性。')
    if (!Array.isArray(result.data) || result.data.some(item =>
        !item || !['string', 'number'].includes(typeof item.id) || !String(item.id).trim() ||
        typeof item.branch !== 'string' || !item.branch.trim() ||
        typeof item.name !== 'string' || !item.name.trim())) {
        throw new ApiError(502, '課程屬性回應格式異常。', result)
    }
    return result.data.map(item => ({ id: String(item.id), branch: item.branch, name: item.name }))
}

const dateLabel = timestamp => {
    if (!timestamp || !Number.isFinite(Number(timestamp))) return ''
    const date = new Date(Number(timestamp) * 1000)
    return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' }).format(date)
}

export const applyQuickCourseRegistration = (courses, { coming = [], history = [] }) => {
    const upcomingIds = new Set(coming.map(course => course.id))
    const historyIds = new Set(history.map(course => course.id))
    return courses.map(course => {
        const registered = course.isApplied || upcomingIds.has(course.id)
        if (!registered) return course
        return {
            ...course,
            isApplied: !course.hasStarted && !historyIds.has(course.id),
            isRegistrationOpen: false
        }
    })
}

const hasPhysicalCourseStarted = (courseDate, courseTime, today, now) => {
    if (!courseDate) return false
    const startTime = typeof courseTime === 'string' && /^\s*(\d{1,2})[:：]([0-5]\d)/.exec(courseTime)
    if (startTime && Number(startTime[1]) < 24) {
        const hours = startTime[1].padStart(2, '0')
        return Date.parse(`${courseDate}T${hours}:${startTime[2]}:00+08:00`) <= now
    }
    return courseDate < today
}

export const getQuickCourses = async (filters = {}, signal, userkey) => {
    const params = {
        oldcourse: 0, branch: '', category: '', type: 'all', program: 'all', keyword: '',
        ...filters,
        page: Math.max(1, Math.trunc(Number(filters.page) || 1)),
        pagesize: Math.min(500, Math.max(1, Math.trunc(Number(filters.pagesize) || 20)))
    }
    const result = await apiClient(`${AUTH_API_BASE}/course/quick`, {
        method: 'POST', credentials: 'include', cache: 'no-store', signal,
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-API-Key': requireUserKey(userkey) },
        body: JSON.stringify(params)
    })
    if (result?.success !== true) {
        const code = result?.error?.code || result?.code || result?.error
        throw new ApiError(code === 'SESSION_EXPIRED' ? 401 : 400,
            result?.error?.message || result?.message || '無法取得快速選課清單。', result)
    }
    const { data } = result
    if (!Array.isArray(data?.courselist) || !Number.isFinite(Number(data.total)) || Number(data.total) < 0) {
        throw new Error('快速選課回應格式異常。')
    }
    const now = Date.now()
    const today = dateLabel(now / 1000)
    return {
        branch: typeof data.branch === 'string' ? data.branch.trim() : '',
        total: Number(data.total),
        courses: data.courselist.map(({
            id, branchname, typename, coursename, teacher, coursedate, coursetime,
            applynum, applylimit, programlist, isapply, isselect, isreg
        }) => {
            if (programlist != null && !Array.isArray(programlist)) {
                throw new Error('快速選課回應格式異常：courselist[].programlist 必須是陣列。')
            }
            const isDigital = String(typename || '').trim() === '數位'
            const courseDate = dateLabel(coursedate)
            return {
                id: String(id), campus: branchname || '', type: typename || '',
                title: coursename || '', lecturer: teacher || '',
                date: isDigital ? courseDate : [courseDate, coursetime].filter(Boolean).join(' '),
                isDigital, isToday: courseDate === today,
                hasStarted: !isDigital && hasPhysicalCourseStarted(courseDate, coursetime, today, now),
                enrollment: isDigital
                    ? null
                    : `${applynum || '0'}/${applylimit || '0'}`,
                programs: programlist ?? [],
                isApplied: [true, 1, '1', 'Y'].includes(isapply), isSelected: [true, 1, '1', 'Y'].includes(isselect),
                isRegistrationOpen: [true, 1, '1', 'Y'].includes(isreg)
            }
        })
    }
}
