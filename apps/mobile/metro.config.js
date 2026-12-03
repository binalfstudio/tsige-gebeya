// Metro config for pnpm monorepo — Expo 51 + React Native 0.74
const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')

const projectRoot = __dirname
const monorepoRoot = path.resolve(projectRoot, '../..')

const config = getDefaultConfig(projectRoot)

// 1. Watch all files in the monorepo so Metro sees shared packages
config.watchFolders = [monorepoRoot]

// 2. Let Metro resolve packages from both the app's node_modules and monorepo root
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
]

// 3. Force Metro to resolve react and react-native to mobile's copy
const mobileNodeModules = path.resolve(projectRoot, 'node_modules')
const singletonPackages = [
  'react',
  'react-dom',
  'react-native',
  'expo',
  '@tanstack/react-query',
  '@tanstack/query-core',
]

config.resolver.extraNodeModules = singletonPackages.reduce((acc, pkg) => {
  acc[pkg] = path.resolve(mobileNodeModules, pkg)
  return acc
}, {})

// 5. Custom resolver to guarantee singleton resolution across pnpm symlinks
const originalResolveRequest = config.resolver.resolveRequest

config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Prevent expo-keep-awake from loading duplicate React dispatcher in development
  if (moduleName === 'expo-keep-awake') {
    const error = new Error('expo-keep-awake is disabled to prevent duplicate React hook dispatcher')
    error.code = 'MODULE_NOT_FOUND'
    throw error
  }

  for (const pkg of singletonPackages) {
    if (moduleName === pkg || moduleName.startsWith(pkg + '/')) {
      return (originalResolveRequest || context.resolveRequest)(
        { ...context, originModulePath: path.resolve(projectRoot, 'src/main.tsx') },
        moduleName,
        platform
      )
    }
  }

  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform)
  }
  return context.resolveRequest(context, moduleName, platform)
}

module.exports = config
