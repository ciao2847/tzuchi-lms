const STATUS_MAP = {
    p: 'complete', q: 'overdueComplete', w: 'inProgress',
    d: 'failed', 'd.': 'failed', o: 'notStarted'
}

const isRecord = value => value && typeof value === 'object' && !Array.isArray(value)
const invalidResponse = () => { throw new Error('學程明細回應格式異常。') }
const creditValue = value => {
    if (value === undefined || value === null || value === '') return 0
    if (!['string', 'number'].includes(typeof value) || !Number.isFinite(Number(value))) invalidResponse()
    return value
}

const text = value => typeof value === 'string' ? value.trim() : ''

const taipeiDate = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit'
})

const formatProgramDate = value => {
    let label = typeof value === 'number' && Number.isFinite(value) ? String(value) : text(value)
    if (/^\d+$/.test(label)) {
        const seconds = Number(label)
        const date = new Date(seconds * 1000)
        if (seconds === 0 || !Number.isFinite(date.getTime())) return ''
        label = taipeiDate.format(date)
    }
    return label.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$1年$2月$3日')
}

export const adaptProgramSummary = (data = {}) => ({
    title: text(data.programName) || text(data.title) || text(data.name),
    startDate: formatProgramDate(data.startDate) || formatProgramDate(data.startdate),
    endDate: formatProgramDate(data.ednDate) || formatProgramDate(data.endDate) || formatProgramDate(data.enddate),
    knowledge: text(data.preKnowledge ?? data.knowledge),
    description: text(data.note) || text(data.description) || text(data.introduction),
    contact: text(data.contact) || text(data.contacter)
})

export const adaptProgramInfo = (data) => {
    if (!isRecord(data) || !isRecord(data.programCategory)) invalidResponse()
    return {
        summary: adaptProgramSummary(data.programInfo ?? data),
        totalCredit: creditValue(data.totalCredit),
        passCredit: creditValue(data.passCredit),
        passRealCredit: creditValue(data.passRealCredit),
        categories: Object.entries(data.programCategory).map(([id, category]) => {
            if (!isRecord(category) || (category.status != null && !Array.isArray(category.status)) ||
                (category.course != null && !Array.isArray(category.course))) invalidResponse()
            return {
                id, title: String(category.name || ''), credit: creditValue(category.credit),
                states: (category.status || []).map(status => STATUS_MAP[status] || 'unknown'),
                courses: (category.course || []).map(course => {
                    if (!isRecord(course)) invalidResponse()
                    return {
                        id: course.id == null ? '' : String(course.id), title: String(course.name || ''),
                        status: String(course.status ?? '').trim(), type: String(course.type || '')
                    }
                })
            }
        })
    }
}
