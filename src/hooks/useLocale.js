import { createPath, parsePath, useLocation, useNavigate } from 'react-router-dom'

export const SUPPORTED_LOCALES = ['zh-tw', 'en']
const DEFAULT_LOCALE = 'zh-tw'

const getPathLocale = pathname => {
	const locale = pathname.split('/')[1]?.toLowerCase()
	return SUPPORTED_LOCALES.includes(locale) ? locale : undefined
}

export const stripLocalePrefix = pathname => {
	const locale = getPathLocale(pathname)
	return locale ? pathname.slice(locale.length + 1) || '/' : pathname
}

const useLocale = () => {
	const { pathname, search } = useLocation()
	const requested = new URLSearchParams(search).get('lang')
	return getPathLocale(pathname) || (SUPPORTED_LOCALES.includes(requested) ? requested : DEFAULT_LOCALE)
}

export const localizedHref = (href, locale) => {
	if (!SUPPORTED_LOCALES.includes(locale) || typeof href !== 'string' || !href.startsWith('/') || href.startsWith('//')) return href
	const { pathname, search, hash } = parsePath(href)
	const path = stripLocalePrefix(pathname)
	const params = new URLSearchParams(search)
	const hasLegacyLocale = params.has('lang')
	params.delete('lang')
	return createPath({
		pathname: `/${locale}${path === '/' ? '' : path}`,
		search: hasLegacyLocale ? params.toString() : search,
		hash
	})
}

export const useLocalizedNavigate = () => {
	const navigate = useNavigate()
	const locale = useLocale()
	return (href, options) => navigate(localizedHref(href, locale), options)
}

export default useLocale
