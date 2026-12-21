export default {
  '/api/**': {
    target: process.env.API_ENVIOS ?? 'http://localhost:5100',
    changeOrigin: true,
  },
};
