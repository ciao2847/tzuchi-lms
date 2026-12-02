import React, { useEffect } from 'react'
import { useHref, useLocation } from 'react-router-dom'
import useLocale from 'hooks/useLocale'
import { translate } from 'components/I18N'
import { removeAllTags, sendGA } from 'constants/utils'
import { Helmet } from 'react-helmet'

const isProd = process.env.NODE_ENV === 'production' && !process.env.IS_STAGING
const SITE_NAME = process.env.WEB_TITLE || '慈濟醫療志業學習網'

const Seo = ({
    title = '',
    description = '',
    path = '',
    gaNope = false,
    isListPage = false
}) => {
    const location = useLocation()
    const lang = useLocale()
    const isTW = lang === 'zh-tw'
    const basePath = useHref('/').replace(/\/$/, '')
    const analyticsPath = path || basePath + location.pathname + location.search
    const siteName = translate(SITE_NAME, lang)
    const pageTitle = title ? `${translate(title, lang)} - ${siteName}` : siteName

    useEffect(() => {
        if (gaNope || isListPage || !isProd) return
        sendGA({ title, path: analyticsPath })
    }, [gaNope, isListPage, title])
    useEffect(() => {
        if (gaNope || !isListPage || !isProd) return
        sendGA({ title, path: analyticsPath })
    }, [gaNope, isListPage, location])

    return (
        <Helmet>
            <meta name="language" content={lang} />
            <title>{pageTitle}</title>
            {isTW && (
                <meta
                    name="description"
                    content={
                        description
                            ? removeAllTags(description)
                                  .replace(/\n/g, '')
                                  .replace(/\r/g, '')
                                  .replace(/ /g, '')
                                  .replace(/&nbsp;/g, '')
                                  .trim()
                                  .substring(0, 150)
                            : siteName
                    }
                />
            )}
        </Helmet>
    )
}

export default React.memo(Seo)
