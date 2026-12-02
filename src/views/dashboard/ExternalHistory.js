import { getExternalHistory } from 'api/externalHistory'
import AutoSwitchLink from 'components/AutoSwitchLink'
import I18N, { useTranslate } from 'components/I18N'
import React from 'react'
import AnnualLearningHistory from './AnnualLearningHistory'

export const displayDate = value => !value || String(value).startsWith('1970') ? '—' : String(value)
const actionClass = compact => `${compact ? 'inline-block shrink-0 ![min-block-size:0]' : 'mt-1 block'} text-blue-light underline underline-offset-2 transition-colors hover:text-main focus-visible:text-main focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary`
const Status = ({ value, compact }) => <span className={`inline-flex rounded-full px-2 py-0.5 font-bold ${compact ? 'text-[11px] leading-4' : 'text-[12px]'} ${value === '通過' || value === '完成' ? 'bg-[#e7f5df] text-[#329500]' : 'bg-[#f0f2f5] text-[#556273]'}`}><I18N>{value || '—'}</I18N></span>

const FeedbackDetails = ({ feedback, course, compact }) => <>
    <button type="button" className={actionClass(compact)} aria-label={`檢視滿意度：${course}`} onClick={event => event.currentTarget.nextElementSibling.showModal()}><I18N>檢視</I18N></button>
    <dialog aria-label={`滿意度檢視：${course}`} className="m-auto max-h-[85vh] w-[min(92vw,560px)] overflow-auto rounded-[10px] bg-white p-5 text-default shadow-xl backdrop:bg-black/40">
        <h3 className="mb-2 text-[18px] font-bold"><I18N>滿意度檢視</I18N></h3>
        <p className="mb-4 break-words">{course}</p>
        <table className="w-full border-collapse text-left text-[14px]">
            <thead><tr className="bg-slate-100"><th scope="col" className="border border-solid border-[#ccc] p-2"><I18N>題目</I18N></th><th scope="col" className="border border-solid border-[#ccc] p-2"><I18N>滿意度</I18N></th></tr></thead>
            <tbody>{feedback.map((item, index) => <tr key={index}><th scope="row" className="break-words border border-solid border-[#ccc] p-2 font-normal">{index + 1}.{item.title || '—'}</th><td className="break-words border border-solid border-[#ccc] p-2">{item.feedbackText || '—'}</td></tr>)}</tbody>
        </table>
        <form method="dialog" className="mt-4 text-right"><button type="submit" className="rounded bg-secondary px-4 py-2 text-white"><I18N>關閉</I18N></button></form>
    </dialog>
</>

const Progress = ({ value, title, course, compact }) => {
    const { status, time, artical, feedbackInfo, grade } = value || {}
    const article = typeof artical === 'string' ? artical : ''
    const feedback = Array.isArray(feedbackInfo) ? feedbackInfo.filter(item => item && typeof item === 'object') : []
    const content = title === '滿意度' ? feedback.map(item => `${item.title || ''}：${item.feedbackText || '—'}`).join('\n') : article
    if (title === '滿意度' || title === '心得') {
        if (status !== '完成' || !content.trim()) return <span>{status || '—'}</span>
        return <div className={compact ? 'flex flex-wrap items-baseline gap-x-2' : undefined}>
            <time className={compact ? 'min-w-0' : 'block text-[12px] text-default'}>{displayDate(time)}</time>
            {title === '滿意度' ? <FeedbackDetails feedback={feedback} course={course} compact={compact} /> : <button type="button" className={actionClass(compact)} aria-label={`檢視${title}：${course}`} onClick={() => window.alert(`${course}\n${title}\n\n${content}`)}><I18N>檢視</I18N></button>}
        </div>
    }
    return <div>
        <span>{status || '—'}</span>
        {displayDate(time) !== '—' && <time className="mt-1 block text-[12px] text-default">{displayDate(time)}</time>}
        {title === '測驗' && status === '完成' && <span className="block">{grade ?? '—'} <I18N>分</I18N></span>}
    </div>
}

