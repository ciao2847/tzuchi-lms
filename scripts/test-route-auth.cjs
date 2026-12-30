const assert = require('node:assert/strict')
const path = require('node:path')
const Module = require('node:module')
const { i18n } = require('./register-src.cjs')
const babel = require('@babel/core')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const router = require('react-router-dom')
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

const LoginContext = React.createContext({})
let mountedPages = [], redirects = [], routeConfig
const testRouter = {
    ...router,
    useRoutes: definitions => {
        routeConfig = definitions
        return router.useRoutes(definitions)
    },
    Navigate: ({ to, replace }) => {
        // Static rendering cannot run Navigate's effect; inspect its actual
        // router-resolved destination while still exercising real matching.
        redirects.push({ to, replace, href: router.useHref(to) })
        return null
    }
}
const RequireLogin = load('src/components/RequireLogin.js', {
    'contexts/LoginProvider': { LoginContext },
    'react-router-dom': testRouter,
    'components/Spinner': () => null
}).default
const testReact = {
    ...React,
    lazy: importer => {
        const match = importer.toString().match(/['"]views\/([^'"]+)['"]/)
        assert(match, 'The test must identify each lazy page without executing its imports')
        const pageName = match[1]
        return () => {
            mountedPages.push(pageName)
            return React.createElement('p', { 'data-page': pageName }, `Page: ${pageName}`)
        }
    }
}
const Routes = load('src/Routes.js', {
    'components/Seo': () => null,
    'views/menu-page': () => {
        mountedPages.push('menu-page')
        return React.createElement('div', { role: 'status', 'aria-busy': true }, 'Page: menu-page')
    },
    'views/pick': () => {
        mountedPages.push('pick')
        return React.createElement('div', { role: 'status', 'aria-busy': true }, 'Quick course shell')
    },
    react: testReact,
    'react-router-dom': testRouter,
    'components/RequireLogin': RequireLogin,
    'components/Spinner': () => null,
    'layout/': ({ children }) => React.createElement('main', null, children)
}).default

const guest = { isLogin: false, sessionStatus: 'idle' }
const checking = { isLogin: false, sessionStatus: 'checking' }
const unavailable = { isLogin: false, sessionStatus: 'error', sessionError: 'Network error' }
const verified = { isLogin: true, sessionStatus: 'success', user: { id: 'user' } }
const expired = { isLogin: false, sessionStatus: 'idle', sessionExpired: true }
function render(location, login, basename = '/') {
    mountedPages = []; redirects = []
    const html = renderToStaticMarkup(React.createElement(StaticRouter, { location, basename },
        React.createElement(LoginContext.Provider, { value: login }, React.createElement(Routes))))
    return { html, pages: [...mountedPages], redirects: [...redirects] }
}

const protectedLocations = [
    ['/change-password', 'change-password'],
    ['/change-password?embed=1', 'change-password'],
    ['/course', 'pick'], ['/course/85453', 'pick-detail'], ['/dashboard', 'dashboard'],
    ['/course/registration/dependents', 'course-registration'],
    ['/course/registration/uniform', 'course-registration'],
    ['/external-training-data', 'external-training'], ['/tree', 'menu-page'],
    ['/edu-service', 'menu-page'], ['/edu-service-country', 'menu-page'], ['/404', 'not-found'],
    ['/course?embed=1&keyword=test#courses', 'pick'], ['/tree?embed=1#external-training-form', 'menu-page']
]
for (const [oldPath, newPath] of [
    ['/zh-tw/calendar?embed=1#history', '/zh-tw/dashboard?embed=1#history'],
    ['/zh-tw/pick', '/zh-tw/course'],
    ['/en/pick/85308?embed=1#info', '/en/course/85308?embed=1#info']
]) {
    assert.deepEqual(render(oldPath, verified).redirects,
        [{ to: newPath, replace: true, href: newPath }])
    const loginPath = `${oldPath.startsWith('/en/') ? '/en' : '/zh-tw'}/login`
    assert.deepEqual(render(oldPath, guest).redirects,
        [{ to: loginPath, replace: true, href: loginPath }])
    assert.deepEqual(render(`/tzuchi/elearning${oldPath}`, verified, '/tzuchi/elearning').redirects,
        [{ to: newPath, replace: true, href: `/tzuchi/elearning${newPath}` }])
}
for (const [oldPath, newPath] of [
    ['/', '/zh-tw'],
    ['/#login', '/zh-tw/login'],
    ['/en#login', '/en/login'],
    ['/en?embed=1#login', '/en/login?embed=1'],
    ['/course/85453', '/zh-tw/course/85453'],
    ['/course/85453?embed=1&lang=en#info', '/en/course/85453?embed=1#info'],
    ['/calendar?lang=en#history', '/en/calendar#history'],
    ['/en/calendar#history', '/en/dashboard#history']
]) {
    assert.deepEqual(render(oldPath, verified).redirects, [{ to: newPath, replace: true, href: newPath }])
}
for (const [locale, relativeLocation, page] of ['zh-tw', 'en'].flatMap(locale =>
    protectedLocations.map(([location, page]) => [locale, location, page]))) {
    const location = `/${locale}${relativeLocation}`
    const loginPath = `/${locale}/login`
    for (const login of [guest, unavailable, expired, { isLogin: true, sessionStatus: 'idle' }]) {
        const result = render(location, login)
        assert.deepEqual(result.pages, [], `No protected page may mount for ${location}`)
        assert.deepEqual(result.redirects, [{ to: loginPath, replace: true, href: loginPath }])
        assert(!result.html.includes(`Page: ${page}`))
    }
    const pending = render(location, checking)
    assert.deepEqual(pending.pages, ['pick', 'menu-page'].includes(page) ? [page] : [], 'Only the course and menu page shells may mount during session checking')
    assert.deepEqual(pending.redirects, [], 'Wait for verification rather than flashing the login page')
    assert(pending.html.includes('role="status"') && pending.html.includes('aria-busy="true"'))
    assert(!pending.html.includes('正在確認登入狀態'))
    const success = render(location, verified)
    assert.deepEqual(success.pages, [page])
    assert.deepEqual(success.redirects, [])
}
// The menu page shell mounts during checking, so it must hold back its own content.
const MenuPage = load('src/views/menu-page/index.js', {
    'contexts/LoginProvider': { LoginContext },
    'components/Seo': () => null,
    'components/TitleBlk': () => null
}).default
const renderMenuPage = login => renderToStaticMarkup(React.createElement(StaticRouter, { location: '/zh-tw/learning-service/external-training-data' },
    React.createElement(LoginContext.Provider, { value: login }, React.createElement(router.Routes, null,
        React.createElement(router.Route, { path: '/zh-tw/learning-service/:pageId', element: React.createElement(MenuPage) })))))
