import axios from 'axios';

export const apiBaseUrl = window.location.hostname === 'vaquichanchi.com'
  ? '/api'
  : process.env.REACT_APP_API_URL;

const apiClient = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
});

let refreshPromise = null;

const endSession = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  sessionStorage.setItem('sessionMessage', 'Tu sesión venció. Inicia sesión nuevamente para continuar.');
  const path = window.location.pathname;
  if (path === '/login') return;
  const returnTo = /^\/actividades\/\d+\/privado$/.test(path)
    ? `?volver=${encodeURIComponent(path)}`
    : '';
  window.location.assign(`/login${returnTo}`);
};

apiClient.interceptors.request.use((config) => {
  // Si el propio llamado ya trae su Authorization (ver
  // CommunityService.getPrivateActivity/getPrivateNatillera, que usan
  // el token de invitado en vez del de sesión), no lo pisa.
  if (config.headers.Authorization) {
    return config;
  }
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const isExpiredSession = error.response?.status === 401
      && !error.config?.skipAuthRedirect
      && !error.config?._retry
      && !String(error.config?.url || '').includes('/auth/refresh')
      && Boolean(localStorage.getItem('token'));

    if (isExpiredSession) {
      error.config._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = axios.post(
            `${apiBaseUrl}/auth/refresh`,
            {},
            { withCredentials: true },
          ).finally(() => { refreshPromise = null; });
        }
        const { data } = await refreshPromise;
        localStorage.setItem('token', data.token);
        error.config.headers.Authorization = `Bearer ${data.token}`;
        return apiClient.request(error.config);
      } catch (refreshError) {
        endSession();
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  },
);

export default apiClient;
