// All feature gateways share the default Socket.IO server.
export const websocketOptions = {
  cors: {
    origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
    credentials: true,
  },
};
