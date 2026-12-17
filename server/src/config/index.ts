export default () => ({
  app: {
    port: parseInt(process.env.PORT ?? '3000', 10),
    clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5173',
  },
  jwt: {
    access_secret: process.env.JWT_ACCESS_SECRET ?? '',
    access_expiresInMs: parseInt(
      process.env.JWT_ACCESS_EXPIRES_IN_MS ?? '900000',
      10,
    ),
    refresh_secret: process.env.JWT_REFRESH_SECRET ?? '',
    refresh_expiresInMs: parseInt(
      process.env.JWT_REFRESH_EXPIRES_IN_MS ?? '604800000',
      10,
    ),
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID ?? '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
    callbackUrl:
      process.env.GOOGLE_CALLBACK_URL ??
      'http://localhost:3000/auth/google/callback',
  },
  storage: {
    uploadDir: process.env.UPLOAD_DIR ?? 'uploads',
    publicUrlPrefix: process.env.UPLOAD_PUBLIC_PREFIX ?? '/uploads',
  },
});
