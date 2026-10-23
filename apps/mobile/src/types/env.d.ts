// Minimal ambient typing for Expo's public environment variables.
// Expo inlines `process.env.EXPO_PUBLIC_*` at build time; we only
// declare the keys the app actually reads.

declare const process: {
  env: {
    EXPO_PUBLIC_API_URL?: string
    [key: string]: string | undefined
  }
}
