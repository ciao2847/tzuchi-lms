import AutoSwitchLink from 'components/AutoSwitchLink'
import I18N, { translate } from 'components/I18N'
import { OTHER_CONFIG } from 'constants'
import { useLocale } from 'hooks'
import { stripLocalePrefix } from 'hooks/useLocale'
import React from 'react'
import { useLocation } from 'react-router-dom'

const Footer = () => {
    const lang = useLocale()
    const isEnglish = lang === 'en'
    const { pathname } = useLocation()
    const isHomePage = /^\/(?:login\/?)?$/.test(stripLocalePrefix(pathname))

    return (
        <footer className="relative z-[1] bg-white w-full">
            {isHomePage && (
                <div className="mx-auto flex w-full flex-col items-center justify-center gap-12 px-4 py-4 text-center md:px-6 xl:max-w-[1200px] xl:px-0 2xl:max-w-[1400px]">
                    <div className="flex flex-col items-center gap-4 w-full">
                        <h2 className="flex w-full items-center gap-4 text-primary text-[20px] md:text-[24px] font-bold">
                            <span
                                className="h-px flex-1 bg-primary opacity-40"
                                aria-hidden="true"
                            />
                            <span className="shrink-0">
                                <I18N>其他連結</I18N>
                            </span>
                            <span
                                className="h-px flex-1 bg-primary opacity-40"
                                aria-hidden="true"
                            />
                        </h2>
                        <ul className="mx-auto flex flex-wrap justify-center w-full gap-y-6 md:grid md:grid-flow-col md:auto-cols-fr">
                            {OTHER_CONFIG.map(({ title, shortEnglishTitle, links }) => (
                                <li
                                    className="flex flex-col items-center gap-2 w-1/3 min-w-0 md:px-2 md:w-auto max-md:[&:nth-child(n+4)]:w-1/2 border-r border-solid border-gray-200 last:border-r-0 max-md:[&:nth-child(3n)]:border-r-0"
                                    key={title}
                                >
                                    <h3 className="text-primary text-[16px] md:text-[18px] font-bold">
                                        {isEnglish && shortEnglishTitle ? shortEnglishTitle : <I18N>{title}</I18N>}
                                    </h3>
                                    <ul className="flex flex-col flex-wrap justify-center gap-2">
                                        {links?.map(({ id, url, isLinkOut, title, shortEnglishTitle }) => {
                                            const fullTitle = translate(title, lang)
                                            const label = isEnglish && shortEnglishTitle ? shortEnglishTitle : fullTitle
                                            const accessibleLabel = fullTitle.includes(label) ? fullTitle : `${label} — ${fullTitle}`
                                            return (
                                                <li key={id}>
                                                    <AutoSwitchLink
                                                        className="block text-primary hover:text-main text-[12px] md:text-[16px] transition-colors duration-300"
                                                        href={url}
                                                        title={fullTitle}
                                                        aria-label={label !== fullTitle ? accessibleLabel : undefined}
                                                        isLinkOut={isLinkOut}
                                                    >
                                                        {label}
                                                    </AutoSwitchLink>
                                                </li>
                                            )
                                        })}
                                    </ul>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            )}
            <div className="flex flex-wrap items-center justify-center gap-3 bg-primary px-3 py-3 text-center text-[12px] text-white md:text-[14px]">
                <span><I18N>大林慈濟</I18N> © {new Date().getFullYear()} All rights reserved.</span>
            </div>
        </footer>
    )
}

export default React.memo(Footer)
