import { adaptProgramSummary } from './programAdapter'

const list = (value) => Array.isArray(value) ? value : []
const object = (value) => value && typeof value === 'object' && !Array.isArray(value)

class DashboardFormatError extends Error {
    constructor(field, expected) {
        super(`Dashboard API: ${field} 必須是${expected}`)
        this.name = 'DashboardFormatError'
    }
}

const requireArray = (value, field) => {
    if (!Array.isArray(value)) throw new DashboardFormatError(field, '陣列')
    return value
}

const adaptCourse = (course, fallbackStatus) => {
    const { id, title, name, start, end, classroom, status: courseStatus } = course
    const rawStatus = fallbackStatus === 'coming' ? 'coming' : courseStatus || fallbackStatus
    const status = rawStatus === 'yat' ? 'yet' : rawStatus
    return {
        id: String(id),
        title: title || name || '',
        start: String(start || '').replace(' ', 'T'),
        end: end ? String(end).replace(' ', 'T') : undefined,
        classroom: classroom || '',
        status,
        tone: status === 'coming' ? 'registered' : status === 'pass' ? 'complete' : 'pending'
    }
}

export const getCalendarEvents = ({ coming, history }, courseBasePath = `${process.env.BASE_PATH || ''}/course`) => [...coming, ...history]
    .filter(course => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(course.start))
    .map(course => ({
        id: `${course.status}-${course.id}`,
        title: course.title,
        url: `${courseBasePath}/${encodeURIComponent(course.id)}`,
        start: course.start.slice(0, 10),
        allDay: true,
        extendedProps: { tone: course.tone, sortTime: course.start, course }
    }))

export const adaptDashboard = (data) => {
    if (!object(data)) throw new DashboardFormatError('data', '物件')
    const { announcement, mail, programs, courses, calendarInfo } = data
    const { inProgress, past } = programs ?? {}
    const program = item => ({ id: String(item.id), ...adaptProgramSummary(item) })
    const programLists = {
        inProgress: requireArray(inProgress, 'programs.inProgress').map(program),
        past: requireArray(past, 'programs.past').map(program)
    }
    const calendar = courses ?? calendarInfo
    if (!object(calendar)) throw new DashboardFormatError('courses / calendarInfo', '物件')
    const coming = requireArray(calendar.coming, 'calendar.coming')
    const history = calendar.usrhistory ?? calendar.usrhistroy
    if (!Array.isArray(history) && !object(history)) {
        throw new DashboardFormatError('calendar.usrhistory / calendar.usrhistroy', '陣列或依狀態分組的物件')
    }
    // History contains every past course, regardless of its completion status.
    const historyCourses = Array.isArray(history) ? history.map(course => adaptCourse(course, 'yet')) :
        Object.entries(history).flatMap(([status, courses]) => requireArray(courses, `calendar.usrhistory.${status}`)
            .map(course => adaptCourse(course, status)))
    const announcements = requireArray(announcement, 'announcement').map(({ id, title, date, read, branch, content, file }) => ({
        id: String(id), type: 'announcement', title: title || '',
        date: date || '', publishedAt: date || '', isUnread: String(read ?? '0') === '0',
        announcementHtml: typeof content === 'string' ? content : '',
        files: list(file), branch
    }))
    const messages = requireArray(mail, 'mail').map(({ id, subject, created, read, body }) => ({
        id: String(id), type: 'message', title: subject || '',
        date: created || '', publishedAt: created || '',
        isUnread: String(read) === '0', htmlBody: String(body || ''), content: []
    }))
    return {
        announcements,
        messages,
        programs: programLists,
        coming: coming.map(item => adaptCourse(item, 'coming')),
        history: historyCourses,
        passed: historyCourses.filter(course => course.status === 'pass'),
        yet: historyCourses.filter(course => course.status === 'yet')
    }
}
