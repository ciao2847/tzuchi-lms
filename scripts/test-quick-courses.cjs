const assert = require('node:assert/strict')
const path = require('node:path')
const Module = require('node:module')
const babel = require('@babel/core')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { StaticRouter } = require('react-router-dom/server')
function load(file, mocks = {}) {
    const mod = new Module(path.resolve(file), module)
    mod.filename = path.resolve(file)
    mod.paths = module.paths
    const original = mod.require.bind(mod)
    mod.require = id => mocks[id] || original(id)
    mod._compile(babel.transformFileSync(file).code, mod.filename)
    return mod.exports
}
const client = load('src/lib/apiClient.js')
const constants = load('src/constants/index.js')
const api = load('src/api/quickCourses.js', { 'lib/apiClient': client, 'constants': constants })
let request
let response = { success: true, data: { branch: 'dl', total: 737, courselist: [{
    id: '85453', branchname: '大林', typename: '數位', coursename: '抗生素報告', teacher: '講師',
    coursedate: '1787120435', coursetime: '', programlist: ['學程'], isselect: '1'
}] } }
global.fetch = async (url, options) => {
    request = { url, ...options }
    return { ok: true, json: async () => response }
}
;(async () => {
    const controller = new AbortController()
    const result = await api.getQuickCourses({ branch: 'dl', keyword: '抗生素 報告', pagesize: 999 }, controller.signal, 'session-key')
    assert(request.url.endsWith('/course/quick'))
    assert.equal(request.method, 'POST')
    assert.equal(request.credentials, 'include')
    assert.equal(request.headers['X-API-Key'], 'session-key')
    assert.equal(request.signal, controller.signal)
    assert.deepEqual(JSON.parse(request.body), { oldcourse: 0, branch: 'dl', category: '', type: 'all', program: 'all', keyword: '抗生素 報告', page: 1, pagesize: 500 })
    assert.equal(result.total, 737)
    assert.equal(result.branch, 'dl')
    assert.equal(result.courses[0].title, '抗生素報告')
    assert.equal(result.courses[0].isSelected, true)
    assert.match(result.courses[0].date, /^\d{4}-\d{2}-\d{2}$/)
    const physicalDate = Date.parse('2026-12-01T00:00:00+08:00') / 1000
    response = { success: true, data: { total: 2, courselist: [
        { id: 'scheduled', typename: '實體', coursedate: physicalDate, coursetime: '14:00 ～ 16:00', isapply: '1' },
        { id: 'digital', typename: '數位', coursedate: physicalDate, isapply: '1' }
    ] } }
    const originalNow = Date.now
    try {
        Date.now = () => Date.parse('2026-12-01T13:59:59+08:00')
        let rows = (await api.getQuickCourses(undefined, undefined, 'session-key')).courses
        assert.deepEqual(rows.map(course => course.hasStarted), [false, false])
        Date.now = () => Date.parse('2026-12-01T14:00:00+08:00')
        rows = (await api.getQuickCourses(undefined, undefined, 'session-key')).courses
        assert.deepEqual(api.applyQuickCourseRegistration(rows, {}).map(course => course.isApplied), [false, true])
    } finally {
        Date.now = originalNow
    }
    response = { success: true, data: { total: 0, courselist: [] } }
    assert.deepEqual((await api.getQuickCourses(undefined, undefined, 'session-key')).courses, [])
    assert.equal(JSON.parse(request.body).pagesize, 20)
    response = { success: true, data: {} }
    await assert.rejects(api.getQuickCourses(undefined, undefined, 'session-key'), /回應格式異常/)
    response = { success: false, error: { code: 'SESSION_EXPIRED' } }
    await assert.rejects(api.getQuickCourses(undefined, undefined, 'session-key'), error => error.status === 401)
    response = { success: true, data: [
        { id: '1', branch: 'dl', name: '晨間人文' },
        { id: '399', branch: 'hl', name: '衛生醫療法規 > 人工協助生殖管理辦法' }
    ] }
    assert.deepEqual(await api.getCourseCategories(controller.signal, 'session-key'), response.data)
    assert(request.url.endsWith('/course/category'))
    assert.equal(request.method, 'GET')
    assert.equal(request.body, undefined)
    assert.equal(request.credentials, 'include')
    assert.equal(request.headers['X-API-Key'], 'session-key')
    assert.equal(request.signal, controller.signal)
    response = { success: true, data: [] }
    assert.deepEqual(await api.getCourseCategories(undefined, 'session-key'), [])
    for (const data of [{}, [null], [{ id: '1', branch: 'dl' }]]) {
        response = { success: true, data }
        await assert.rejects(api.getCourseCategories(undefined, 'session-key'), error => error.status === 502)
    }
    response = { success: false, error: { code: 'SESSION_EXPIRED' } }
    await assert.rejects(api.getCourseCategories(undefined, 'session-key'), error => error.status === 401)
    const locale = load('src/hooks/useLocale.js')
    const Results = load('src/components/pick/Results.js', {
        'hooks/useLocale': locale,
        'components/IconRow': ({ children }) => children,
        'components/I18N': Object.assign(({ children }) => children, { useTranslate: () => value => value }),
        'components/AutoSwitchLink': load('src/components/AutoSwitchLink.js', {
            'components/Link': load('src/components/Link.js', { 'hooks/useLocale': locale }).default,
            hooks: { useLocale: () => 'zh-tw' },
            'components/I18N': { translate: value => value }
        }).default
    }).default
    const upcomingCourse = { id: '85453', title: '抗生素報告', programs: [], isSelected: true, isRegistrationOpen: true }
    const pastCourse = { id: '85454', title: '第二堂課程', programs: [], isApplied: true, hasStarted: true }
    const courses = api.applyQuickCourseRegistration([upcomingCourse, pastCourse], { coming: [upcomingCourse] })
    assert.equal(courses[0].isApplied, true)
    assert.equal(courses[1].isApplied, false)
    assert.equal(api.applyQuickCourseRegistration([{ ...pastCourse, hasStarted: false }], { history: [pastCourse] })[0].isApplied, false)
    assert.equal(api.applyQuickCourseRegistration([{ ...pastCourse, hasStarted: false }], {})[0].isApplied, true)
    assert.equal(api.applyQuickCourseRegistration([{ ...upcomingCourse, enrollment: '1/10' }], {})[0].isApplied, undefined)
    for (const viewMode of ['list', 'card']) {
        const html = renderToStaticMarkup(React.createElement(StaticRouter, { location: '/course' },
            React.createElement(Results, { data: courses, viewMode })))
        assert.equal((html.match(/>已報名</g) || []).length, 1)
        const links = [...html.matchAll(/<a\b[^>]*>/g)].map(match => match[0])
        assert.equal(links.length, courses.length, 'Each course needs one native keyboard-accessible link')
        courses.forEach((course, index) => {
            assert(links[index].includes(`href="/zh-tw/course/${course.id}"`))
            assert(links[index].includes(`aria-label="查看課程：${course.title}"`))
            assert(links[index].includes('focus-visible:outline'))
            assert.equal(links[index].includes('tabindex="-1"'), viewMode === 'list')
        })
        if (viewMode === 'list') {
            assert(html.includes('<table') && html.includes('scope="col"'))
            assert(html.includes('focus-within:bg-[#eaf3ff]'))
            const rows = [...html.matchAll(/<tr\b[^>]*tabindex="0"[^>]*>/g)]
            assert.equal(rows.length, courses.length, 'Each complete course row is a Tab stop')
            rows.forEach((row, index) => {
                assert(row[0].includes(`課程名稱：${courses[index].title}`))
                for (const label of ['院區', '類型', '上課時間', '講師', '報名人數', '認列學程']) {
                    assert(row[0].includes(`${label}：`))
                }
                assert(row[0].includes('focus-visible:outline'))
            })
        }
    }
    console.log('PASS: quick-course POST, defaults, page-size limit, mapping, empty/malformed data and session expiry')
    console.log('PASS: list/card course links, tab order, accessible names, focus styles and table semantics')
})().catch(error => { console.error(error); process.exitCode = 1 })
