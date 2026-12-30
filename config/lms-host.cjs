const lmsUrl = new URL('http://10.2.10.236:8064')
const LMS_ORIGIN = lmsUrl.origin

// The device and AFMS services run on the same host's default port.
lmsUrl.port = ''

module.exports = {
    LMS_ORIGIN,
    LMS_DEFAULT_PORT_ORIGIN: lmsUrl.origin,
    LMS_API_PATH: '/tzuchi/api',
    LMS_DEV_API_PATH: '/tzuchi-api'
}