// The attachment schema is not defined by the API; only expose explicit HTTP(S) links.
export const attachmentUrl = file => {
    const value = typeof file === 'string' ? file : file?.url || file?.fileurl
    if (typeof value !== 'string' || !value.trim()) return null
    try {
        const url = new URL(value, `${window.location.origin}/`)
        return ['http:', 'https:'].includes(url.protocol) ? url.href : null
    } catch { return null }
}
const Attachments = ({ files }) => {
    const links = (Array.isArray(files) ? files : []).map(file => ({ file, url: attachmentUrl(file) })).filter(item => item.url)
    return links.length ? <div className="flex flex-wrap gap-2">{links.map(({ file, url }, index) => {
        const label = file?.filename || file?.name || `下載附件 ${index + 1}`
        return <AutoSwitchLink key={`${url}-${index}`} href={url} isLinkOut rel="noopener noreferrer" aria-label={`${label}（另開視窗）`} title={`${label}（另開視窗）`} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-blue-light transition-colors hover:bg-[#eaf3ff] hover:text-main focus-visible:text-main focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"><i className="icon icon-download text-[18px]" aria-hidden="true" /></AutoSwitchLink>
    })}</div> : '—'
}
const columns = [
    ['課程名稱', record => record.coursename], ['假別', record => record.pubCost || '—'],
    ['開始時間', record => displayDate(record.startTime), 'icon-calendar'],
    ['結束時間', record => displayDate(record.endTime), 'icon-calendar'],
    ['時數', record => record.cost ?? '—', 'icon-time'], ['狀態', record => <Status value={record.status} />],
    ...[['上課', 'resource', 'icon-doc'], ['測驗', 'quiz', 'icon-doc'], ['滿意度', 'feedback', 'icon-calendar'], ['心得', 'haslearned', 'icon-calendar'], ['工作計畫', 'plan', 'icon-doc'], ['轉訓', 'transfer', 'icon-doc']].map(([title, key, icon]) => [title, (record, compact) => <Progress value={record[key]} title={title} course={record.coursename} compact={compact} />, icon]),
    ['附件', record => <Attachments files={record.file} />, 'icon-doc']
]
const cardFields = columns.filter(([, , icon]) => icon)

export const ExternalHistoryResults = ({ data, viewMode }) => {
    const translateText = useTranslate()
    return (
        viewMode === 'list' ?
    <div role="region" aria-label={translateText("外訓紀錄列表，可左右捲動查看完整欄位")} tabIndex={0} className="overflow-x-auto rounded-[10px] border border-solid border-[#dce5f0] bg-white text-default focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary">
        <table className="w-full min-w-[1600px] border-collapse text-left text-[12px] leading-5 xl:text-[14px]">
            <caption className="sr-only"><I18N>個人外訓紀錄</I18N></caption>
            <thead><tr className="bg-slate-100">{columns.map(([title]) => <th key={title} scope="col" className="whitespace-nowrap px-3 py-4 font-semibold"><I18N>{title}</I18N></th>)}</tr></thead>
            <tbody>{data.map(record => <tr key={`${record.source}-${record.id}`} className="border-t border-solid border-[#e5ebf3] hover:bg-[#eaf3ff]">{columns.map(([title, render]) => <td key={title} className={`px-3 py-3 align-top ${title === '課程名稱' ? 'min-w-[220px] break-words font-semibold text-default' : 'min-w-[90px]'}`}>{render(record)}</td>)}</tr>)}</tbody>
        </table>
    </div> :
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">{data.map(record => <li key={`${record.source}-${record.id}`} className="rounded-[7px] border border-solid border-[#dce5f0] bg-white px-4 py-3 text-default">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-[#eaf3ff] px-2 py-0.5 text-[11px] leading-4 text-secondary">{record.pubCost || translateText("外訓")}</span><Status value={record.status} compact /></div>
        <h3 className="mb-2 break-words text-[15px] font-bold leading-5">{record.coursename}</h3>
        <dl className="space-y-1 text-[12px] leading-[18px] text-default">{cardFields.map(([title, render, icon]) => <div key={title} className="flex items-start gap-1">
            <dt className="flex shrink-0 items-start gap-1.5 !whitespace-nowrap">
                <span className="flex h-[1lh] w-3 shrink-0 items-center justify-center" aria-hidden="true"><i className={`icon ${icon} text-[11px] text-blue-light`} /></span>
                <span>{title}：</span>
            </dt>
            <dd className="min-w-0 break-words">{render(record, true)}</dd>
        </div>)}</dl>
    </li>)}</ul>
    )
}

const ExternalHistory = () => {
    const translateText = useTranslate()
    return (
        <AnnualLearningHistory fetchHistory={getExternalHistory} label={translateText("外訓紀錄")} resultsComponent={ExternalHistoryResults} preferenceSection="external" />
    )
}
export default ExternalHistory
