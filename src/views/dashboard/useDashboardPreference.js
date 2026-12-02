import { useState } from 'react'

const isString = value => typeof value === 'string'

export default function useDashboardPreference(owner, field, fallback, validate = isString) {
    const key = owner == null || owner === '' ? null
        : `tzuchi-lms:dashboard:${encodeURIComponent(owner)}:${field}`

    const read = () => {
        if (!key) return fallback
        try {
            const value = JSON.parse(window.localStorage.getItem(key))
            return validate(value) ? value : fallback
        } catch {
            return fallback
        }
    }

    const [entry, setEntry] = useState(() => ({ key, value: read() }))
    const value = entry.key === key ? entry.value : read()

    const update = next => {
        if (!validate(next) || next === value) return
        setEntry({ key, value: next })
        if (!key) return
        try {
            window.localStorage.setItem(key, JSON.stringify(next))
        } catch {
            // Keep the selection in this view when storage is unavailable.
        }
    }

    return [value, update]
}