const pendingMenuPage = renderMenuPage(checking)
assert(pendingMenuPage.includes('role="status"') && !pendingMenuPage.includes('<iframe'), 'No legacy content before the session is verified')
assert(renderMenuPage(verified).includes('<iframe'))
for (const login of [guest, checking, unavailable, verified, expired]) {
    const home = render('/zh-tw/login', login)
    assert.deepEqual(home.pages, ['home'], 'The homepage and login must remain public')
    assert.deepEqual(home.redirects, [])
}
assert.deepEqual(render('/en/missing-page?embed=1#anything', guest).redirects,
    [{ to: '/en/login', replace: true, href: '/en/login' }])
assert.deepEqual(render('/en/missing-page', verified).redirects,
    [{ to: '/en/404', replace: true, href: '/en/404' }])
const based = render('/tzuchi/elearning/en/dashboard?embed=1', guest, '/tzuchi/elearning')
assert.deepEqual(based.pages, [])
assert.deepEqual(based.redirects,
    [{ to: '/en/login', replace: true, href: '/tzuchi/elearning/en/login' }])
assert.deepEqual(render('/tzuchi/elearning/en/dashboard', verified, '/tzuchi/elearning').pages, ['dashboard'])
assert.deepEqual(render('/tzuchi/elearning/zh-tw/change-password', verified, '/tzuchi/elearning').pages, ['change-password'])
// Simulate session loss on the currently open page, not only direct entry.
assert.deepEqual(render('/zh-tw/dashboard', verified).pages, ['dashboard'])
assert.deepEqual(render('/zh-tw/dashboard', expired).pages, [])
assert.equal(render('/zh-tw/dashboard', expired).redirects[0].replace, true)
assert(routeConfig, 'The real route definitions must have been rendered')

// Outbound links remain real external hrefs for guests; no auth guard is
// attached to the shared link components or their targets.
const Link = load('src/components/Link.js').default
const AutoSwitchLink = load('src/components/AutoSwitchLink.js', {
    'components/Link': Link,
    hooks: { useLocale: () => 'zh-tw' },
    'components/I18N': { translate: value => value }
}).default
const { ChangePasswordItem } = load('src/layout/MainNav.js', {
    'components/I18N': i18n,
    'components/AutoSwitchLink': AutoSwitchLink,
    'components/BtnMenu': () => null,
    'contexts/LoginProvider': { LoginContext },
    'hooks/useMedia': () => true,
    'hooks/useBodyScrollLock': () => {},
    './SiteLogo': () => null,
    'lib/textSize': load('src/lib/textSize.js'),
    constants: { MENU_CONFIG: [] },
    sweetalert: () => {}
})
for (const mobile of [false, true]) {
    let closed = false
    const item = ChangePasswordItem({ mobile, onNavigate: () => { closed = true } })
    item.props.onClick()
    assert.equal(closed, true)
    const html = renderToStaticMarkup(React.createElement(StaticRouter, { location: '/tzuchi/elearning/en/dashboard', basename: '/tzuchi/elearning' }, item))
    assert(html.includes('href="/tzuchi/elearning/en/change-password"'))
    assert(!html.includes('disabled'))
}

for (const locale of ['zh-tw', 'en']) {
    for (const search of ['', '?embed=1']) {
        const basename = '/tzuchi/elearning'
        const html = renderToStaticMarkup(React.createElement(StaticRouter, {
            location: `${basename}/${locale}/course${search}`, basename
        }, React.createElement(Link, { href: '/course/85453#info' }, 'Course')))
        assert(html.includes(`href="${basename}/${locale}/course/85453#info"`))
    }
}

for (const [Component, props] of [
    [Link, { href: 'https://nlms.tzuchi.com.tw/tzuchi/' }],
    [AutoSwitchLink, { href: 'https://example.org/help', isLinkOut: true }]
]) {
    const html = renderToStaticMarkup(React.createElement(StaticRouter, { location: '/', basename: '/' },
        React.createElement(LoginContext.Provider, { value: guest }, React.createElement(Component, props, 'External'))))
    assert(html.includes(`href="${props.href}"`))
    assert(!html.includes('href="/zh-tw/login"'))
}
console.log('PASS: public homepage, protected page mounts, session checking/expiry/errors, query/hash bypass attempts, basename redirects and external links')
