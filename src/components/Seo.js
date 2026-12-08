import React from 'react'
import useLocale from 'hooks/useLocale'
import { translate } from 'components/I18N'
import { removeAllTags } from 'constants/utils'
import { Helmet } from 'react-helmet'

const SITE_NAME = process.env.WEB_TITLE || '慈濟醫療志業學習網'

const Seo = ({
    title = '',
    description = ''
}) => {
    const lang = useLocale()
    const isTW = lang === 'zh-tw'
    const siteName = translate(SITE_NAME, lang)
    const pageTitle = title ? `${translate(title, lang)} - ${siteName}` : siteName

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
