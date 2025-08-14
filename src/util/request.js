//定制请求的实例

//导入axios  npm install axios
import axios from 'axios';

import { ElMessage } from 'element-plus'

import { useTokenStore } from '@/stores/token.js'


function createRequestInstance(baseURL) {
    const instance = axios.create({
        baseURL,
        withCredentials: true
    })

    // 请求拦截器
    instance.interceptors.request.use(config => {
        const tokenStore = useTokenStore()
        if (tokenStore.token) {
            config.headers.Authorization = tokenStore.token
        }
        return config
    }, error => Promise.reject(error))

    return instance
}

// 主后端服务实例（对应/api前缀）
const backendService = createRequestInstance(import.meta.env.VITE_API_BASE_URL || '/springApi')

// 数据驱动服务实例（对应/deeplearning前缀）
const dataDriveService = createRequestInstance('/deeplearning')

export { backendService, dataDriveService }
export default backendService  // 默认导出主服务保持兼容