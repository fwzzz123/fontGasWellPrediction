// 封装sessionStorage操作
export const persist = {
    set(key, value) {
        sessionStorage.setItem(key, JSON.stringify(value))
    },
    get(key) {
        const data = sessionStorage.getItem(key)
        return data ? JSON.parse(data) : null
    },
    remove(key) {
        sessionStorage.removeItem(key)
    }
}

// 需要持久化的状态白名单
export const PERSIST_KEYS = [
    'model/selectedParams',
    'model/wellData',
    'user/preferences'
]