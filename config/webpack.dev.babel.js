import ReactRefreshWebpackPlugin from '@pmmmwh/react-refresh-webpack-plugin'
import DotEnv from 'dotenv-webpack'
import MiniCssExtractPlugin from 'mini-css-extract-plugin'
import webpack from 'webpack'
import { merge } from 'webpack-merge'
import { LMS_API_PATH, LMS_DEV_API_PATH, LMS_ORIGIN } from './lms-host.cjs'
import common from './webpack.common.babel.js'
require('dotenv').config({
    path: `./.env.${process.env.NODE_ENV}`
})
const basePath = new URL(process.env.BASE_PATH, 'http://localhost:3000')
    .pathname.replace(/\/$/, '')

export default merge(common, {
    mode: 'development',
    devtool: 'inline-source-map',
    module: {
        rules: [
            {
                test: /\.[js]sx?$/,
                exclude: /node_modules/,
                use: [
                    {
                        loader: require.resolve('babel-loader'),
                        options: {
                            plugins: [
                                require.resolve('react-refresh/babel')
                            ].filter(Boolean)
                        }
                    }
                ]
            }
        ]
    },
    plugins: [
        new DotEnv({
            path: './.env.development'
        }),
        new MiniCssExtractPlugin({
            filename: '[name].css',
            chunkFilename: '[id].css'
        }),
        new ReactRefreshWebpackPlugin(),
        new webpack.HotModuleReplacementPlugin()
    ],
    devServer: {
        static: false,
        hot: true,
        port: 3000,
        host: '0.0.0.0',
        open: [`http://localhost:3000${basePath}/`],
        /* server: {
            type: 'https'
        }, */
        headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': '*'
        },
        historyApiFallback: {
            rewrites: [
                {
                    from: new RegExp(`^${basePath}(?:/|$)`),
                    to: `${basePath}/index.html`
                }
            ]
        },

        proxy: [
            {
                context: [
                    '/tzuchi/edurd/cfd_hire/',
                    '/tzuchi/edurd/training/',
                    '/tzuchi/edurd/program_manage/',
                    '/tzuchi/edurd/teach_history/',
                    '/tzuchi/edurd/teacher_judge/',
                    '/tzuchi/edurd/extjs/',
                    '/tzuchi/edurd/reports/',
                    '/tzuchi/edurd/lmsmgt2/',
                    '/tzuchi/edurd/management/',
                    '/tzuchi/edurd/announcement/',
                    '/tzuchi/edurd/apply/bonus/',
                    '/tzuchi/lmsresource/',
                    '/tzuchi/ajax/',
                    '/tzuchi/index/login.php',
                    '/tzuchi/index/login_check.php'
                ],
                target: LMS_ORIGIN,
                changeOrigin: true,
                autoRewrite: true
            },
            {
                context: ['/tzuchi/sdm.json', '/speech/sp.json'],
                target: LMS_ORIGIN,
                changeOrigin: true
            },
            {
                context: [LMS_DEV_API_PATH],
                target: LMS_ORIGIN,
                pathRewrite: { [`^${LMS_DEV_API_PATH}`]: LMS_API_PATH },
                cookieDomainRewrite: '',
                cookiePathRewrite: '/',
                changeOrigin: true
            }
        ]
    }
})
