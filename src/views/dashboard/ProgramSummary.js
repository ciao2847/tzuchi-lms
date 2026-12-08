import React from 'react'
import I18N from 'components/I18N'
import CourseHtml, { hasCourseHtmlText, resolveCourseAsset } from 'components/CourseHtml'

const ProgramSummary = ({ summary = {}, listed, heading: Heading = 'h2' }) => {
    const field = key => summary[key] || listed?.[key] || ''
    const knowledge = summary.knowledge ?? listed?.knowledge ?? ''
    const dateRange = [field('startDate'), field('endDate')].filter(Boolean).join(' ～ ')
    const rows = [
        ['學程起迄', dateRange],
        ['先備知識', knowledge],
        ['學程說明', field('description')],
        ['學程聯絡人', field('contact')]
    ].filter(([, value]) => hasCourseHtmlText(value))
    return (
        <section className="program-summary mt-3 min-w-0 rounded-lg border border-solid border-gray-200 bg-white">
            <Heading className="bg-[#eef3f8] px-4 py-3 text-xl font-bold text-default [overflow-wrap:anywhere]">
                {field('title') || <I18N>學程資訊</I18N>}
            </Heading>
            {rows.length > 0 && <dl className="divide-y divide-gray-200 px-4">
                {rows.map(([label, value]) => (
                    <div key={label} className="program-summary-row py-3">
                        <dt className="font-bold text-default"><I18N>{label}</I18N></dt>
                        <dd className="min-w-0 [overflow-wrap:anywhere]"><CourseHtml html={value} resolveImageUrl={resolveCourseAsset} textClassName="text-default" rich /></dd>
                    </div>
                ))}
            </dl>}
        </section>
    )
}

export default ProgramSummary
