import React from 'react'
import CourseHtml from 'components/CourseHtml'
import { useTranslate } from 'components/I18N'

const DEVELOPMENT = process.env.NODE_ENV === 'development'
const ANNOUNCEMENT_PATH = '/tzuchi/edurd/announcement/'
const IMAGE_UPLOAD_PATH = '/tzuchi/edurd/program_manage/fileuploads/image/'

export const resolveNoticeAsset = (value) => {
    if (typeof value !== 'string' || !value.trim()) return null

    try {
        const lmsOrigin = DEVELOPMENT ? 'http://10.2.10.236:8064' : window.location.origin
        const url = new URL(value, lmsOrigin + ANNOUNCEMENT_PATH)
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null

        const { pathname, search, hash } = url
        const useProxy = DEVELOPMENT && url.origin === lmsOrigin &&
            (pathname.startsWith(ANNOUNCEMENT_PATH + 'files/') || pathname.startsWith(IMAGE_UPLOAD_PATH))
        return { href: useProxy ? pathname + search + hash : url.href, pathname }
    } catch {
        return null
    }
}

const resolveImageUrl = (value) => resolveNoticeAsset(value)?.href

const getFileName = (pathname) => {
    const name = pathname.split('/').pop()
    try {
        return decodeURIComponent(name)
    } catch {
        return name
    }
}

const AnnouncementContent = ({ html, files = [], Image = 'img' }) => {
    const translateText = useTranslate()
    const attachments = files.map(resolveNoticeAsset).filter(Boolean)

    return (
        <>
            {html?.trim() && <CourseHtml html={html} resolveImageUrl={resolveImageUrl} Image={Image} />}
            {attachments.length > 0 && (
                <ul className="mt-3 space-y-3">
                    {attachments.map(({ href, pathname }, index) => {
                        const name = getFileName(pathname)
                        return (
                            <li key={`${href}-${index}`}>
                                {/\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i.test(name) && (
                                    <Image src={href} alt={name} className="h-auto max-w-full" />
                                )}
                                <div className="pl-6 text-[12px] leading-5 md:text-[14px] md:leading-6">
                                    <a
                                        href={href}
                                        download={name || true}
                                        aria-label={[translateText('下載附件'), name].filter(Boolean).join(' ')}
                                        title={translateText('下載附件')}
                                        className="inline-flex min-h-8 max-w-full items-center gap-2 rounded text-[#405a78] no-underline hover:bg-[#e5edf8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue"
                                    >
                                        <span className="min-w-0 break-all">{name || translateText('下載附件')}</span>
                                        <span className="inline-flex size-8 shrink-0 items-center justify-center text-blue">
                                            <i className="icon icon-download" aria-hidden="true" />
                                        </span>
                                    </a>
                                </div>
                            </li>
                        )
                    })}
                </ul>
            )}
        </>
    )
}

export default AnnouncementContent
