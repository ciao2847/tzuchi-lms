// Lets the test scripts load project modules the way webpack does: bare imports
// made from src/ resolve against src/ first, and those files go through Babel.
// Mocks passed to a script's own loader still take precedence.
const fs = require('node:fs')
const path = require('node:path')
const Module = require('node:module')

const src = path.resolve(__dirname, '../src')
const isInSrc = file => Boolean(file) && file.startsWith(src + path.sep)

require('@babel/register')({ only: [isInSrc], cache: false })

const resolveFilename = Module._resolveFilename
Module._resolveFilename = function (request, parent, ...rest) {
    if (isInSrc(parent?.filename) && !/^(\.|node:)/.test(request) && !path.isAbsolute(request)) {
        const base = path.join(src, request)
        const match = [base, `${base}.js`, path.join(base, 'index.js')]
            .find(file => fs.statSync(file, { throwIfNoEntry: false })?.isFile())
        if (match) return match
    }
    return resolveFilename.call(this, request, parent, ...rest)
}

// Asset imports only need a usable URL.
require.extensions['.woff2'] = (mod, file) => { mod.exports = file }

// Stands in for components/I18N without a router: real translate(), fixed zh-tw.
const { translate } = require(path.join(src, 'components/I18N.js'))
const toChinese = (text, params, id) => translate(text, 'zh-tw', params, id)
const i18n = ({ id, children, params }) => toChinese(children, params, id) ?? null

module.exports = { i18n: Object.assign(i18n, { translate, useTranslate: () => toChinese }) }
