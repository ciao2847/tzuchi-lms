import I18N, { useTranslate } from 'components/I18N'
import Seo from 'components/Seo'
import Spinner from 'components/Spinner'
import TitleBlk from 'components/TitleBlk'
import { LoginContext } from 'contexts/LoginProvider'
import useBodyScrollLock from 'hooks/useBodyScrollLock'
import useLocale, { localizedHref, stripLocalePrefix } from 'hooks/useLocale'
import React, { useCallback, useContext, useId, useLayoutEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom'
import iconFontUrl from '../../../styles/fonts/iconfont.woff2'
import { LMS_ORIGIN } from '../../../config/lms-host.cjs'

const LEGACY_ORIGIN = process.env.NODE_ENV === 'development' ? '' : LMS_ORIGIN
const TRAINING_LIST_ROUTE = '/learning-service/external-training-data'
const TRAINING_FORM_PATH = 'training/#addOuter'
const APPLICATION_PATH = 'extjs/app/ui/usr/'
const PERMISSIONS_PATH = 'management/authsetting.php'
const MANAGEMENT_REPORTS_PATH = 'reports/'
const LEGACY_MODAL_SELECTOR = '.modal:has(.modal-content)'
const PROGRAM_PLANNING_PATH = 'program_manage/'
const TEACHING_HISTORY_PATH = 'teach_history/'
const MATERIAL_LIBRARY_BASE_PATH = '/tzuchi/lmsresource/'

const LegacyPage = ({ children }) => (
    <section className="page-content-width py-4 md:py-5 xl:py-10">
        <div className="legacy-page-card">
            {children}
        </div>
    </section>
)

const LegacyContent = ({ path, title, onClose, basePath = '/tzuchi/edurd/', backgroundClass = 'bg-white' }) => {
    const translateText = useTranslate()
    const [legacyDocument, setLegacyDocument] = useState(undefined)
    const [modalOverlay, setModalOverlay] = useState(null)
    const frameRef = useRef(null)
    const url = `${LEGACY_ORIGIN}${basePath}${path}`
    const inlineTrainingForm = path === TRAINING_FORM_PATH
    const inlineApplication = path === APPLICATION_PATH
    const closeLabel = translateText('關閉')

    useLayoutEffect(() => {
        if (!legacyDocument || inlineTrainingForm) return undefined

        const frame = frameRef.current
        let activeModal
        let promotedModal
        const restoreModal = () => {
            if (promotedModal?.matches(':popover-open')) promotedModal.hidePopover()
            promotedModal?.removeAttribute('popover')
            promotedModal = undefined
            activeModal?.removeAttribute('data-lms-modal-open')
        }
        const syncModal = () => {
            const modal = [...legacyDocument.querySelectorAll(LEGACY_MODAL_SELECTOR)]
                .filter(candidate => candidate.getAttribute('aria-hidden') !== 'true' && candidate.getClientRects().length &&
                    legacyDocument.defaultView.getComputedStyle(candidate).visibility === 'visible')
                .at(-1)
            if (modal === activeModal) return
            const bounds = modal ? frame.getBoundingClientRect() : null
            restoreModal()
            activeModal = modal
            activeModal?.setAttribute('data-lms-modal-open', '')
            if (modal && typeof modal.showPopover === 'function' && !modal.hasAttribute('popover') && !modal.matches(':modal')) {
                // The old page can wrap the modal in an element that offsets fixed descendants.
                modal.setAttribute('popover', 'manual')
                try {
                    modal.showPopover()
                    promotedModal = modal
                } catch {
                    modal.removeAttribute('popover')
                }
            }
            const close = activeModal?.querySelector('.modal-header .modalClose')
            if (close) close.setAttribute('aria-label', closeLabel)
            const modalBody = activeModal?.querySelector('.modal-body')
            if (modalBody) modalBody.scrollTop = 0
            setModalOverlay(previous => bounds ? previous ?? bounds : null)
        }
        const observer = new MutationObserver(syncModal)
        observer.observe(legacyDocument.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class', 'style', 'hidden', 'aria-hidden']
        })
        syncModal()
        return () => {
            observer.disconnect()
            restoreModal()
        }
    }, [legacyDocument, inlineTrainingForm, closeLabel])

    useLayoutEffect(() => {
        if (!legacyDocument || modalOverlay === null) return undefined

        const { style } = legacyDocument.documentElement
        const frame = frameRef.current
        const content = frame.parentElement
        const positionList = ({ top, left, width }) => {
            const frameBounds = frame.getBoundingClientRect()
            style.setProperty('--lms-modal-page-top', `${top - frameBounds.top}px`)
            style.setProperty('--lms-modal-page-left', `${left - frameBounds.left}px`)
            style.setProperty('--lms-modal-page-width', `${width}px`)
            style.setProperty('--lms-modal-frame-height', `${frame.clientHeight}px`)
        }
        const updatePosition = () => positionList(content.getBoundingClientRect())
        const isOutsideDialog = target => !target.closest?.('[data-lms-modal-open] .modal-content')
        const scrollPage = offset => window.scrollBy({ top: offset, behavior: 'instant' })
        const scrollBackgroundWithWheel = event => {
            if (event.ctrlKey || !event.deltaY || !isOutsideDialog(event.target)) return
            const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1
            event.preventDefault()
            scrollPage(event.deltaY * unit)
        }
        let previousTouchY
        const startBackgroundSwipe = event => {
            previousTouchY = event.touches.length === 1 && isOutsideDialog(event.target)
                ? event.touches[0].clientY
                : undefined
        }
        const scrollBackgroundWithTouch = event => {
            if (previousTouchY === undefined || event.touches.length !== 1) return
            const { clientY } = event.touches[0]
            event.preventDefault()
            scrollPage(previousTouchY - clientY)
            previousTouchY = clientY
        }
        positionList(modalOverlay)
        window.addEventListener('resize', updatePosition)
        window.addEventListener('scroll', updatePosition, { passive: true })
        legacyDocument.addEventListener('wheel', scrollBackgroundWithWheel, { passive: false })
        legacyDocument.addEventListener('touchstart', startBackgroundSwipe, { passive: true })
        legacyDocument.addEventListener('touchmove', scrollBackgroundWithTouch, { passive: false })
        const observer = new MutationObserver(() => {
            if (legacyDocument.querySelector('[data-lms-modal-open]')) updatePosition()
        })
        observer.observe(legacyDocument.body, {
            subtree: true, attributes: true, attributeFilter: ['data-lms-modal-open']
        })
        return () => {
            window.removeEventListener('resize', updatePosition)
            window.removeEventListener('scroll', updatePosition)
            legacyDocument.removeEventListener('wheel', scrollBackgroundWithWheel)
            legacyDocument.removeEventListener('touchstart', startBackgroundSwipe)
            legacyDocument.removeEventListener('touchmove', scrollBackgroundWithTouch)
            observer.disconnect()
            style.removeProperty('--lms-modal-page-top')
            style.removeProperty('--lms-modal-page-left')
            style.removeProperty('--lms-modal-page-width')
            style.removeProperty('--lms-modal-frame-height')
        }
    }, [legacyDocument, modalOverlay])

    useLayoutEffect(() => {
        if (!legacyDocument) return undefined

        const frame = frameRef.current
        const { defaultView } = legacyDocument
        const hideFrame = () => { frame.style.visibility = 'hidden' }
        const showFrame = ({ persisted }) => {
            if (persisted) frame.style.removeProperty('visibility')
        }
        defaultView.addEventListener('pagehide', hideFrame)
        defaultView.addEventListener('pageshow', showFrame)

        return () => {
            defaultView.removeEventListener('pagehide', hideFrame)
            defaultView.removeEventListener('pageshow', showFrame)
        }
    }, [legacyDocument])

    useLayoutEffect(() => {
        if (!legacyDocument) return undefined

        const frame = frameRef.current
        const { body, compatMode, defaultView } = legacyDocument
        let animationFrameId = null
        const resizeFrame = () => {
            animationFrameId = null
            if (frame.hasAttribute('data-modal-overlay')) return
            const height = Math.ceil(Math.max(
                320,
                body.getBoundingClientRect().bottom + (defaultView?.scrollY || 0),
                compatMode === 'CSS1Compat' ? body.scrollHeight : 0
            ))
            const nextHeight = `${height}px`
            if (frame.style.height !== nextHeight) frame.style.height = nextHeight
        }

        const scheduleResize = () => {
            if (animationFrameId === null) {
                animationFrameId = window.requestAnimationFrame(resizeFrame)
            }
        }
        const observer = new MutationObserver(scheduleResize)
        observer.observe(body, { attributes: true, characterData: true, childList: true, subtree: true })
        legacyDocument.addEventListener('load', scheduleResize, true)
        legacyDocument.addEventListener('transitionend', scheduleResize)
        legacyDocument.addEventListener('animationend', scheduleResize)
        legacyDocument.fonts?.addEventListener('loadingdone', scheduleResize)
        window.addEventListener('resize', scheduleResize)
        scheduleResize()

        let layoutObserver
        let maximizeFrameId = null
        let expandedApplication = false
        if (inlineApplication) {
            const placeApplicationWindow = () => {
                const backTop = legacyDocument.getElementById('back-top')
                const container = backTop?.closest('.div-center')
                if (!container) return

                const title = [...body.querySelectorAll('.x-window-header')]
                    .find(header => /我的申請[紀記]錄/.test(header.textContent))
                const applicationWindow = title?.closest('.x-window')
                if (!applicationWindow) return

                container.setAttribute('data-lms-application-container', '')
                applicationWindow.setAttribute('data-lms-application-window', '')
                if (applicationWindow.parentElement !== container) {
                    container.insertBefore(applicationWindow, backTop.parentElement === container ? backTop : null)
                }

                const maximize = applicationWindow.querySelector('.x-tool-maximize')
                if (!maximize || expandedApplication || maximizeFrameId !== null) return

                scheduleResize()
                maximizeFrameId = window.requestAnimationFrame(() => {
                    maximizeFrameId = null
                    if (!maximize.isConnected) return
                    expandedApplication = true
                    if (!applicationWindow.classList.contains('x-window-maximized')) maximize.click()
                    scheduleResize()
                })
            }
            layoutObserver = new MutationObserver(placeApplicationWindow)
            layoutObserver.observe(body, { childList: true, subtree: true, characterData: true })
            placeApplicationWindow()
        }
        const closeTrainingForm = event => {
            if (!event.target.closest?.('[data-lms-inline-training-form] .modalCancel')) return
            event.preventDefault()
            event.stopPropagation()
            onClose()
        }
        const closeOnEscape = event => {
            if (event.key !== 'Escape' || event.defaultPrevented || !event.target.closest?.('[data-lms-inline-training-form]')) return
            event.preventDefault()
            onClose()
        }
        if (onClose) {
            legacyDocument.addEventListener('click', closeTrainingForm, true)
            legacyDocument.addEventListener('keydown', closeOnEscape)
        }

        return () => {
            layoutObserver?.disconnect()
            if (maximizeFrameId !== null) window.cancelAnimationFrame(maximizeFrameId)
            observer.disconnect()
            if (animationFrameId !== null) window.cancelAnimationFrame(animationFrameId)
            legacyDocument.removeEventListener('load', scheduleResize, true)
            legacyDocument.removeEventListener('transitionend', scheduleResize)
            legacyDocument.removeEventListener('animationend', scheduleResize)
            legacyDocument.fonts?.removeEventListener('loadingdone', scheduleResize)
            window.removeEventListener('resize', scheduleResize)
            if (onClose) {
                legacyDocument.removeEventListener('click', closeTrainingForm, true)
                legacyDocument.removeEventListener('keydown', closeOnEscape)
            }
        }
    }, [legacyDocument, inlineApplication, onClose])

    const handleLoad = ({ currentTarget }) => {
        if (!inlineTrainingForm) setModalOverlay(null)
        const document = currentTarget.contentDocument
        if (!document?.body || !document.location?.pathname.startsWith(basePath)) {
            setLegacyDocument(null)
            return
        }

        if (inlineTrainingForm) {
            const form = document.querySelector('#courseCategoryTree')?.closest('.modal-content')
            if (!form) {
                setLegacyDocument(null)
                return
            }
            form.setAttribute('data-lms-inline-training-form', '')
            for (let parent = form.parentElement; parent; parent = parent.parentElement) {
                parent.setAttribute('data-lms-inline-training-path', '')
                if (parent === document.body) break
            }
        }

        const frameStyle = window.getComputedStyle(currentTarget)
        const background = frameStyle.backgroundColor
        const styles = document.createElement('style')
        styles.textContent = `
            .top-navbar, .contentHeader, .footer-tzu, #back-top, .back-top,
            a:has(img[src*="/button-top-back.png"]), img[src*="/button-top-back.png"] {
                display: none !important;
            }
            html, body, main.main {
                background: ${background} !important;
                height: auto !important;
                min-height: 0 !important;
            }
            html { overflow-x: auto !important; overflow-y: hidden !important; }
            body { margin: 0 !important; padding: 0 !important; }
            main.main { margin-top: 0 !important; padding-inline: 0 !important; }
            main.main, main.main > .div-center {
                box-sizing: border-box !important;
                width: 100% !important;
                min-width: 0 !important;
                max-width: none !important;
                margin-inline: 0 !important;
            }
            main.main, main.main > .div-center {
                margin-block: 0 !important;
                padding-block: 0 !important;
            }
            main.main > .div-center {
                border: 0 !important;
                border-radius: 0 !important;
            }
            ${path === TEACHING_HISTORY_PATH ? `
                img:has(+ #downloadCourse) {
                    display: none !important;
                }
                #downloadCourse {
                    display: inline-block;
                    padding: 8px 16px;
                    background: rgb(${frameStyle.getPropertyValue('--color-main')});
                    color: #fff !important;
                    font-size: 14px;
                    font-weight: 700;
                    line-height: 20px;
                    text-decoration: none !important;
                }
                #downloadCourse:hover {
                    opacity: .9;
                }
                #downloadCourse:focus-visible {
                    outline: 2px solid #fff;
                    outline-offset: -4px;
                }
            ` : ''}
            ${!inlineTrainingForm ? `
                @font-face {
                    font-family: lms-close-icon;
                    src: url("${new URL(iconFontUrl, window.location.href).href}") format("woff2");
                }
                html:has([data-lms-modal-open]),
                body:has([data-lms-modal-open]) {
                    background: transparent !important;
                }
                body:has([data-lms-modal-open]) {
                    position: absolute !important;
                    top: var(--lms-modal-page-top, 0px);
                    left: var(--lms-modal-page-left, 0px);
                    width: var(--lms-modal-page-width, 100%) !important;
                }
                .modal[data-lms-modal-open] {
                    --lms-modal-height: calc(var(--lms-modal-frame-height, 100dvh) - 2rem);
                    position: fixed !important;
                    inset: 0 !important;
                    box-sizing: border-box !important;
                    width: 100% !important;
                    height: 100% !important;
                    max-width: none !important;
                    max-height: none !important;
                    margin: 0 !important;
                    padding: 1rem !important;
                    border: 0 !important;
                    transform: none !important;
                    background: rgb(6 31 66 / 65%) !important;
                }
                .modal[data-lms-modal-open]::backdrop {
                    background: transparent;
                    pointer-events: none;
                }
                .modal[data-lms-modal-open] .modal-dialog {
                    position: static !important;
                    transform: none !important;
                    width: 100% !important;
                    max-width: 980px !important;
                    height: var(--lms-modal-height) !important;
                    max-height: var(--lms-modal-height) !important;
                    min-height: 0 !important;
                    padding: 0 !important;
                    box-sizing: border-box;
                    display: flex;
                    align-items: center;
                    margin: 0 auto !important;
                }
                .modal[data-lms-modal-open] .modal-content {
                    width: 100%;
                    display: flex;
                    flex-direction: column;
                    box-sizing: border-box;
                    min-height: 0 !important;
                    max-height: var(--lms-modal-height) !important;
                    margin: 0 !important;
                    overflow: hidden !important;
                    background: #fff !important;
                    border: 1px solid #dce5f0 !important;
                    border-radius: 0 !important;
                    padding: 0 !important;
                    box-shadow: 0 20px 25px -5px rgb(0 0 0 / 10%), 0 8px 10px -6px rgb(0 0 0 / 10%);
                }
                .modal[data-lms-modal-open] .modal-content > form {
                    margin: 0 !important;
                    padding: 0 !important;
                    display: flex !important;
                    flex-direction: column;
                    flex: 1 1 auto;
                    min-height: 0 !important;
                    max-height: calc(var(--lms-modal-height) - 2px) !important;
                    overflow: hidden !important;
                }
                html:has([data-lms-modal-open]),
                body:has([data-lms-modal-open]),
                .modal[data-lms-modal-open] {
                    overflow: hidden !important;
                    overscroll-behavior: none;
                }
                .modal[data-lms-modal-open] :is(.modal-header, .modal-footer) {
                    position: static !important;
                    flex: 0 0 auto !important;
                }
                .modal[data-lms-modal-open] .modal-body {
                    flex: 1 1 auto !important;
                    min-height: 0 !important;
                    max-height: none !important;
                    overflow: auto !important;
                    overflow-y: scroll !important;
                    overscroll-behavior: contain;
                    scrollbar-gutter: stable;
                }
                .modal[data-lms-modal-open] .modal-body::-webkit-scrollbar {
                    width: 12px;
                }
                .modal[data-lms-modal-open] .modal-body::-webkit-scrollbar-track {
                    background: #edf2f7;
                }
                .modal[data-lms-modal-open] .modal-body::-webkit-scrollbar-thumb {
                    background: #8292a7;
                    border: 2px solid #edf2f7;
                    border-radius: 8px;
                }
                .modal[data-lms-modal-open] #course_list {
                    max-height: none !important;
                    overflow: visible !important;
                }
                .modal[data-lms-modal-open] .modal-content .modal-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 1rem;
                    margin: 0 !important;
                    padding: .75rem 1rem !important;
                    background: #f6f9fe !important;
                    border-radius: 0 !important;
                    border-bottom: 1px solid #dce5f0 !important;
                }
                .modal[data-lms-modal-open] .modal-content .modal-title {
                    margin: 0;
                    color: #093a7b;
                    font-size: 18px;
                    font-weight: 700;
                    line-height: 1.5;
                }
                .modal[data-lms-modal-open] .modal-content .modalClose {
                    position: relative !important;
                    inset: auto !important;
                    display: grid;
                    box-sizing: border-box;
                    flex: 0 0 36px !important;
                    width: 36px !important;
                    min-width: 36px !important;
                    height: 36px !important;
                    margin: 0 !important;
                    padding: 0 !important;
                    place-items: center;
                    color: #093a7b;
                    background: transparent;
                    font-size: 0 !important;
                    text-decoration: none;
                }
                .modal[data-lms-modal-open] .modal-content .modalClose::before {
                    content: '\\556c';
                    position: absolute;
                    inset: 0;
                    display: grid;
                    place-items: center;
                    font: 16px / 1 lms-close-icon;
                }
                .modal[data-lms-modal-open] .modal-content .modalClose:hover {
                    background: #e5edf8;
                }
                .modal[data-lms-modal-open] .modal-content .modalClose:focus-visible {
                    outline: 2px solid #093a7b;
                    outline-offset: -2px;
                }
                @media (min-width: 768px) {
                    .modal[data-lms-modal-open] .modal-content .modal-header {
                        padding-inline: 1.5rem !important;
                    }
                }
            ` : ''}
            [data-lms-application-container] {
                height: auto !important;
                min-height: 640px !important;
                overflow: auto !important;
            }
            [data-lms-application-window] {
                position: relative !important;
                inset: auto !important;
                margin-inline: auto !important;
            }
            body[data-lms-inline-training-path] [data-lms-inline-training-path] {
                display: block !important;
                position: static !important;
                visibility: visible !important;
                opacity: 1 !important;
                transform: none !important;
                width: 100% !important;
                max-width: none !important;
                height: auto !important;
                min-height: 0 !important;
                overflow: visible !important;
                margin: 0 !important;
                padding: 0 !important;
                border: 0 !important;
                background: none !important;
                box-shadow: none !important;
            }
            [data-lms-inline-training-form] {
                box-sizing: border-box !important;
                position: static !important;
                transform: none !important;
                width: 100% !important;
                max-width: none !important;
                margin: 0 !important;
                border: 0 !important;
                box-shadow: none !important;
            }
            [data-lms-inline-training-form] .modalClose {
                display: none !important;
            }
            [data-lms-inline-training-path] > :not(
                [data-lms-inline-training-path], [data-lms-inline-training-form], .modal.show, dialog[open], .swal-overlay--show-modal
            ) {
                display: none !important;
            }
        `
        document.head.append(styles)
        currentTarget.style.removeProperty('visibility')
        setLegacyDocument(document)
    }

    return (
        <div className="min-w-0" data-legacy-content style={modalOverlay === null ? undefined : { minHeight: modalOverlay.height }}>
            {legacyDocument === undefined && <Spinner block className="min-h-[320px]" />}
            {modalOverlay !== null && (
                <div aria-hidden="true" className="fixed inset-x-0 top-0 z-[100000] h-[var(--header-height)] bg-[#061f42]/65" />
            )}
            <iframe
                ref={frameRef}
                src={url}
                title={translateText(title)}
                onLoad={handleLoad}
                hidden={!legacyDocument}
                data-modal-overlay={modalOverlay === null ? undefined : ''}
                className={modalOverlay === null
                    ? `min-h-[320px] w-full border-0 ${backgroundClass}`
                    : 'fixed inset-x-0 top-[var(--header-height)] z-[100000] !h-[calc(100dvh-var(--header-height))] w-full border-0 bg-transparent'}
            />
            {legacyDocument === null && (
                <div role="status" data-legacy-access-error className="my-4 rounded-[8px] border border-solid border-[#ffdfe4] bg-[#fff2f4] px-4 py-8 text-center text-danger">
                    <h2 className="mb-2 text-[22px] font-bold leading-8 md:text-[24px]">
                        <I18N>權限錯誤</I18N>
                    </h2>
                    <p className="text-[16px] leading-7 md:text-[18px] md:leading-8">
                        <I18N>若認為不應出現此訊息</I18N>
                        <br />
                        <I18N>請聯絡各院教學部</I18N>
                    </p>
                </div>
            )}
        </div>
    )
}

