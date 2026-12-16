import AutoSwitchLink from 'components/AutoSwitchLink'
import React, { useContext, useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import I18N, { useTranslate } from 'components/I18N'
import TitleBlk from 'components/TitleBlk'
import Seo from 'components/Seo'
import { cancelCourseRegistration, getCourseInfo } from 'api/courseInfo'
import { DashboardContext } from 'contexts/DashboardProvider'
import { LoginContext } from 'contexts/LoginProvider'
import Spinner from 'components/Spinner'
import DashboardStatus from 'components/DashboardStatus'
import CourseHtml, { hasCourseHtmlText, resolveCourseAsset } from 'components/CourseHtml'
import { CourseRegistrationDialog } from 'views/course-registration'
import { getRegistrationDeadline } from 'lib/courseRegistration'

const DetailBlock = ({ title, children, className = '' }) => (
    <section
        className={`${className} border-b border-solid border-[#e7edf5] py-3.5 md:py-4`}
    >
        <h2 className="mb-1.5 text-[12px] font-bold leading-5 text-blue-light md:text-[13px] xl:text-[15px] xl:leading-6">
            <I18N>{title}</I18N>
        </h2>
        {children}
    </section>
)

const courseInfoValue = value => {
    const text = String(value ?? '').trim()
    return /^[-–—]+$/.test(text) ? '' : text
}

const textItems = items => Array.isArray(items) ? items.map(courseInfoValue).filter(Boolean) : []

const CourseInfoItem = ({ icon, title, children }) => (
    <div className="flex items-start gap-3">
        <i
            className={`icon icon-${icon} mt-0.5 text-[18px] text-blue-light`}
            aria-hidden="true"
        />
        <div className="min-w-0">
            <h3 className="text-[12px] font-bold leading-5 text-blue-light md:text-[13px] xl:text-[15px] xl:leading-6">
                <I18N>{title}</I18N>
            </h3>
            <div className="mt-0.5 break-words text-[12px] font-semibold leading-5 text-default md:text-[13px] xl:text-[15px] xl:leading-6">
                {children}
            </div>
        </div>
    </div>
)

const registrationActionClass = 'inline-flex w-full items-center justify-center rounded-[6px] px-6 text-[14px] font-bold md:text-[15px] xl:text-[17px]'

const RegisterButton = ({ className = '', href, label, onClick, registered }) => {
    const buttonClass = `${className} ${registrationActionClass} h-11 md:h-12 ${registered ? 'cursor-not-allowed bg-gray-200 text-gray-500' : 'bg-main text-white transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'}`

    return href ? (
        <AutoSwitchLink
            href={href}
            isLinkOut
            rel="noopener noreferrer"
            className={buttonClass}
            aria-label={`${label}（另開視窗）`}
        >
            <I18N>{label}</I18N>
        </AutoSwitchLink>
    ) : (
        <button type="button" disabled={!onClick} onClick={onClick} className={buttonClass}>
            <I18N>{label}</I18N>
        </button>
    )
}

const RegistrationSummary = ({ family, suit, className }) => (
    <>
        {family && <p className={className}>{family}</p>}
        {suit && <p className={className}>{suit}</p>}
    </>
)

export const RegistrationDetail = ({ course, userkey, confirmedRegistration, onRegistered, onCancelled, onSessionExpired }) => {
    const translateText = useTranslate()
    const fixedRegisterBarRef = useRef(null)
    const cancellationRef = useRef(null)
    const [registrationOpen, setRegistrationOpen] = useState(false)
    const [cancelling, setCancelling] = useState(false)
    const [expiredDeadline, setExpiredDeadline] = useState(null)
    useEffect(() => () => cancellationRef.current?.abort(), [course.id, userkey])
    const {
        moodle_courseid: moodleCourseId, coursename: title, category, program, teacher, student, length,
        startdate, starthh, startmm, enddate, endhh, endmm, classroom,
        completion, contacter, signUpCheck, registerdate, outline, introduction, purpose, ps,
        year, type, limit
    } = course
    const attribute = textItems(Object.values(category || {}).filter(item => typeof item === 'string'))
    const programs = (Array.isArray(program) ? program : []).filter(Boolean).map(({ id, program: programTitle, name, credit }) => ({
        id,
        name: [courseInfoValue(programTitle), courseInfoValue(name)].filter(Boolean).join(' / '),
        credit: courseInfoValue(credit)
    })).filter(({ name, credit }) => name || credit)
    const teachers = (Array.isArray(teacher) ? teacher : []).filter(Boolean).map(({ id, name, company, jobname }) => ({
        id,
        name: courseInfoValue(name),
        affiliation: [courseInfoValue(company), courseInfoValue(jobname)].filter(Boolean).join(' / ')
    })).filter(({ name, affiliation }) => name || affiliation)
    const audiences = textItems(student)
    const duration = courseInfoValue(length)
    const time = (value, hh, mm) => {
        const date = courseInfoValue(value)
        if (!date || date === '0000-00-00') return ''
        return hh != null && mm != null ? `${date} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}` : date
    }
    const date = [time(startdate, starthh, startmm), time(enddate, endhh, endmm)].filter(Boolean).join(' ～ ')
    const rule = textItems(completion).join('、')
    const contact = courseInfoValue(contacter)
    const descriptions = [
        ['課程大綱', outline],
        ['課程簡介', introduction],
        ['課程目的', purpose],
        ['備註', ps]
    ].filter(([, html]) => hasCourseHtmlText(html))
    const check = signUpCheck || {}
    const registered = confirmedRegistration || check.typeMes?.registered === true
    const currentRegistrations = courseInfoValue(check.typeMes?.currentRegistrations)
    const maxRegistrations = courseInfoValue(check.typeMes?.maxRegistrations ?? limit)
    const registrationCount = [currentRegistrations, Number(maxRegistrations) > 0 ? maxRegistrations : '']
        .filter(Boolean).join(' / ')
    const courseInfo = [
        { icon: 'time', title: '課程總長', value: duration && `${duration} 分鐘` },
        { icon: 'calendar', title: '上課日期', value: date },
        { icon: 'location', title: '上課地點', value: courseInfoValue(classroom) },
        { icon: 'calendar', title: '報名截止日', value: time(registerdate) },
        {
            icon: 'doc',
            title: '報名人數',
            value: registrationCount && registrationCount +
                (registered ? translateText('（已報名）') : '') +
                (check.typeMes?.waiting === true ? translateText('（候補）') : '')
        }
    ].filter(({ value }) => value)
    const cancellationDeadline = getRegistrationDeadline(registerdate)
    const isCancellableRegistration = Boolean(onCancelled) && String(type) === '2' && registered
    const canCancel = isCancellableRegistration && expiredDeadline !== cancellationDeadline && Date.now() < cancellationDeadline
    useEffect(() => {
        if (!isCancellableRegistration || !Number.isFinite(cancellationDeadline)) return undefined
        let timer
        const scheduleDeadline = () => {
            const remaining = cancellationDeadline - Date.now()
            if (remaining <= 0) setExpiredDeadline(cancellationDeadline)
            else timer = window.setTimeout(scheduleDeadline, Math.min(remaining, 2_147_483_647))
        }
        scheduleDeadline()
        return () => window.clearTimeout(timer)
    }, [isCancellableRegistration, cancellationDeadline])
    const showRegistered = registered && check.enterCourse !== true
    const familySummary = registered && typeof check.typeMes?.familyString === 'string'
        ? check.typeMes.familyString.trim()
        : ''
    const suitSummary = registered && typeof check.typeMes?.suitString === 'string'
        ? check.typeMes.suitString.replace(/<br\s*\/?>/gi, '\n').replace(/&nbsp;/gi, '\u00a0').trim()
        : ''
    const canRegister = check.enterCourse === true || check.canRegister === true || showRegistered
    const actionLabel = check.enterCourse === true ? '進入課程' : showRegistered ? '您已報名' : '我要報名'
    const moodleUrl = typeof check.typeMes?.moodleUrl === 'string' ? check.typeMes.moodleUrl.trim() : ''
    const courseId = String(moodleCourseId ?? '').trim()
    const registerUrl = check.enterCourse === true
        ? (/^[1-9][0-9]*$/.test(courseId) ? `http://10.2.10.236:8064/tzuchi/lms2/course/view.php?id=${courseId}` : null)
        : check.canRegister === true && /^https?:\/\//i.test(moodleUrl) ? moodleUrl : null
    const registrationMessage = courseInfoValue(check.message?.regmessage) || courseInfoValue(check.message?.register)
    const registrationKind = !showRegistered && check.enterCourse !== true && check.canRegister === true
        ? check.setFamily === true && check.setSuit === true ? 'both'
            : check.setFamily === true ? 'dependents'
            : check.setSuit === true ? 'uniform'
            : String(type) === '2' ? 'standard' : null
        : null
    const registerAction = showRegistered ? { registered: true } : registrationKind
        ? { onClick: () => setRegistrationOpen(true) }
        : { href: registerUrl }
    const cancelRegistration = async () => {
        if (!canCancel || Date.now() >= cancellationDeadline || cancellationRef.current) return
        if (!window.confirm(translateText('確定要取消報名嗎？取消後，眷屬報名與制服申請資料也會一併刪除。'))) return
        if (Date.now() >= cancellationDeadline) {
            setExpiredDeadline(cancellationDeadline)
            return
        }
        const controller = new AbortController()
        cancellationRef.current = controller
        setCancelling(true)
        try {
            const { message } = await cancelCourseRegistration(course.id, controller.signal, userkey)
            if (controller.signal.aborted) return
            window.alert(translateText(message))
            onCancelled()
        } catch (error) {
            if (controller.signal.aborted) return
            if (error.status === 401) onSessionExpired?.()
            window.alert(translateText(error instanceof TypeError ? '無法連線至報名服務，請重新查看課程報名狀態。' : error.message))
        } finally {
            cancellationRef.current = null
            if (!controller.signal.aborted) setCancelling(false)
        }
    }
    const cancelButton = className => canCancel && (
        <button type="button" disabled={cancelling} aria-busy={cancelling} aria-label={cancelling ? translateText("取消報名處理中") : undefined} onClick={cancelRegistration}
            className={`${className} h-11 rounded-[6px] bg-[#e6f5ef] text-[14px] font-bold text-[#247a56] transition-opacity hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success disabled:opacity-60 md:h-12 md:text-[15px]`}>
            {cancelling ? <Spinner color="#247a56" /> : translateText("取消報名")}
        </button>
    )

    useEffect(() => {
        if (!canRegister) return undefined

        let animationFrameId
        const registerBar = fixedRegisterBarRef.current
        const resizeObserver = new ResizeObserver(() => {
            const height = registerBar.offsetHeight
            if (height > 0) registerBar.parentElement.style.setProperty('--register-bar-height', `${height}px`)
        })
        resizeObserver.observe(registerBar)

        const updateFooterOffset = () => {
            window.cancelAnimationFrame(animationFrameId)
            animationFrameId = window.requestAnimationFrame(() => {
                const footer = document.querySelector('footer')
                const registerBar = fixedRegisterBarRef.current

                if (!footer || !registerBar) return

                const { height, top } = footer.getBoundingClientRect()
                const visibleFooterHeight = Math.min(
                    height,
                    Math.max(0, window.innerHeight - top)
                )

                registerBar.style.bottom = `${visibleFooterHeight}px`
            })
        }

        updateFooterOffset()
        window.addEventListener('scroll', updateFooterOffset, {
            passive: true
        })
        window.addEventListener('resize', updateFooterOffset)

        return () => {
            resizeObserver.disconnect()
            window.cancelAnimationFrame(animationFrameId)
            window.removeEventListener('scroll', updateFooterOffset)
            window.removeEventListener('resize', updateFooterOffset)
        }
    }, [canRegister])

    return (
        <div
            className={`min-h-[calc(100dvh-48px)] pt-[var(--header-height)] ${
                canRegister ? 'pb-[var(--register-bar-height,76px)] xl:pb-0' : ''
            }`}
        >
            <TitleBlk
                title={title}
                icon="doc"
                contentWidthClassName="page-content-width-inset"
                breadcrumbs={[{ title: '快速選課', url: '/course' }]}
            />
            <section className="page-content-width-inset py-4 md:py-5 xl:py-10">
                <div className="xl:grid xl:grid-cols-[minmax(0,2fr)_360px] xl:items-start xl:gap-8">
                    <div className="min-w-0">
                        <div>
                            <span className="inline-flex h-6 items-center rounded-full bg-[#e8f2ff] px-3 text-[11px] font-bold text-secondary md:text-[12px] xl:h-7 xl:text-[14px]">
                                <I18N>
                                    {[year != null ? `${year}年度` : '', String(type) === '1' ? '數位課程' : '實體課程'].filter(Boolean).join('–')}
                                </I18N>
                            </span>
                        </div>

                        <div className="mt-1">
                            {attribute.length > 0 && <DetailBlock title={translateText("屬性")}>
                                <ol className="flex flex-wrap items-center gap-2 text-[11px] font-medium leading-5 text-default md:text-[12px] xl:text-[14px] xl:leading-6">
                                    {attribute.map((item, index) => (
                                        <React.Fragment key={item}>
                                            <li>{item}</li>
                                            {index < attribute.length - 1 && (
                                                <li aria-hidden="true">
                                                    <i className="icon icon-arrow-right h-2.5 w-2.5 text-[8px] text-[#8da1b8]" />
                                                </li>
                                            )}
                                        </React.Fragment>
                                    ))}
                                </ol>
                            </DetailBlock>}

                            {programs.length > 0 && <DetailBlock title={translateText("認列學程")}>
                                <div className="space-y-1 text-[11px] font-medium leading-5 text-default md:text-[12px] md:leading-6 xl:text-[14px] xl:leading-7">
                                    {programs.map(({ id, name, credit }) => (
                                        <p key={`${id}-${name}`}>
                                            {name}{credit && <>{name && '：'}{credit} <I18N>學分</I18N></>}
                                        </p>
                                    ))}
                                </div>
                            </DetailBlock>}

                            {teachers.length > 0 && <DetailBlock title={translateText("講師")}>
                                <div className="space-y-3">
                                    {teachers.map(({ id, name, affiliation }, index) => (
                                        <div key={`${id}-${index}`} className="min-w-0">
                                            {name && (
                                                <p className="text-[14px] font-bold leading-5 text-default md:text-[15px] xl:text-[17px] xl:leading-6">
                                                    {name}
                                                </p>
                                            )}
                                            {affiliation && (
                                                <p className="mt-0.5 text-[10px] leading-4 text-default md:text-[11px] xl:text-[13px] xl:leading-5">
                                                    {affiliation}
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </DetailBlock>}

                            {descriptions.map(([label, html]) => (
                                <DetailBlock key={label} title={translateText(label)}>
                                    <CourseHtml textClassName="text-default" html={html} resolveImageUrl={resolveCourseAsset} rich />
                                </DetailBlock>
                            ))}

                            {audiences.length > 0 && <DetailBlock
                                title={translateText("適用對象")}
                                className="border-b-0"
                            >
                                <ul className="flex flex-wrap gap-2">
                                    {audiences.map((audience, index) => (
                                            <li
                                                key={audience}
                                                className={`inline-flex h-6 items-center rounded-full px-3 text-[11px] font-bold xl:h-7 xl:text-[13px] ${
                                                    index === 0
                                                        ? 'bg-[#e9f3ff] text-secondary'
                                                        : 'bg-[#e7f5f3] text-success'
                                                }`}
                                            >
                                                {audience}
                                            </li>
                                    ))}
                                </ul>
                            </DetailBlock>}
                        </div>


                    </div>

                    <aside
                        className="mt-3 space-y-3 xl:mt-0"
                        aria-label={translateText("課程報名資訊")}
                    >
                        {courseInfo.length > 0 && (
                            <section className="space-y-5 rounded-[8px] border border-solid border-[#dfe7f1] bg-content p-4 [box-shadow:0_2px_9px_rgba(9,58,123,0.04)] md:p-5">
                                {courseInfo.map(({ icon, title, value }) => (
                                    <CourseInfoItem key={title} icon={icon} title={translateText(title)}>
                                        {value}
                                    </CourseInfoItem>
                                ))}
                            </section>
                        )}

                        {rule && <section className="rounded-[8px] border border-solid border-[#ffdfe4] bg-[#fff2f4] p-4 text-danger">
                            <h2 className="text-[12px] font-bold leading-5 md:text-[13px] xl:text-[15px] xl:leading-6">
                                <I18N>課程規範</I18N>
                            </h2>
                            <p className="mt-1 text-[11px] font-bold leading-5 md:text-[12px] xl:text-[14px] xl:leading-6">
                                {rule}
                            </p>
                        </section>}

                        {contact && <section className="flex items-center gap-3 rounded-[8px] border border-solid border-[#dfe7f1] bg-content p-4 [box-shadow:0_2px_9px_rgba(9,58,123,0.04)]">
                            <div className="min-w-0 flex-1">
                                <h2 className="text-[12px] font-bold leading-5 text-blue-light md:text-[13px] xl:text-[15px] xl:leading-6">
                                    <I18N>課程連絡人</I18N>
                                </h2>
                                <p className="mt-1 text-[12px] font-semibold leading-5 text-default md:text-[13px] xl:text-[15px] xl:leading-6">
                                    {contact}
                                </p>
                            </div>
                        </section>}

                        {(familySummary || suitSummary) && (
                            <div className="space-y-2 rounded-[8px] border border-solid border-[#dfe7f1] bg-content p-4 [box-shadow:0_2px_9px_rgba(9,58,123,0.04)] xl:hidden">
                                <RegistrationSummary family={familySummary} suit={suitSummary}
                                    className="whitespace-pre-wrap break-words text-[13px] not-italic text-default" />
                            </div>
                        )}
                        {canRegister && registrationMessage && <p role="status" className="text-[14px] text-default">{registrationMessage}</p>}
                        {canRegister ? (
                            <div className="hidden xl:block">
                                <RegisterButton {...registerAction} label={actionLabel} />
                                {cancelButton('mt-2 w-full')}
                                <RegistrationSummary family={familySummary} suit={suitSummary}
                                    className="mt-2 whitespace-pre-wrap break-words text-[14px] not-italic text-default" />
                            </div>
                        ) :
                            <p role="status" className={`${registrationActionClass} min-h-11 bg-gray-200 py-2 text-center text-gray-600 md:min-h-12`}>{registrationMessage || translateText("目前不開放報名或進入課程")}</p>}

                    </aside>


                </div>
            </section>

            {canRegister && (
                <div
                    ref={fixedRegisterBarRef}
                    className="fixed inset-x-0 bottom-0 z-40 border-t border-solid border-[#e0e8f1] bg-white/95 px-3 pb-[calc(env(safe-area-inset-bottom)+8px)] pt-2 backdrop-blur xl:hidden"
                >
                    {canCancel && showRegistered ? (
                        <div className="grid w-full grid-cols-2 items-center gap-3">
                            <span className="text-center text-[14px] font-bold text-default md:text-[15px]"><I18N>您已報名</I18N></span>
                            {cancelButton('w-full px-2')}
                        </div>
                    ) : (
                        <>
                            <RegisterButton {...registerAction} label={actionLabel} />
                            {cancelButton('mt-2 w-full')}
                        </>
                    )}
                </div>
            )}
            {registrationOpen && registrationKind && (
                <CourseRegistrationDialog kind={registrationKind} courseId={course.id} userkey={userkey} onSessionExpired={onSessionExpired}
                    onClose={registered => {
                        setRegistrationOpen(false)
                        if (registered) onRegistered?.()
                    }} />
            )}
        </div>
    )
}

const Page = () => {
    const { id } = useParams()
    const { refresh } = useContext(DashboardContext)
    const { isLogin, user, expireSession } = useContext(LoginContext)
    const [result, setResult] = useState({ status: 'loading' })
    const [confirmation, setConfirmation] = useState(null)
    const [revision, setRevision] = useState(0)
    useEffect(() => {
        if (!isLogin) return undefined
        const controller = new AbortController()
        setResult({ status: 'loading', id, owner: user.id })
        getCourseInfo(id, controller.signal, user.userkey).then(course => {
            if (!controller.signal.aborted) setResult({ status: 'success', course, id, owner: user.id })
        }).catch(error => {
            if (controller.signal.aborted) return
            if (error.status === 401) expireSession()
            setResult({ status: 'error', id, owner: user.id })
        })
        return () => controller.abort()
    }, [id, isLogin, user.id, user.userkey, expireSession, revision])
    const isCurrentResult = result.id === id && result.owner === user.id
    const course = isLogin && isCurrentResult ? result.course : null
    let content

    if (!isLogin) {
        content = <div className="pt-[var(--header-height)]"><DashboardStatus /></div>
    } else if (!isCurrentResult || result.status === 'loading') {
        content = <div className="flex flex-1 items-center justify-center pt-[var(--header-height)]"><Spinner block /></div>
    } else if (result.status === 'error') {
        content = <div role="status" className="min-h-[50vh] px-4 pt-[calc(var(--header-height)+24px)] text-default"><p><I18N>暫無資料</I18N></p></div>
    } else {
        content = <RegistrationDetail key={id} course={course} userkey={user.userkey} onSessionExpired={expireSession}
            confirmedRegistration={confirmation?.id === id && confirmation?.owner === user.id}
            onCancelled={() => {
                setConfirmation(null)
                refresh()
                setRevision(value => value + 1)
            }}
            onRegistered={() => {
                setConfirmation({ id, owner: user.id })
                refresh()
                setRevision(value => value + 1)
            }} />
    }

    return <><Seo title={course?.coursename || '報名選課'} />{content}</>
}

export default React.memo(Page)
