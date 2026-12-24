if (['preview', 'production'].includes(process.env.EAS_BUILD_PROFILE)) {
  const url = process.env.EXPO_PUBLIC_API_BASE_URL || '';
  if (!/^https:\/\/[a-z0-9.-]+\/api\/v1$/i.test(url) ||
      /^https:\/\/(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(url) ||
      process.env.EXPO_PUBLIC_USE_MOCK === 'true') {
    throw new Error('Set EXPO_PUBLIC_API_BASE_URL to https://<public-host>/api/v1 and disable mock data in EAS.');
  }
}