const TrainingFormDialog = ({ onClose }) => {
    const titleId = useId()
    const dialogRef = useRef(null)
    const translateText = useTranslate()
    useBodyScrollLock(true, titleId)

    useLayoutEffect(() => {
        const dialog = dialogRef.current
        dialog.showModal()
        return () => dialog.close()
    }, [])

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[980px] overflow-hidden border border-solid border-[#dce5f0] bg-white p-0 text-default shadow-xl backdrop:bg-[#061f42]/65"
            onCancel={event => {
                event.preventDefault()
                onClose()
            }}
        >
            <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
                <header className="flex shrink-0 items-center justify-between gap-4 border-b border-solid border-[#dce5f0] bg-[#f6f9fe] px-4 py-3 md:px-6">
                    <h2 id={titleId} className="text-[18px] font-bold text-primary">
                        <I18N>填寫外訓資料</I18N>
                    </h2>
                    <button
                        type="button"
                        aria-label={translateText('關閉')}
                        className="flex size-9 shrink-0 items-center justify-center text-primary hover:bg-[#e5edf8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
                        onClick={onClose}
                    >
                        <i className="icon icon-close" aria-hidden="true" />
                    </button>
                </header>
                <div className="min-h-0 overflow-y-auto overscroll-contain">
                    <LegacyContent path={TRAINING_FORM_PATH} title="填寫外訓資料" onClose={onClose} />
                </div>
            </div>
        </dialog>
    )
}

