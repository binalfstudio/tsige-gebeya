// Production bootstrapper for compiled TypeScript output with tsconfig path aliases.
const path = require('path')
const Module = require('module')

const distRoot = path.join(__dirname, 'dist')
const apiSrcDist = path.join(distRoot, 'apps', 'api', 'src')
const pkgDist = {
  '@ethiopian-marketplace/types': path.join(distRoot, 'packages', 'types', 'src', 'index.js'),
  '@ethiopian-marketplace/validation': path.join(distRoot, 'packages', 'validation', 'src', 'index.js'),
}

const originalResolveFilename = Module._resolveFilename
Module._resolveFilename = function resolveWithAliases(request, parent, isMain, options) {
  if (request.startsWith('@/')) {
    const mapped = path.join(apiSrcDist, request.slice(2))
    return originalResolveFilename.call(this, mapped, parent, isMain, options)
  }
  if (pkgDist[request]) {
    return originalResolveFilename.call(this, pkgDist[request], parent, isMain, options)
  }
  return originalResolveFilename.call(this, request, parent, isMain, options)
}

require(path.join(apiSrcDist, 'server.js'))
