import axios, {
  AxiosInstance,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getActiveBaseUrl, API_ENDPOINTS } from '../constants/api.constants';

export const ACCESS_TOKEN_KEY = '@unipark_access_token';
export const REFRESH_TOKEN_KEY = '@unipark_refresh_token';

type ApiEnvelope<T> = {
  success: boolean;
  code: number;
  message?: string;
  data: T;
  pagination?: unknown;
};

type RefreshTokenResponse = {
  accessToken: string;
  refreshToken?: string;
};

const isApiEnvelope = (payload: unknown): payload is ApiEnvelope<unknown> =>
  typeof payload === 'object' &&
  payload !== null &&
  'success' in payload &&
  'code' in payload &&
  Object.prototype.hasOwnProperty.call(payload, 'data');

export const unwrapApiResponseData = <T>(payload: T | ApiEnvelope<T>): T => {
  if (isApiEnvelope(payload)) {
    return payload.data as T;
  }
  return payload as T;
};

export const http: AxiosInstance = axios.create({
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Dynamic BaseURL interceptor
http.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    config.baseURL = getActiveBaseUrl();
    const token = await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: unknown) => Promise.reject(error)
);

// 401 Refresh Token queue handling
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else if (token) {
      promise.resolve(token);
    }
  });
  failedQueue = [];
};

http.interceptors.response.use(
  (response: AxiosResponse) => {
    response.data = unwrapApiResponseData(response.data);
    return response;
  },
  async (error: { config?: InternalAxiosRequestConfig; response?: AxiosResponse }) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest.url?.includes(API_ENDPOINTS.LOGIN) &&
      !originalRequest.url?.includes(API_ENDPOINTS.REFRESH_TOKEN)
    ) {
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return http(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      isRefreshing = true;

      try {
        const storedRefreshToken = await AsyncStorage.getItem(REFRESH_TOKEN_KEY);
        if (!storedRefreshToken) {
          throw new Error('No refresh token available');
        }

        const refreshRes = await axios.post(
          `${getActiveBaseUrl()}${API_ENDPOINTS.REFRESH_TOKEN}`,
          { refreshToken: storedRefreshToken },
          { headers: { 'Content-Type': 'application/json' } }
        );

        const refreshPayload = unwrapApiResponseData<RefreshTokenResponse>(refreshRes.data);
        const newAccessToken = refreshPayload.accessToken;
        const newRefreshToken = refreshPayload.refreshToken;

        if (!newAccessToken) {
          throw new Error('Refresh response missing access token');
        }

        await AsyncStorage.setItem(ACCESS_TOKEN_KEY, newAccessToken);
        if (newRefreshToken) {
          await AsyncStorage.setItem(REFRESH_TOKEN_KEY, newRefreshToken);
        }

        processQueue(null, newAccessToken);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }
        return http(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        await AsyncStorage.multiRemove([ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY]);
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
