import autoprefixer from 'autoprefixer'
import CopyWebpackPlugin from 'copy-webpack-plugin'
import HtmlWebpackPlugin from 'html-webpack-plugin'
import { LMS_ORIGIN } from './lms-host.cjs'
import MiniCssExtractPlugin from 'mini-css-extract-plugin'
import tailwindcss from 'tailwindcss'
import IconfontPlugin from './iconfont-plugin.cjs'
import paths from './paths.babel'
import textScale from './text-scale.cjs'

const isDev = process.env.NODE_ENV === 'development'
require('dotenv').config({
    path: `./.env.${process.env.NODE_ENV}`
})
const webUrl = new URL(`${process.env.BASE_PATH}/`, LMS_ORIGIN)
export default {
    resolve: {
        modules: [paths.src, 'node_modules'],
        extensions: ['.js', '.jsx']
    },
    entry: [paths.src + '/index.js'],
    output: {
        filename: '[name]-[contenthash].js',
        chunkFilename: '[name]-[chunkhash].js',
        publicPath: `${process.env.BASE_PATH}/`
    },
    plugins: [
        new CopyWebpackPlugin({
            patterns: [
                {
                    from: paths.public + '/.htaccess',
                    to: '.htaccess',
                    toType: 'file'
                },
                ...(!isDev ? [{
                    from: paths.public + '/api',
                    to: 'api'
                }] : []),
                {
                    from: paths.public + '/images',
                    to: 'images',
                    globOptions: {
                        ignore: ['*.DS_Store']
                    },
                    noErrorOnMissing: true
                },
                {
                    from: paths.public + '/videos',
                    to: 'videos',
                    globOptions: {
                        ignore: ['*.DS_Store']
                    },
                    noErrorOnMissing: true
                },
                {
                    from: paths.public + '/files',
                    to: 'files',
                    globOptions: {
                        ignore: ['*.DS_Store']
                    },
                    noErrorOnMissing: true
                },
                {
                    from: paths.public + '/vendors',
                    to: 'vendors',
                    globOptions: {
                        ignore: ['*.DS_Store']
                    },
                    noErrorOnMissing: true
                },
            ]
        }),
        new HtmlWebpackPlugin({
            locale: 'zh-tw',
            title: process.env.WEB_TITLE,
            description: process.env.WEB_DESCRIPTION,
            site_name: process.env.OG_SITE_NAME,
            og_url: webUrl.href,
            og_image: new URL('images/global/social-share.jpg', webUrl).href,
            template: paths.public + '/index.html',
            filename: 'index.html'
        }),
        isDev && new IconfontPlugin({
            fontName: 'iconfont',
            cssPrefix: 'iconfont',
            svgs: paths.styles + '/svg/*.svg',
            template: paths.styles + '/template.hbs',
            fontsOutput: paths.styles + '/fonts/',
            cssOutput: paths.styles + '/_iconfont.scss',
            htmlOutput: false,
            jsOutput: false
        })
    ].filter(Boolean),

    module: {
        rules: [
            {
                test: /\.jsx?$/,
                exclude: /node_modules/,
                use: [
                    {
                        loader: 'babel-loader',
                        options: {
                            plugins: [
                                isDev && require.resolve('react-refresh/babel')
                            ].filter(Boolean)
                        }
                    }
                ]
            },
            {
                test: /\.(js|jsx)$/,
                exclude: /node_modules/,
                use: {
                    loader: 'babel-loader',
                    options: {
                        cacheDirectory: true,
                        sourceMap: isDev
                    }
                }
            },
            {
                test: /^(?!.*tailwind).*\.(css|scss|sass)$/,
                use: [
                    MiniCssExtractPlugin.loader,
                    {
                        loader: 'css-loader',
                        options: {
                            sourceMap: isDev
                        }
                    },
                    {
                        loader: 'postcss-loader',
                        options: {
                            postcssOptions: { config: false, plugins: [textScale] }
                        }
                    },
                    {
                        loader: 'sass-loader',
                        options: {
                            api: 'modern',
                            sassOptions: {
                                silenceDeprecations: [
                                    'import',
                                    'global-builtin',
                                    'legacy-js-api',
                                    'slash-div',
                                    'color-functions'
                                ]
                            }
                        }
                    }
                ]
            },
            {
                test: /tailwind\.css$/,
                use: [
                    MiniCssExtractPlugin.loader,
                    'css-loader',
                    //'sass-loader',
                    {
                        loader: 'postcss-loader', // postcss loader needed for tailwindcss
                        options: {
                            postcssOptions: {
                                ident: 'postcss',
                                plugins: [tailwindcss, autoprefixer, textScale]
                            }
                        }
                    }
                ]
            },
            {
                test: /\.(?:ico|gif|png|jpg|jpeg|svg)$/i,
                type: 'asset/resource',
                generator: {
                    filename: 'images/css/[contenthash][ext][query]'
                }
            },

            {
                test: /\.(woff(2)?|eot|ttf|otf|)$/,
                type: 'asset/resource',
                generator: {
                    filename: 'fonts/[contenthash][ext][query]'
                }
            }
        ]
    }
}
