import useLocale, { localizedHref, SUPPORTED_LOCALES } from 'hooks/useLocale'
import Layout from 'layout/'
import RequireLogin from 'components/RequireLogin'
import Seo from 'components/Seo'
import Course from 'views/pick'
import MenuPage from 'views/menu-page'
import React, { lazy } from 'react'
import { createPath, Navigate, Outlet, useRoutes, useLocation, useParams } from 'react-router-dom'

const Home = lazy(() => import('views/home'))
const ForgotPassword = lazy(() => import('views/forgot-password'))
const ChangePassword = lazy(() => import('views/change-password'))
const NotFound = lazy(() => import('views/not-found'))
const PickDetail = lazy(() => import('views/pick-detail'))
const CourseRegistration = lazy(() => import('views/course-registration'))
const ProgramInfo = lazy(() => import('views/program-info'))
const Dashboard = lazy(() => import('views/dashboard'))
const ExternalTraining = lazy(() => import('views/external-training'))

const pageWithTitle = (title, page) => <><Seo title={title} />{page}</>

const LegacyCourseRedirect = () => {
    const { id } = useParams()
    const { search, hash, state } = useLocation()
    const locale = useLocale()
    return <Navigate to={localizedHref(`/course${id ? `/${encodeURIComponent(id)}` : ''}${search}${hash}`, locale)} replace state={state} />
}

const NotFoundRedirect = () => <Navigate to={localizedHref('/404', useLocale())} replace />

const LegacyCalendarRedirect = () => {
    const { search, hash, state } = useLocation()
    const locale = useLocale()
    return <Navigate to={localizedHref(`/dashboard${search}${hash}`, locale)} replace state={state} />
}

const LegacyLocaleRedirect = () => {
    const location = useLocation()
    const locale = useLocale()
    const destination = location.pathname === '/' && location.hash === '#login'
        ? `/login${location.search}` : createPath(location)
    return <Navigate to={localizedHref(destination, locale)} replace state={location.state} />
}

const HomeEntry = () => {
    const { hash, search, state } = useLocation()
    const locale = useLocale()
    return hash === '#login'
        ? <Navigate to={localizedHref(`/login${search}`, locale)} replace state={state} />
        : pageWithTitle('首頁', <Home />)
}

const localizedRoutes = [
    {
        element: (
            <Layout>
                <Outlet></Outlet>
            </Layout>
        ),
        children: [
            {
                index: true,
                element: <HomeEntry />
            },
            {
                path: 'login',
                element: pageWithTitle('登入', <Home />)
            },
            { path: 'forgot-password', element: pageWithTitle('忘記密碼', <ForgotPassword />) },
            {
                element: <RequireLogin allowChecking />,
                children: [
                    { path: 'course', element: pageWithTitle('快速選課', <Course />) },
                    { path: 'edu-service/:pageId?', element: <MenuPage /> },
                    { path: 'learning-service/:pageId?', element: <MenuPage /> },
                    { path: 'tree/:pageId?', element: <MenuPage /> },
                    { path: 'edu-service-country/:pageId?', element: <MenuPage /> },
                    { path: 'other-platforms/:pageId', element: <MenuPage /> }
                ]
            },
            {
                element: <RequireLogin />,
                children: [
                    {
                        path: 'change-password',
                        element: pageWithTitle('修改密碼', <ChangePassword />)
                    },
                    {
                        path: '404',
                        element: pageWithTitle('本頁面網址不存在喔！', <NotFound />)
                    },
                    {
                        path: '*',
                        element: <NotFoundRedirect />
                    },
                    {
                        path: 'course/:id',
                        element: <PickDetail />
                    },
                    {
                        path: 'course/registration/dependents',
                        element: pageWithTitle('眷屬報名', <CourseRegistration kind="dependents" />)
                    },
                    {
                        path: 'course/registration/uniform',
                        element: pageWithTitle('制服申請', <CourseRegistration kind="uniform" />)
                    },
                    {
                        path: 'pick',
                        element: <LegacyCourseRedirect />
                    },
                    {
                        path: 'pick/:id',
                        element: <LegacyCourseRedirect />
                    },
                    {
                        path: 'dashboard',
                        element: pageWithTitle('我的學習行事曆', <Dashboard />)
                    },
                    {
                        path: 'program/:id',
                        element: pageWithTitle('學程資訊', <ProgramInfo />)
                    },
                    {
                        path: 'calendar',
                        element: <LegacyCalendarRedirect />
                    },
                    {
                        path: 'external-training-data',
                        element: pageWithTitle('外訓資料', <ExternalTraining />)
                    }
                ]
            }
        ]
    }
]

const routes = [
    ...SUPPORTED_LOCALES.map(locale => ({ path: locale, children: localizedRoutes })),
    { path: '*', element: <LegacyLocaleRedirect /> }
]

const Routes = () => {
    const result = useRoutes(routes)
    return result
}

export default Routes
