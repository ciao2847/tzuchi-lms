import React, { useCallback, useId, useRef, useState } from 'react'
import { createPath, useLocation, useNavigate } from 'react-router-dom'
import { useTranslate } from 'components/I18N'
import useClickOutside from 'hooks/useClickOutside'
import useLocale, { localizedHref, SUPPORTED_LOCALES } from 'hooks/useLocale'

const LANGUAGE_NAMES = {
    'zh-tw': '繁體中文',
    en: 'English'
}

const DesktopLanguageMenu = ({ className, locale, label, onChange }) => {
    const [isOpen, setIsOpen] = useState(false)
    const menuId = useId()
    const menuRef = useRef(null)
    const triggerRef = useRef(null)
    const closeMenu = useCallback(() => setIsOpen(false), [])
    useClickOutside(menuRef, closeMenu)

    const closeAndFocus = () => {
        closeMenu()
        triggerRef.current?.focus()
    }

    return (
        <div
            ref={menuRef}
            className={`relative shrink-0 ${className}`}
            onBlur={({ currentTarget, relatedTarget }) => {
                if (!currentTarget.contains(relatedTarget)) closeMenu()
            }}
            onKeyDown={event => {
                if (event.key !== 'Escape' || !isOpen) return
                event.preventDefault()
                event.stopPropagation()
                closeAndFocus()
            }}
        >
            <button ref={triggerRef} type="button" aria-label={label} aria-expanded={isOpen} aria-controls={menuId}
                className="inline-flex size-11 items-center justify-center rounded-full text-primary hover:bg-light"
                onClick={() => setIsOpen(current => !current)}>
                <svg aria-hidden="true" className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <circle cx="12" cy="12" r="9" />
                    <ellipse cx="12" cy="12" rx="4" ry="9" />
                    <path d="M3 12h18" />
                </svg>
            </button>
            <div id={menuId} hidden={!isOpen} role="group" aria-label={label} className="desktop-header-dropdown w-40">
                {SUPPORTED_LOCALES.map(code => (
                    <button key={code} type="button" lang={code === 'zh-tw' ? 'zh-Hant-TW' : code}
                        aria-pressed={locale === code}
                        className={`block min-h-10 w-full border-b border-solid border-[#e6ecf4] px-4 py-2 text-center text-[13px] font-medium text-primary last:border-0 hover:bg-light ${locale === code ? 'bg-[#eef4ff] font-bold' : ''}`}
                        onClick={() => {
                            closeAndFocus()
                            onChange(code)
                        }}>
                        {LANGUAGE_NAMES[code]}
                    </button>
                ))}
            </div>
        </div>
    )
}

const LanguageSelector = ({ className = '', showOptions = false }) => {
    const locale = useLocale()
    const translateText = useTranslate()
    const location = useLocation()
    const navigate = useNavigate()

    const changeLanguage = value => {
        if (value === locale) return
        // Course filters can update the browser URL with history.replaceState.
        const currentPath = createPath({ ...location, search: window.location.search })
        navigate(localizedHref(currentPath, value), { replace: true, state: location.state })
    }

    if (showOptions) {
        return (
            <div role="group" aria-label={translateText("語言")} className="flex gap-2">
                {SUPPORTED_LOCALES.map(code => (
                    <button
                        key={code}
                        type="button"
                        lang={code === 'zh-tw' ? 'zh-Hant-TW' : code}
                        aria-pressed={locale === code}
                        onClick={() => changeLanguage(code)}
                        className={`min-h-11 rounded-[6px] border border-solid px-4 py-2 text-[13px] font-medium ${
                            locale === code ? 'border-primary bg-primary/10 text-primary' : 'border-[#d8e1ee] bg-white text-primary hover:bg-light'
                        }`}
                    >
                        {LANGUAGE_NAMES[code]}
                    </button>
                ))}
            </div>
        )
    }

    return <DesktopLanguageMenu className={className} locale={locale} label={translateText("語言")} onChange={changeLanguage} />
}

export default React.memo(LanguageSelector)
