import { createStore } from 'vuex'
import createPersistedState from 'vuex-persistedstate'
import model from './modules/model'
import { PERSIST_KEYS } from '@/util/persistence'

export default createStore({
    modules: {
        model
    },
    plugins: [
        createPersistedState({
            key: 'cap_predict_store',
            storage: {
                getItem: key => sessionStorage.getItem(key),
                setItem: (key, value) => sessionStorage.setItem(key, value),
                removeItem: key => sessionStorage.removeItem(key)
            },
            paths: PERSIST_KEYS
        })
    ]
})