import React, { useMemo } from 'react'
import { parseDocument } from 'htmlparser2'
import AutoSwitchLink, { textLinkClassName } from 'components/AutoSwitchLink'
import { LMS_ORIGIN } from '../../config/lms-host.cjs'

const CONTENT_TAGS = new Set(['p', 'div', 'span', 'br', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'u', 's', 'blockquote', 'h2', 'h3', 'h4', 'table', 'thead', 'tbody', 'tr', 'th', 'td'])
const OMIT_TAGS = new Set(['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'template', 'form', 'input', 'button', 'textarea', 'select'])

export const resolveCourseAsset = value => {
    if (typeof value !== 'string' || !value.trim()) return undefined
    try {
        const development = process.env.NODE_ENV === 'development'
        const base = new URL('/tzuchi/edurd/program_manage/', development ? window.location.origin : LMS_ORIGIN)
        const url = new URL(value.trim(), base)
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return undefined
        if (development && url.origin === LMS_ORIGIN &&
            url.pathname.startsWith('/tzuchi/edurd/program_manage/fileuploads/image/')) {
            return `${url.pathname}${url.search}${url.hash}`
        }
        return url.href
    } catch {
        return undefined
    }
}

const inlineProperties = {
    color: 'color', 'background-color': 'backgroundColor', 'font-size': 'fontSize',
    'font-family': 'fontFamily', 'font-weight': 'fontWeight', 'font-style': 'fontStyle',
    'text-align': 'textAlign', 'text-decoration': 'textDecoration', 'line-height': 'lineHeight'
}

const readStyle = value => Object.fromEntries((value || '').split(';').flatMap(declaration => {
    const [property, ...parts] = declaration.split(':')
    const name = property.trim().toLowerCase()
    const key = Object.hasOwn(inlineProperties, name) ? inlineProperties[name] : undefined
    const cssValue = parts.join(':').trim()
    return key && /^[\w\s#%(),.'"\-]+$/.test(cssValue) ? [[key, cssValue]] : []
}))

const urlPattern = /(https?:\/\/[^\s<>"\u3000-\u9fff，。；）]+[^\s<>"\u3000-\u9fff，。；）.,;!?])/gi
const link = (href, children, key) =>
    <AutoSwitchLink key={key} href={href} isLinkOut className={textLinkClassName}>
        {children}
    </AutoSwitchLink>

const linkText = value => value.split(urlPattern).map((part, index) => {
    const href = index % 2 ? resolveCourseAsset(part) : undefined
    return href ? link(href, part, index) : part
})

const readableText = nodes => nodes.map(node => {
    if (node.type === 'text') return node.data
    if (node.type !== 'tag' || OMIT_TAGS.has(node.name)) return ''
    if (node.name === 'img' && node.attribs.src?.trim()) return 'image'
    return readableText(node.children || [])
}).join('')

export const hasCourseHtmlText = html =>
    typeof html === 'string' && /[^\s\u200B\uFEFF\-–—]/.test(readableText(parseDocument(html).children))

// Render permitted content without copying event handlers or executable styles.
const renderContent = (nodes, resolveImageUrl, Image, rich) => nodes.map((node, index) => {
    if (node.type === 'text') return rich ? <React.Fragment key={index}>{linkText(node.data)}</React.Fragment> : node.data
    if (node.type !== 'tag' || OMIT_TAGS.has(node.name)) return null
    if (node.name === 'img') {
        const src = resolveImageUrl?.(node.attribs.src)
        return src ? <Image key={index} src={src} alt={node.attribs.alt || ''} className="h-auto max-w-full" /> : null
    }
    const children = renderContent(node.children || [], resolveImageUrl, Image, rich && node.name !== 'a')
    if (rich && node.name === 'a') {
        const href = resolveCourseAsset(node.attribs.href)
        return href ? link(href, children, index) : <React.Fragment key={index}>{children}</React.Fragment>
    }
    if (!CONTENT_TAGS.has(node.name)) return <React.Fragment key={index}>{children}</React.Fragment>
    return React.createElement(node.name, { key: index, style: rich ? readStyle(node.attribs.style) : undefined }, node.name === 'br' ? undefined : children)
})

const CourseHtml = ({ html, resolveImageUrl, Image = 'img', rich = false, textClassName = 'text-primary' }) => {
    const content = useMemo(() => renderContent(parseDocument(typeof html === 'string' ? html : '').children, resolveImageUrl, Image, rich), [html, resolveImageUrl, Image, rich])
    return <div className={`break-words whitespace-pre-line text-[11px] font-medium leading-5 ${textClassName} md:text-[12px] xl:text-[14px] xl:leading-6 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p+p]:mt-2 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:p-2 [&_th]:border [&_th]:p-2`}>
        {typeof html === 'string' && html.trim() ? content : '—'}
    </div>
}

export default CourseHtml