const ExternalTrainingList = () => {
    const [searchParams, setSearchParams] = useSearchParams()
    const [revision, setRevision] = useState(0)
    const formOpen = searchParams.get('addOuter') === '1'
    const closeForm = useCallback(() => {
        setSearchParams(previous => {
            const next = new URLSearchParams(previous)
            next.delete('addOuter')
            return next
        }, { replace: true })
        setRevision(previous => previous + 1)
    }, [setSearchParams])

    return (
        <LegacyPage>
            <div className="mb-3 flex justify-end">
                <button
                    type="button"
                    aria-haspopup="dialog"
                    className="bg-main px-4 p-2 text-[14px] font-bold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white"
                    onClick={() => {
                        const next = new URLSearchParams(searchParams)
                        next.set('addOuter', '1')
                        setSearchParams(next, { replace: true })
                    }}
                >
                    <I18N>填寫外訓資料</I18N>
                </button>
            </div>
            <LegacyContent key={revision} path="training/" title="外訓資料" />
            {formOpen && <TrainingFormDialog onClose={closeForm} />}
        </LegacyPage>
    )
}

const MaterialLibrary = () => (
    <LegacyPage>
        <LegacyContent
            basePath={MATERIAL_LIBRARY_BASE_PATH}
            path="index.php?type=ppts"
            title="素材圖庫"
            backgroundClass="bg-[#f5f5f5]"
        />
    </LegacyPage>
)

