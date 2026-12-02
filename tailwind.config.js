const color = name => `rgb(var(--color-${name}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ['./src/**/*.{js,jsx,ts,tsx}'],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: color('primary'),
                    light: color('primary-light'),
                    dark: color('primary-dark')
                },
                secondary: color('secondary'),
                accent: color('accent'),
                main: color('main'),
                success: color('success'),
                info: color('info'),
                warning: color('warning'),
                danger: color('danger'),
                light: color('light'),
                dark: color('dark'),
                default: color('default'),
                content: color('content'),
                'blue-light': color('blue-light'),
                blue: color('blue')
            },
            dropShadow: {
                DEFAULT: '0 0 4px rgba(0, 0, 0, 0.25)'
            },
            borderRadius: { DEFAULT: '8px' },
            screens: {
                xl: '1200px',
                '2xl': '1400px',
                xxl: '1600px'
            },
            rotate: { 1: '20deg' }
        }
    }
}
