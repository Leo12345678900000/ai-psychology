import axios, { type AxiosError } from 'axios'

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api-backend'

export interface TypedAxios {
  get<T = unknown>(url: string, config?: object): Promise<T>
  post<T = unknown>(url: string, data?: unknown, config?: object): Promise<T>
  delete<T = unknown>(url: string, config?: object): Promise<T>
}

const raw = axios.create({
  baseURL,
  timeout: 60000
})

raw.interceptors.response.use(
  response => response.data,
  (error: AxiosError) => Promise.reject(error)
)

const instance = raw as unknown as TypedAxios
export default instance

export { baseURL }
