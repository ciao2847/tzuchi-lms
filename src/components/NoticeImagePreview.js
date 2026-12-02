import { resolveNoticeAsset } from 'components/AnnouncementContent'
import { useTranslate } from 'components/I18N'
import PhotoSwipe from 'components/PhotoSwipe'
import { DomUtils, parseDocument } from 'htmlparser2'
import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

export const NoticeImagePreviewContext = createContext(null)

export const NoticeImage = ({ src, alt, className, label }) => {
    const open = useContext(NoticeImagePreviewContext)
    const translateText = useTranslate()
    return (
        <button
            type="button"
            aria-haspopup="dialog"
            aria-label={[label || translateText('預覽圖片'), alt].filter(Boolean).join(' ')}
            className="max-w-full cursor-zoom-in rounded text-blue underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
            onClick={(event) => {
                const thumbnail = event.currentTarget.querySelector('img')
                open({ src, width: thumbnail?.naturalWidth, height: thumbnail?.naturalHeight })
            }}
        >
            {label || <img src={src} alt={alt} className={className} />}
        </button>
    )
}

export const MailImagePreviews = ({ html }) => {
    const translateText = useTranslate()
    const images = useMemo(() => {
        const document = parseDocument(html)
        return DomUtils.findAll(node => node.name === 'img', document.children)
            .map(({ attribs }) => {
                const value = attribs.src?.trim()
                const src = /^data:image\/(?:png|jpe?g|gif|webp|avif|bmp);base64,/i.test(value)
                    ? value
                    : resolveNoticeAsset(value)?.href
                return { src, alt: attribs.alt?.trim() }
            })
            .filter(({ src }) => src)
    }, [html])

    if (!images.length) return null
    return (
        <ul className="mt-3 flex flex-wrap gap-3">
            {images.map(({ src, alt }, index) => (
                <li key={index}>
                    <NoticeImage src={src} label={translateText('預覽圖片 {0}', [String(index + 1)])} alt={alt} />
                </li>
            ))}
        </ul>
    )
}

const NoticeImagePreview = ({ image, onClose }) => {
    const dialogRef = useRef(null)
    const translateText = useTranslate()
    const [data, setData] = useState(() => image.width && image.height
        ? [{ src: image.src, w: image.width, h: image.height }]
        : null)
    const [failed, setFailed] = useState(false)

    useLayoutEffect(() => {
        const dialog = dialogRef.current
        const opener = document.activeElement
        dialog.showModal()
        return () => {
            dialog.close()
            opener?.focus()
        }
    }, [])

    useEffect(() => {
        if (image.width && image.height) return
        const source = new window.Image()
        source.referrerPolicy = 'no-referrer'
        source.onload = () => setData([{ src: image.src, w: source.naturalWidth, h: source.naturalHeight }])
        source.onerror = () => setFailed(true)
        source.src = image.src
        return () => {
            source.onload = null
            source.onerror = null
        }
    }, [image])

    return (
        <dialog
            ref={dialogRef}
            aria-label={translateText('預覽圖片')}
            className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-black/60"
            onCancel={(event) => {
                event.preventDefault()
                onClose()
            }}
        >
            {data ? <PhotoSwipe data={data} onClose={onClose} /> : (
                <div className="flex h-full flex-col items-center justify-center gap-4 text-white">
                    <p role="status">{translateText(failed ? '無法載入圖片' : '圖片載入中')}</p>
                    <button type="button" className="rounded border border-white px-4 py-2" onClick={onClose}>
                        {translateText('關閉')}
                    </button>
                </div>
            )}
        </dialog>
    )
}

export default NoticeImagePreview
