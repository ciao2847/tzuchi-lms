import useLocale from 'hooks/useLocale'
import React from 'react'
import TRANSLATE_MAP from 'locales/translate.json'

const ZH_CN_STR = ''
const ZH_TW_STR = ''
let data = { ...TRANSLATE_MAP }

export const extend = (map) => {
	const entries = Object.entries(map).map(([key, entry]) => [
		key,
		{ ...data[key], ...entry }
	])
	data = { ...data, ...Object.fromEntries(entries) }
}
export const simplized = (cc) => {
	if (!cc || typeof cc !== 'string') {
		return ''
	}
	let str = ''
	const ss = ZH_CN_STR
	const tt = ZH_TW_STR
	const len = cc.length
	for (let i = 0; i < len; i++) {
		if (cc.charCodeAt(i) > 10000 && tt.indexOf(cc.charAt(i)) != -1)
			str += ss.charAt(tt.indexOf(cc.charAt(i)))
		else str += cc.charAt(i)
	}
	return str
}
export const translate = (str, lang, params, id) => {
	let result =
		lang === 'zh-tw' || lang === 'zh-cn'
			? str
			: data[id || str]?.[lang] || str
	if (params) {
		params.forEach((p, i) => {
			result = result.replace(`{${i}}`, () => translate(p, lang))
		})
	}
	if (lang === 'zh-cn') {
		result = simplized(result)
	}
	return result
}
export const useTranslate = () => {
	const lang = useLocale()
	return (str, params, id) => translate(str, lang, params, id)
}
const I18N = ({ id, children, params }) => {
	const lang = useLocale()
	return <>{translate(children, lang, params, id)}</>
}

export default React.memo(I18N)
