import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Spinner from 'components/Spinner'
import { useLocation } from 'react-router-dom'
import I18N, { useTranslate } from 'components/I18N'
import AutoSwitchLink from 'components/AutoSwitchLink'
import BtnMenu from 'components/BtnMenu'
import { LoginContext } from 'contexts/LoginProvider'
import useMedia from 'hooks/useMedia'
import useLocale, { stripLocalePrefix } from 'hooks/useLocale'
import useBodyScrollLock from 'hooks/useBodyScrollLock'
import { MENU_CONFIG } from 'constants'
import swal from 'sweetalert'
import SiteLogo from './SiteLogo'
import { readTextSize, TEXT_SIZE_KEY } from 'lib/textSize'

const IS_STAGING = process.env.IS_STAGING === 'true'
const SHORT_ENGLISH_MENU_LABELS = {
    'quick-course': 'Courses',
    'learning-service': 'Learn',
    'teaching-service': 'Teach',
    'management-service': 'Admin',
    'other-platforms': 'Links'
}

const TEXT_SIZES = [
    { percent: 100, label: '標準' },
    { percent: 125, label: '大' },
    { percent: 150, label: '特大' }
]

const isMenuVisible = ({ stagOnly, start }) => {
    if (stagOnly && !IS_STAGING) return false
    if (!start) return true

    return Date.now() > new Date(`${start}.000+08:00`).getTime()
}

const NavIndicator = ({ direction = 'right', isOpen = false, className = '' }) => (
    <svg
        className={`size-4 shrink-0 transition-transform xl:size-5 ${
            direction === 'up' && !isOpen || direction === 'down' && isOpen
                ? '-rotate-90'
                : direction === 'right' ? '' : 'rotate-90'
        } ${className}`}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <path d="m9 6 6 6-6 6" />
    </svg>
)

const MobileMenuIcon = ({ name }) => (
    <i
        className={`icon icon-${name} size-4 shrink-0 text-[14px] text-blue-light`}
        aria-hidden="true"
    />
)

const LogoutIcon = () => (
    <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
    </svg>
)

