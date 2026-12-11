export default () => ({
    app: {
        port: parseInt(process.env.PORT ?? '3000', 10),
    },
     jwt: {
    access_secret: process.env.JWT_ACCESS_SECRET,
    access_expiresInMs: Number(process.env.JWT_ACCESS_EXPIRES_IN_MS ?? 900000),
    refresh_secret: process.env.JWT_REFRESH_SECRET,
    refresh_expiresInMs: Number(process.env.JWT_REFRESH_EXPIRES_IN_MS ?? 2592000)
  },
});