const createPage = ({ group, icon, section, title, Content, legacyPath }) => ({
    breadcrumbs: [
        { title: section },
        ...(group ? [{ title: group }] : []),
        ...(title === section ? [] : [{ title }])
    ],
    icon,
    title,
    Content,
    legacyPath
})

const MENU_PAGES = {
    '/learning-service': {
        default: createPage({
            section: '學習服務',
            title: '學習服務',
            icon: 'doc'
        }),
        'external-training-data': createPage({
            section: '學習服務',
            group: '外訓計畫',
            title: '外訓資料',
            icon: 'doc',
            Content: ExternalTrainingList
        })
    },
    '/edu-service': {
        default: createPage({
            section: '教學服務',
            title: '教學服務',
            icon: 'pencil'
        }),
        'program-planning': createPage({
            section: '教學服務',
            group: '課程管理',
            title: '學程規劃',
            icon: 'pencil',
            legacyPath: PROGRAM_PLANNING_PATH
        }),
        'course-opening': createPage({
            section: '教學服務',
            group: '課程管理',
            title: '開課',
            icon: 'pencil'
        }),
        'teaching-history': createPage({
            section: '教學服務',
            group: '課程管理',
            title: '教學歷程',
            icon: 'pencil',
            legacyPath: TEACHING_HISTORY_PATH
        }),
        'cfd-teacher-review': createPage({
            section: '教學服務',
            group: '課程管理',
            title: 'CFD教師評核',
            icon: 'pencil',
            legacyPath: 'teacher_judge/'
        }),
        'digital-course-application': createPage({
            section: '教學服務',
            group: '申請服務',
            title: '數位課程申請',
            icon: 'pencil',
            legacyPath: APPLICATION_PATH
        }),
        'colleague-teaching-reward-review': createPage({
            section: '教學服務',
            group: '申請服務',
            title: '同仁教學獎勵審核 - 大林',
            icon: 'gift',
            legacyPath: APPLICATION_PATH
        }),
        'equipment-reservation': createPage({
            section: '教學服務',
            group: '申請服務',
            title: '設備預借 - 大林',
            icon: 'calendar'
        }),
        'teaching-resource-application': createPage({
            section: '教學服務',
            group: '申請服務',
            title: '教學資源申請 - 大林',
            icon: 'doc'
        }),
        'teacher-appointment-application': createPage({
            section: '教學服務',
            group: '申請服務',
            title: '教師聘任申請',
            icon: 'avatar',
            legacyPath: 'cfd_hire/'
        })
    },
    '/other-platforms': {
        'material-library': createPage({
            section: '其他平台',
            title: '素材圖庫',
            icon: 'grid',
            Content: MaterialLibrary
        })
    },
    '/edu-service-country': {
        default: createPage({
            section: '知識管理',
            title: '知識管理',
            icon: 'bulb'
        }),
        'new-management-reports': createPage({
            section: '管理服務',
            group: '主管報表',
            title: '新總管理報表',
            icon: 'category',
            legacyPath: MANAGEMENT_REPORTS_PATH
        }),
        'attendance-inquiry': createPage({
            section: '管理服務',
            group: '主管報表',
            title: '簽報退查詢',
            icon: 'square-clock',
            legacyPath: 'lmsmgt2/'
        }),
        permissions: createPage({
            section: '管理服務',
            group: '管理功能',
            title: '權限設定',
            icon: 'lock',
            legacyPath: PERMISSIONS_PATH
        }),
        'other-reports': createPage({
            section: '管理服務',
            group: '管理功能',
            title: '其他報表',
            icon: 'list',
            legacyPath: 'management/'
        }),
        announcements: createPage({
            section: '管理服務',
            group: '管理功能',
            title: '公告管理',
            icon: 'speaker',
            legacyPath: 'announcement/'
        }),
        'teaching-rewards': createPage({
            section: '管理服務',
            group: '管理功能',
            title: '教學獎勵管理',
            icon: 'gift',
            legacyPath: 'apply/bonus/'
        })
    }
}

