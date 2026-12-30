import React from 'react'

const IconRow = ({
    as: Row = 'div',
    icon,
    children,
    className = 'gap-2 text-[11px] leading-[17px] text-default md:text-[12px] xl:text-[14px] xl:leading-5',
    singleLine = false,
    title
}) => (
    <Row className={`flex min-w-0 items-start ${className}`}>
        <span className="flex h-[1lh] w-3 shrink-0 items-center justify-center" aria-hidden="true">
            <i className={`icon icon-${icon} text-[11px] text-blue-light`} />
        </span>
        <span className="min-w-0 break-words" data-single-line={singleLine || undefined} title={title}>
            {children}
        </span>
    </Row>
)

export default IconRow
