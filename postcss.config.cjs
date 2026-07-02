/**
 * 用户端 H5 使用 vw 适配。
 * postcss-px-to-viewport@1.1.1 仅支持 exclude，不支持 include。
 * 管理端相关文件必须全部排除，否则 240px 会变成 64vw 导致侧栏占满屏幕。
 */
module.exports = {
  plugins: {
    'postcss-px-to-viewport': {
      viewportWidth: 375,
      unitPrecision: 5,
      viewportUnit: 'vw',
      selectorBlackList: ['.ignore-vw', '.el-', '.admin-'],
      minPixelValue: 1,
      mediaQuery: false,
      exclude: [
        /node_modules/,
        /src[\\/]styles[\\/]admin/,
        /src[\\/]layouts[\\/]AdminLayout/,
        /src[\\/]views[\\/]admin/,
        /src[\\/]components[\\/]admin/,
        /src[\\/]components[\\/]charts/
      ]
    }
  }
}
