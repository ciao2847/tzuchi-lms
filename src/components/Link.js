import React from 'react'
import { Link, useHref, useSearchParams } from 'react-router-dom'
import useLocale, { localizedHref } from 'hooks/useLocale'
const LinkComp = ({ children, href, ...props }) => {
	const [search] = useSearchParams()
	const isEmbed = search.get('embed') === '1'
	const destination = localizedHref(href, useLocale())
	const isInternal = typeof destination === 'string' && destination.startsWith('/') && !destination.startsWith('//')
	const internalHref = useHref(isInternal ? destination : '/')

	return isEmbed ? (
		<a href={isInternal ? internalHref : destination} {...props}>
			{children}
		</a>
	) : (
		<Link to={destination} {...props}>
			{children}
		</Link>
	)
}

export default React.memo(LinkComp)
