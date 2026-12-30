import { useEffect, useState } from 'react'
import { adaptAcademicVideos } from 'adapters/speechAdapter'
import { apiClient } from 'lib/apiClient'

const useAcademicVideos = () => {
    const [result, setResult] = useState({ videos: [], status: 'loading' })

    useEffect(() => {
        const controller = new AbortController()
        const loadVideos = async () => {
            try {
                const entries = await apiClient('/speech/sp.json', { signal: controller.signal })
                if (!Array.isArray(entries)) throw new Error('Invalid academic video data')
                if (!controller.signal.aborted) {
                    setResult({ videos: adaptAcademicVideos(entries), status: 'success' })
                }
            } catch {
                if (!controller.signal.aborted) setResult({ videos: [], status: 'error' })
            }
        }

        loadVideos()
        return () => controller.abort()
    }, [])

    return result
}

export default useAcademicVideos