const Page = () => {
    const { hash, pathname, search, state } = useLocation()
    const { pageId } = useParams()
    const locale = useLocale()
    const { sessionStatus } = useContext(LoginContext)
    const [, group] = stripLocalePrefix(pathname).split('/')
    if (group === 'tree') {
        const destination = pathname.replace(/\/tree(?=\/|$)/, '/learning-service')
        return <Navigate to={{ pathname: destination, search, hash }} replace state={state} />
    }

    const pageGroup = MENU_PAGES[`/${group}`]
    const isKnownPage = id => id !== 'default' && Object.hasOwn(pageGroup, id)
    const legacyPage = hash.slice(1)

    if (group === 'learning-service' && (pageId || legacyPage) === 'external-training-form') {
        const params = new URLSearchParams(search)
        params.set('addOuter', '1')
        return <Navigate to={localizedHref(`${TRAINING_LIST_ROUTE}?${params}`, locale)} replace state={state} />
    }

    if (!pageId && isKnownPage(legacyPage)) {
        return <Navigate to={{ pathname: `${pathname.replace(/\/+$/, '')}/${legacyPage}`, search }} replace state={state} />
    }
    if (pageId && !isKnownPage(pageId)) {
        return <Navigate to={localizedHref('/404', locale)} replace />
    }

    const { breadcrumbs, icon, title, Content, legacyPath } = pageId ? pageGroup[pageId] : pageGroup.default
    const content = legacyPath
        ? (
            <LegacyPage>
                <LegacyContent key={pageId} path={legacyPath} title={title} />
            </LegacyPage>
        )
        : Content && <Content />

    return (
        <div className={`min-h-[calc(100dvh-48px)] pt-[var(--header-height)] ${group === 'other-platforms' ? 'bg-[#f5f5f5]' : ''}`}>
            <Seo title={title} />
            <TitleBlk title={title} icon={icon} breadcrumbs={breadcrumbs} />
            {content && (sessionStatus === 'checking'
                ? <Spinner block className="min-h-[320px]" />
                : content)}
        </div>
    )
}

export default React.memo(Page)
