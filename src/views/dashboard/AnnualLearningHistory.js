import React, { useContext, useEffect, useState } from 'react'
import { getTaipeiYear, groupAnnualCourses } from 'adapters/learningHistoryAdapter'
import { getLearningHistory } from 'api/learningHistory'
import { LoginContext } from 'contexts/LoginProvider'
import Spinner from 'components/Spinner'
import EmptyState from 'components/EmptyState'
import LearningHistory from './LearningHistory'
import useDashboardPreference from './useDashboardPreference'

const isYear = value => Number.isInteger(value) && value >= 1900 && value <= 9999
const isViewMode = value => value === 'list' || value === 'card'

const AnnualLearningHistory = ({ fetchHistory = getLearningHistory, label = '學習歷程', resultsComponent, preferenceSection = 'learning', courseStatus, selectedYear, onYearChange } = {}) => {
    const { isLogin, user, sessionStatus, expireSession } = useContext(LoginContext)
    const verified = isLogin && sessionStatus === 'success'
    const preferenceOwner = verified ? user.id : null
    const [preferredYear, setYear] = useDashboardPreference(preferenceOwner, `${preferenceSection}-year`, getTaipeiYear(), isYear)
    const year = isYear(selectedYear) ? selectedYear : preferredYear
    const [viewMode, setViewMode] = useDashboardPreference(preferenceOwner, `${preferenceSection}-view`, null, isViewMode)
    const [result, setResult] = useState({ status: 'loading', courses: [] })
    useEffect(() => {
        if (!verified) return undefined
        const controller = new AbortController()
        setResult({ status: 'loading', courses: [], year, owner: user.id })
        fetchHistory(year, controller.signal, user.userkey).then(courses => {
            if (!controller.signal.aborted) setResult({ status: 'success', courses, year, owner: user.id })
        }).catch(error => {
            if (controller.signal.aborted) return
            if (error.status === 401) expireSession()
            setResult({ status: 'error', courses: [], year, owner: user.id })
        })
        return () => controller.abort()
    }, [verified, user.id, user.userkey, year, expireSession, fetchHistory])
    const current = verified && result.owner === user.id && result.year === year
    const status = current ? result.status : 'loading'
    const courses = current ? result.courses : []
    const visibleCourses = courseStatus ? groupAnnualCourses(courses, year)[courseStatus] : courses
    return <LearningHistory label={label} resultsComponent={resultsComponent} courses={visibleCourses} year={year} onYearChange={onYearChange || setYear} resetKey={courseStatus}
        viewMode={viewMode} onViewModeChange={setViewMode} status={status}
        statusContent={status === 'error'
            ? <EmptyState>無法取得歷程資料。</EmptyState>
            : <Spinner block className="py-6" />} />
}

export default AnnualLearningHistory