const DesktopMenuItem = ({ item, shortLabel, pathname, openMenuId, setOpenMenuId }) => {
    const {
        id,
        title,
        url,
        desktopIndicator,
        indicator,
        submenuWidth,
        children = []
    } = item
    const { length: childCount } = children
    const isOpen = childCount > 0 && openMenuId === id
    const submenuRef = useRef(null)
    useLayoutEffect(() => {
        if (!isOpen) return
        const submenu = submenuRef.current
        const fitSubmenu = () => {
            submenu.style.translate = ''
            const { left, right } = submenu.getBoundingClientRect()
            const viewportWidth = document.documentElement.clientWidth
            const offset = Math.max(12 - left, 0) - Math.max(right - viewportWidth + 12, 0)
            submenu.style.translate = offset ? `${offset}px` : ''
        }
        fitSubmenu()
        window.addEventListener('resize', fitSubmenu)
        return () => window.removeEventListener('resize', fitSubmenu)
    }, [isOpen])
    const closeMenu = () => setOpenMenuId(current => current === id ? null : current)
    const currentPath = stripLocalePrefix(pathname).replace(/\/+$/, '')
    const isCurrent = (url !== '/edu-service-country' && currentPath === url)
        || (id !== 'other-platforms' && childCount > 0 && currentPath.startsWith(`${url}/`))
    const indicatorDirection =
        desktopIndicator || (indicator === 'down' ? indicator : null)
    const triggerClassName = `desktop-nav-trigger flex h-full items-center gap-1 whitespace-nowrap border-b-2 border-transparent text-[16px] font-bold transition-colors hover:border-main hover:text-main focus-visible:border-main focus-visible:text-main focus-visible:outline-none ${
        isCurrent ? 'text-main' : 'text-primary'
    }`
    const triggerContent = (
        <>
            <span className="desktop-nav-label">{shortLabel || <I18N>{title}</I18N>}</span>
            {indicatorDirection && (
                <NavIndicator direction={childCount ? 'up' : indicatorDirection} isOpen={isOpen} />
            )}
        </>
    )

    return (
        <li
            key={id}
            className="desktop-primary-nav-item relative flex h-full shrink-0 items-center"
            onMouseEnter={() => setOpenMenuId(childCount > 0 ? id : null)}
            onMouseLeave={closeMenu}
            onFocus={() => setOpenMenuId(childCount > 0 ? id : null)}
            onBlur={({ currentTarget, relatedTarget }) => {
                if (!currentTarget.contains(relatedTarget)) closeMenu()
            }}
            onKeyDown={event => {
                if (event.key === 'Escape') {
                    event.preventDefault()
                    event.currentTarget.querySelector('button')?.focus()
                    closeMenu()
                }
            }}
        >
            {childCount > 0 ? (
                <button
                    type="button"
                    className={`${triggerClassName} cursor-default bg-transparent p-0`}
                    aria-haspopup="menu"
                    aria-expanded={isOpen}
                    aria-controls={`desktop-menu-${id}`}
                    onClick={() => setOpenMenuId(id)}
                >
                    {triggerContent}
                </button>
            ) : (
                <AutoSwitchLink href={url} className={triggerClassName}>
                    {triggerContent}
                </AutoSwitchLink>
            )}

            {childCount > 0 && (
                <ul
                    ref={submenuRef}
                    id={`desktop-menu-${id}`}
                    className={`desktop-nav-submenu absolute left-1/2 top-full z-20 -translate-x-1/2 overflow-hidden rounded-[8px] bg-white drop-shadow ${isOpen ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-1 opacity-0'}`}
                    style={{ width: submenuWidth || 220 }}
                    role="menu"
                >
                    {children.map(
                        ({ id, title, url, isSectionTitle, isLinkOut }) => (
                            <li key={id} role="none">
                                {isSectionTitle ? (
                                    <div className=" bg-[#eef4ff] px-4 py-3 text-center text-[17px] font-bold leading-6 text-primary">
                                        <I18N>{title}</I18N>
                                    </div>
                                ) : (
                                    <AutoSwitchLink
                                        href={url}
                                        className="block  px-5 py-3 text-[16px] leading-6 text-primary transition-colors last:border-b-0 hover:bg-primary/5 hover:text-main focus-visible:bg-primary/5 focus-visible:text-main focus-visible:outline-none"
                                        role="menuitem"
                                        onClick={closeMenu}
                                        isLinkOut={isLinkOut}
                                    >
                                        <I18N>{title}</I18N>
                                    </AutoSwitchLink>
                                )}
                            </li>
                        )
                    )}
                </ul>
            )}
        </li>
    )
}

const MemberIdentity = ({ user }) => (
    <>
        <strong className="block break-words text-[14px] font-bold leading-6 text-primary">
            {[user.department, user.name].filter(Boolean).join('-')}
        </strong>
        {user.mail && (
            <span className="block break-all text-[12px] leading-5 text-[#708399]">
                {user.mail}
            </span>
        )}
    </>
)

export const ChangePasswordItem = ({ mobile = false, onNavigate }) => (
    <AutoSwitchLink
        href="/change-password"
        onClick={onNavigate}
        role={mobile ? undefined : 'menuitem'}
        className={`flex min-h-10 w-full items-center py-2 pr-4 text-left text-[13px] font-medium text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary ${mobile ? 'border-b border-solid border-gray-200 pl-8 hover:bg-[#e8f1fa]' : 'bg-white pl-4 hover:bg-light'}`}
    >
        <I18N>修改密碼</I18N>
    </AutoSwitchLink>
)

const TextSizeItem = ({ textSize, onCycle, mobile = false }) => (
    <button
        type="button"
        role={mobile ? undefined : 'menuitem'}
        className={`flex min-h-[44px] w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 border-x-0 border-solid py-2 pr-4 text-left text-[13px] font-medium text-primary focus-visible:text-secondary focus-visible:outline-none ${mobile ? 'border-b border-t-0 border-gray-200 pl-8 hover:bg-[#e8f1fa] focus-visible:bg-[#e8f1fa]' : 'border-b-0 border-t border-[#e6ecf4] bg-white pl-4 hover:bg-light focus-visible:bg-[#f8fafc]'}`}
        onClick={onCycle}
    >
        <I18N>文字大小</I18N>
        <span aria-live="polite">
            <I18N>{TEXT_SIZES.find(({ percent }) => percent === textSize).label}</I18N>
            {' (' + textSize + '%)'}
        </span>
    </button>
)

