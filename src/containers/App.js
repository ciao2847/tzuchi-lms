import React, { useEffect } from 'react'
import { BrowserRouter as Router } from 'react-router-dom'
import Routes from 'Routes'
import PasswordReminder from 'components/PasswordReminder'
// BrowserRouter needs a pathname even when assets use an absolute URL.
const routerBasePath = new URL(process.env.BASE_PATH, window.location.origin).pathname

const App = () => {
	useEffect(() => {
		if (!window.isSecureContext || !('serviceWorker' in navigator)) return
		const scope = new URL(routerBasePath.replace(/\/?$/, '/'), window.location.origin).href
		const scriptUrl = new URL('service-worker.js', scope).href
		navigator.serviceWorker.getRegistration(scope).then(registration => {
			if (registration?.scope !== scope) return
			const workers = [registration.active, registration.waiting, registration.installing].filter(Boolean)
			if (workers.length && workers.every(worker => worker.scriptURL === scriptUrl)) {
				return registration.unregister()
			}
		}).catch(() => {})
	}, [])

	return (
		<Router basename={routerBasePath}>
			<Routes />
			<PasswordReminder />
		</Router>
	)
}

export default React.memo(App)
