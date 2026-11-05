module.exports = {
  // Relative paths: works when opening index.html directly (file://) and on any static host.
  publicPath: './',
  lintOnSave: false,
  productionSourceMap: false,
  // Lets webpack 4 build on Node 17+ without NODE_OPTIONS=--openssl-legacy-provider
  configureWebpack: { output: { hashFunction: 'sha256' }, performance: { hints: false } }
};