const DesktopMemberMenu = ({ onLogout, isLoggingOut, user = {}, textSize, onCycleTextSize }) => {
    const translateText = useTranslate()
    const [isOpen, setIsOpen] = useState(false)
    const { name = '' } = user

    const handleLogout = async () => {
        if (await onLogout()) setIsOpen(false)
    }

    return (
        <div
            className="relative"
            onBlur={({ currentTarget, relatedTarget }) => {
                if (relatedTarget && !currentTarget.contains(relatedTarget)) setIsOpen(false)
            }}
            onKeyDown={({ key }) => {
                if (key === 'Escape') setIsOpen(false)
            }}
        >
            <button
                type="button"
                className="inline-flex min-h-8 items-center justify-center gap-1 rounded-full bg-secondary px-4 text-[13px] font-bold text-white transition-colors hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                aria-haspopup="menu"
                aria-expanded={isOpen}
                data-preserve-radius
                aria-controls="desktop-member-menu"
                onClick={() => setIsOpen((currentValue) => !currentValue)}
            >
                <span className="desktop-member-name">{name}</span>
            </button>

            {isOpen && (
                <div
                    id="desktop-member-menu"
                    className="desktop-header-dropdown w-[320px]"
                    role="menu"
                >
                    <div
                        className="border-b border-solid border-[#e6ecf4] bg-[#f8fbff] px-4 py-3"
                        role="presentation"
                    >
                        <MemberIdentity user={user} />
                    </div>
                    <ChangePasswordItem onNavigate={() => setIsOpen(false)} />
                    <TextSizeItem textSize={textSize} onCycle={onCycleTextSize} />
                    <button
                        type="button"
                        className="flex min-h-10 w-full items-center gap-2 border-x-0 border-b-0 border-t border-solid border-[#e6ecf4] px-4 py-2 text-left text-[13px] font-medium text-primary transition-colors hover:bg-[#fff5f5] hover:text-danger focus-visible:bg-[#fff5f5] focus-visible:text-danger focus-visible:outline-none"
                        role="menuitem"
                        onClick={handleLogout}
                        disabled={isLoggingOut}
                        aria-busy={isLoggingOut} aria-label={isLoggingOut ? translateText("登出中") : undefined}
                    >
                        <LogoutIcon />
                        {isLoggingOut ? <Spinner /> : <I18N>登出</I18N>}
                    </button>
                </div>
            )}
        </div>
    )
}

const MobileMenuItem = ({ item, isActive, onClose, onToggle }) => {
    const translateText = useTranslate()
    const { id, title, url, mobileIcon, indicator, children = [] } = item
    const hasChildren = children.length > 0
    const hasSectionTitles = children.some(
        ({ isSectionTitle }) => isSectionTitle
    )
    const className =
        'mobile-nav-row flex min-h-[48px] w-full items-center gap-3 border-x-0 border-t-0 border-b border-solid border-gray-200 bg-white px-4 py-2 text-left text-[14px] leading-5 text-primary transition-colors active:bg-[#f8fafc] focus-visible:bg-[#f8fafc] focus-visible:text-primary focus-visible:outline-none max-md:px-[var(--header-inline-padding)]'
    const content = (
        <>
            {mobileIcon && <MobileMenuIcon name={mobileIcon} />}
            <span className="mobile-nav-label min-w-0 flex-1 truncate">
                <I18N>{title}</I18N>
            </span>
            {(hasChildren || indicator) && (
                <NavIndicator
                    direction={hasChildren ? 'down' : indicator}
                    isOpen={hasChildren && isActive}
                    className="text-blue-light"
                />
            )}
        </>
    )

    return (
        <li key={id}>
            {hasChildren ? (
                <button
                    type="button"
                    className={className}
                    aria-expanded={isActive}
                    aria-controls={`mobile-submenu-${id}`}
                    onClick={() => onToggle(id)}
                >
                    {content}
                </button>
            ) : (
                <AutoSwitchLink href={url} className={className} onClick={onClose}>
                    {content}
                </AutoSwitchLink>
            )}
            {hasChildren && isActive && (
                <ul
                    id={`mobile-submenu-${id}`}
                    className="bg-[#f8fafc]"
                    aria-label={translateText('{0}子選單', [title])}
                >
                    {children.map(
                        ({
                            id,
                            title,
                            url,
                            mobileIcon,
                            isSectionTitle,
                            isLinkOut
                        }) => (
                            <li key={id}>
                                {isSectionTitle ? (
                                    <div className="mobile-nav-row flex min-h-[44px] items-center justify-start gap-3 border-b border-solid border-gray-200 bg-[#eef4ff] py-2 pl-8 pr-4 text-left text-[14px] font-bold leading-5 text-primary">
                                        {mobileIcon && (
                                            <MobileMenuIcon name={mobileIcon} />
                                        )}
                                        <span className="mobile-nav-label min-w-0"><I18N>{title}</I18N></span>
                                    </div>
                                ) : (
                                    <AutoSwitchLink
                                        href={url}
                                        className={`mobile-nav-row flex min-h-[44px] items-center gap-3 border-b border-solid border-gray-200 bg-white py-2 text-[13px] leading-5 text-primary transition-colors active:bg-[#f8fafc] focus-visible:bg-[#f8fafc] focus-visible:text-primary focus-visible:outline-none ${
                                            hasSectionTitles
                                                ? 'pl-12 pr-4'
                                                : 'pl-8 pr-4'
                                        }`}
                                        onClick={onClose}
                                        isLinkOut={isLinkOut}
                                    >
                                        {mobileIcon && (
                                            <MobileMenuIcon name={mobileIcon} />
                                        )}
                                        <span className="mobile-nav-label min-w-0 flex-1">
                                            <I18N>{title}</I18N>
                                        </span>
                                        <NavIndicator className="text-blue-light" />
                                    </AutoSwitchLink>
                                )}
                            </li>
                        )
                    )}
                </ul>
            )}
        </li>
    )
}

