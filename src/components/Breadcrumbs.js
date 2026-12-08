import I18N, { useTranslate } from 'components/I18N'
import AutoSwitchLink from 'components/AutoSwitchLink'
import React from 'react'
import { useSearchParams } from 'react-router-dom'

const Breadcrumbs = ({ data, className, contained = true }) => {
    const translateText = useTranslate()
    const [search] = useSearchParams()
    const isEmbed = search.get('embed') === '1'
    if (isEmbed) return null

    return (
        <nav
            className={`breadcrumbs w-full py-2 ${className || ''}`}
            aria-label={translateText("麵包屑")}
        >
            <div
                className={`flex min-h-8 w-full scroll-px-1 items-center overflow-x-auto py-1 text-[12px] md:text-[13px] xl:text-[14px] ${
                    contained
                        ? 'mx-auto px-4 md:px-6 xl:max-w-[1200px] xl:px-1 2xl:max-w-[1400px]'
                        : 'px-1'
                }`}
            >
                <AutoSwitchLink
                    accessKey="C"
                    href="#"
                    title={translateText("中間定位點(C)")}
                    className="breadcrumb-access-key ml-1 hidden shrink-0 text-inherit xl:block"
                    onClick={(e) => {
                        e.preventDefault()
                    }}
                >
                    :::
                </AutoSwitchLink>
                <ol className="flex min-w-max items-center">
                    <li className="flex crumb items-center ml-1">
                        <AutoSwitchLink
                            href="/"
                            className={`text-inherit hover:text-primary`}
                        >
                            <I18N>首頁</I18N>
                        </AutoSwitchLink>
                    </li>
                    {!!data?.length &&
                        data.map(({ title, url }, index) => (
                            <li
                                className="crumb flex items-center"
                                key={`${title}-${index}`}
                                aria-current={
                                    index === data.length - 1 && !url
                                        ? 'page'
                                        : undefined
                                }
                            >
                                {!!url ? (
                                    <AutoSwitchLink
                                        className={`text-inherit hover:text-primary`}
                                        href={url}
                                    >
                                        <I18N>{title}</I18N>
                                    </AutoSwitchLink>
                                ) : (
                                    <I18N>{title}</I18N>
                                )}
                            </li>
                        ))}
                </ol>
            </div>
        </nav>
    )
}

export default React.memo(Breadcrumbs)
