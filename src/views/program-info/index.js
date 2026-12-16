import React, { useContext } from 'react'
import { useParams } from 'react-router-dom'
import I18N from 'components/I18N'
import ProgramSummary from 'views/dashboard/ProgramSummary'
import AutoSwitchLink from 'components/AutoSwitchLink'
import { DashboardContext } from 'contexts/DashboardProvider'
import { ProgramDetails } from 'views/dashboard'

const ProgramInfo = () => {
    const { id } = useParams()
    const { data, status } = useContext(DashboardContext)
    const { inProgress, past } = data.programs
    const listed = status === 'success'
        ? [...inProgress, ...past].find(program => program.id === id)
        : undefined
    return (
        <div className="mx-auto w-full max-w-[1200px] px-4 pb-8 pt-[calc(var(--header-height)+1rem)]">
            <AutoSwitchLink href="/dashboard" className="mb-4 inline-block text-secondary underline"><I18N>我的學習行事曆</I18N></AutoSwitchLink>
            <ProgramDetails key={id} programId={id} renderSummary={summary => <ProgramSummary summary={summary} listed={listed} heading="h1" />} />
        </div>
    )
}

export default ProgramInfo