const MainNav = () => {
    const translateText = useTranslate()
    const isEnglish = useLocale() === 'en'
    const { pathname, search } = useLocation()
    const { isLogin, logout, user, isLoggingOut } = useContext(LoginContext)
    const [textSize, setTextSize] = useState(readTextSize)
    const isWideViewport = useMedia('(min-width: 1200px)')
    const desktopNavRef = useRef(null)
    const [isCompact, setIsCompact] = useState(false)
    const isLayoutXL = isWideViewport && !isCompact

    useLayoutEffect(() => {
        document.documentElement.dataset.textSize = textSize
    }, [textSize])

    useEffect(() => {
        try {
            window.localStorage.setItem(TEXT_SIZE_KEY, String(textSize))
        } catch {
            // The setting still applies for this visit if storage is unavailable.
        }
    }, [textSize])

    const cycleTextSize = () => {
        setTextSize(current => {
            const index = TEXT_SIZES.findIndex(({ percent }) => percent === current)
            return TEXT_SIZES[(index + 1) % TEXT_SIZES.length].percent
        })
    }
    const { name = '' } = user
    const visibleMenus = MENU_CONFIG.filter(isMenuVisible)
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const [isMobileMemberOpen, setIsMobileMemberOpen] = useState(false)
    const [activeMenuId, setActiveMenuId] = useState(null)
    const [desktopMenuId, setDesktopMenuId] = useState(null)

    useLayoutEffect(() => {
        const nav = desktopNavRef.current
        const row = nav.parentElement.parentElement
        const logo = row.firstElementChild
        const header = row.parentElement
        let animationFrameId = null
        const fitNavigation = () => {
            animationFrameId = null
            const { paddingLeft, paddingRight } = getComputedStyle(row)
            const availableWidth = row.clientWidth - parseFloat(paddingLeft) -
                parseFloat(paddingRight) - logo.offsetWidth
            const needsCompact = !isEnglish && isWideViewport && nav.offsetWidth + 16 > availableWidth
            const hadNavFocus = nav.contains(document.activeElement)
            header.toggleAttribute('data-compact-nav', needsCompact)
            setIsCompact(needsCompact)
            if (needsCompact && hadNavFocus) {
                header.querySelector('[aria-controls="mobile-main-navigation"]')?.focus()
            }
        }
        fitNavigation()
        const observer = new ResizeObserver(() => {
            if (animationFrameId === null) {
                animationFrameId = window.requestAnimationFrame(fitNavigation)
            }
        })
        observer.observe(row)
        observer.observe(logo)
        observer.observe(nav)
        return () => {
            observer.disconnect()
            if (animationFrameId !== null) window.cancelAnimationFrame(animationFrameId)
        }
    }, [isEnglish, isWideViewport, textSize])

    useEffect(() => {
        if (isLayoutXL) {
            setIsMenuOpen(false)
            setIsMobileMemberOpen(false)
        } else {
            setDesktopMenuId(null)
        }
    }, [isLayoutXL])

    useBodyScrollLock(
        isMenuOpen && !isLayoutXL,
        `${pathname}${search}:${isLayoutXL}`
    )

    const closeMenu = () => {
        setIsMenuOpen(false)
        setIsMobileMemberOpen(false)
    }
    const handleLogout = async () => {
        if (isLoggingOut) return false
        try {
            await logout()
            closeMenu()
            return true
        } catch (error) {
            await swal(translateText('登出失敗'), translateText(
                error?.data?.error?.message || error?.data?.errorMessage ||
                (error instanceof TypeError ? '無法連線至登出服務，請稍後再試。' : error?.message) ||
                '請稍後再試。'), 'error')
            return false
        }
    }
    const toggleSubmenu = (id) => {
        setActiveMenuId((currentId) => (currentId === id ? null : id))
    }

    useEffect(() => {
        setIsMenuOpen(false)
        setIsMobileMemberOpen(false)
        setDesktopMenuId(null)
    }, [pathname, search])

    useEffect(() => {
        if (!isMenuOpen) setIsMobileMemberOpen(false)
    }, [isMenuOpen])

    useEffect(() => {
        window.dispatchEvent(
            new CustomEvent('tzuchi:mobile-navigation-change', {
                detail: { isOpen: isMenuOpen }
            })
        )
    }, [isMenuOpen])

    useEffect(() => {
        const closeForNotifications = () => closeMenu()

        window.addEventListener(
            'tzuchi:notifications-open',
            closeForNotifications
        )
        return () =>
            window.removeEventListener(
                'tzuchi:notifications-open',
                closeForNotifications
            )
    }, [])

    useEffect(() => {
        const closeMenuOnEscape = ({ key }) => {
            if (key === 'Escape') closeMenu()
        }

        document.addEventListener('keyup', closeMenuOnEscape)
        return () => document.removeEventListener('keyup', closeMenuOnEscape)
    }, [])

    return (
        <>
            <BtnMenu
                className="compact-header-control absolute right-[var(--header-inline-padding)] top-[14px] z-[2000] md:top-[33px] xl:hidden"
                controlsId="mobile-main-navigation"
                isOpen={isMenuOpen}
                toggle={setIsMenuOpen}
            />

            <nav
                ref={desktopNavRef}
                className="desktop-primary-nav hidden h-full w-max items-center xl:flex"
                data-english-nav={isEnglish ? '' : undefined}
                aria-label={translateText("主選單")}
                data-scalable-menu
            >
                <ul className="desktop-primary-nav-items flex h-full min-w-[800px] shrink-0 items-center justify-between gap-x-2">
                    {visibleMenus.map((item) => (
                        <DesktopMenuItem
                            key={item.id}
                            item={item}
                            shortLabel={isEnglish && textSize === 150 ? SHORT_ENGLISH_MENU_LABELS[item.id] : undefined}
                            pathname={pathname}
                            openMenuId={desktopMenuId}
                            setOpenMenuId={setDesktopMenuId}
                        />
                    ))}
                </ul>
                <div className="desktop-member-control ml-5 shrink-0">
                    {isLogin ? (
                        <DesktopMemberMenu
                            textSize={textSize}
                            onCycleTextSize={cycleTextSize}
                            user={user}
                            onLogout={handleLogout}
                            isLoggingOut={isLoggingOut}
                        />
                    ) : (
                        <AutoSwitchLink
                            href="/login"
                            data-preserve-radius
                            className="inline-flex h-8 items-center justify-center rounded-full bg-secondary px-4 text-[13px] font-bold text-white transition-colors hover:bg-primary hover:!text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                            <I18N>登入</I18N>
                        </AutoSwitchLink>
                    )}
                </div>
            </nav>

            <div
                className={`${
                    isMenuOpen ? 'visible opacity-100' : 'invisible opacity-0'
                } compact-header-control main-nav-wrapper fixed inset-0 z-[1000] bg-black/30 transition-[visibility,opacity] duration-300 xl:hidden`}
                aria-hidden={!isMenuOpen}
            >
                <button
                    type="button"
                    className="absolute inset-0 cursor-default"
                    aria-label={translateText("關閉選單")}
                    tabIndex={-1}
                    onClick={closeMenu}
                />

                <div
                    id="mobile-main-navigation"
                    data-scalable-menu
                    className={`${
                        isMenuOpen ? 'translate-x-0' : 'translate-x-full'
                    } mobile-scroll-wrapper absolute inset-0 z-10 flex h-full w-full flex-col bg-white transition-transform duration-300`}
                >
                    <div className="flex h-[var(--header-height)] shrink-0 items-center border-b border-solid border-gray-200 pl-[var(--header-inline-padding)] pr-16 md:pr-20">
                        <SiteLogo onClick={closeMenu} />
                    </div>

                    {isLogin ? (
                        <div className="shrink-0 border-b border-solid border-gray-200">
                            <div className="px-[var(--header-inline-padding)] py-2">
                                <button
                                    type="button"
                                    className={`inline-flex max-w-full items-center gap-1.5 rounded-full bg-secondary px-4 py-1 text-left text-[11px] font-bold text-white hover:bg-primary ${
                                        textSize === 150 ? 'min-h-11' : textSize === 125 ? 'min-h-9' : 'min-h-7'
                                    }`}
                                    aria-expanded={isMobileMemberOpen}
                                    data-preserve-radius
                                    aria-controls="mobile-member-menu"
                                    aria-label={translateText('{0}，會員選單', [name])}
                                    onClick={() => setIsMobileMemberOpen(current => !current)}
                                >
                                    <span className="min-w-0 break-words">{name}</span>
                                    <NavIndicator direction="down" isOpen={isMobileMemberOpen} />
                                </button>
                            </div>

                            {isMobileMemberOpen && (
                                <div
                                    id="mobile-member-menu"
                                    className="border-t border-solid border-gray-200 bg-[#f1f7fc]"
                                >
                                    <div className="border-b border-solid border-gray-200 px-8 py-3">
                                        <MemberIdentity user={user} />
                                    </div>
                                    <ChangePasswordItem mobile onNavigate={closeMenu} />
                                    <TextSizeItem mobile textSize={textSize} onCycle={cycleTextSize} />
                                    <button
                                        type="button"
                                        className="flex min-h-[44px] w-full items-center gap-3 py-2 pl-8 pr-4 text-left text-[13px] font-medium text-primary transition-colors hover:bg-[#e8f1fa] focus-visible:bg-[#e8f1fa] focus-visible:text-danger focus-visible:outline-none"
                                        onClick={handleLogout}
                                        disabled={isLoggingOut}
                                        aria-busy={isLoggingOut} aria-label={isLoggingOut ? translateText("登出中") : undefined}
                                    >
                                        <LogoutIcon />
                                        <span className="min-w-0 flex-1">
                                            {isLoggingOut ? <Spinner /> : <I18N>登出</I18N>}
                                        </span>
                                    </button>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="shrink-0 border-b border-solid border-gray-200 px-3 py-2 max-md:px-[var(--header-inline-padding)]">
                            <AutoSwitchLink
                                href="/login"
                                data-preserve-radius
                                className="inline-flex h-7 items-center justify-center rounded-full bg-main px-4 text-[11px] font-bold text-white transition-colors hover:bg-primary hover:!text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                                onClick={closeMenu}
                            >
                                <I18N>登入</I18N>
                            </AutoSwitchLink>
                        </div>
                    )}

                    <nav
                        className="main-nav flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain pb-6"
                        data-english-nav={isEnglish ? '' : undefined}
                        aria-label={translateText("行動版主選單")}
                    >
                        <ul className="shrink-0">
                            {visibleMenus.map((item) => (
                                <MobileMenuItem
                                    key={item.id}
                                    item={item}
                                    isActive={activeMenuId === item.id}
                                    onClose={closeMenu}
                                    onToggle={toggleSubmenu}
                                />
                            ))}
                        </ul>
                    </nav>
                </div>
            </div>
        </>
    )
}

export default React.memo(MainNav)
