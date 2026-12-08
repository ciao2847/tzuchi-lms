const { randomUUID } = require('node:crypto')
const fs = require('node:fs/promises')
const path = require('node:path')
const { byGlobby } = require('webpack-iconfont-plugin-nodejs/src/generate')

async function writeIfChanged(filename, contents) {
    const next = Buffer.from(contents)
    const previous = await fs.readFile(filename).catch(error => {
        if (error.code !== 'ENOENT') throw error
        return null
    })
    if (previous?.equals(next)) return

    const temporary = `${filename}.${randomUUID()}.tmp`
    await fs.mkdir(path.dirname(filename), { recursive: true })
    try {
        await fs.writeFile(temporary, next)
        await fs.rename(temporary, filename)
    } finally {
        await fs.rm(temporary, { force: true })
    }
}

class IconfontPlugin {
    constructor(options) {
        this.options = options
    }

    apply(compiler) {
        const svgDirectory = path.dirname(this.options.svgs)
        const hook = 'IconfontPlugin'
        let generated = false

        compiler.hooks.beforeCompile.tapPromise(hook, async () => {
            const changes = [...(compiler.modifiedFiles || []), ...(compiler.removedFiles || [])]
            const svgChanged = changes.some(filename =>
                filename === svgDirectory || (path.dirname(filename) === svgDirectory && filename.endsWith('.svg')))
            if (generated && !svgChanged) return

            const result = await byGlobby(this.options)
            if (!result?.css) throw new Error('Icon font generation did not produce a stylesheet.')

            const { formats, fontsOutput, fontName, cssOutput } = result.options
            await Promise.all(formats.map(format =>
                writeIfChanged(path.join(fontsOutput, `${fontName}.${format}`), result[format])))
            await writeIfChanged(cssOutput, result.css)
            generated = true
        })

        compiler.hooks.afterCompile.tap(hook, compilation => {
            compilation.contextDependencies.add(svgDirectory)
        })
    }
}

module.exports = IconfontPlugin
