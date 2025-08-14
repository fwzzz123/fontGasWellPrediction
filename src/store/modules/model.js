export default {
    namespaced: true,
    state: () => ({
        savedModels: [], // 物理驱动模型
        savedDataModels: [], // 数据驱动模型
        selectedWellFolders: [], // 用于跟踪勾选的文件夹名称
        selectedWells: [], // 存储选中的井唯一标识
        wellData: (() => {
            try {
                const data = sessionStorage.getItem('wellData');
                return data ? JSON.parse(data) : [];
            } catch (e) {
                console.error('解析wellData失败:', e);
                return [];
            }
        })(),
        tempFiles: [], // 临时文件存储
        selectedParams: [], // 已选择的参数
        fieldMappings: [], // 字段映射关系
        featureOptimizationResult: null, // 特征优化结果
        selectedFiles: [] // 已选择的文件
    }),
    mutations: {

        // 添加选中的文件夹
        ADD_SELECTED_FOLDER(state, folderName) {
            // 避免重复添加
            if (!state.selectedWellFolders.includes(folderName)) {
                state.selectedWellFolders.push(folderName);
            }
        },

        // 添加选中的井
        ADD_SELECTED_WELL(state, wellId) {
            if (!state.selectedWells.includes(wellId)) {
                state.selectedWells.push(wellId);
            }
        },

        // 移除选中的井
        REMOVE_SELECTED_WELL(state, wellId) {
            state.selectedWells = state.selectedWells.filter(id => id !== wellId);
        },

        // 清空选中的井
        CLEAR_SELECTED_WELLS(state) {
            state.selectedWells = [];
        },

        // 移除选中的文件夹
        REMOVE_SELECTED_FOLDER(state, folderName) {
            state.selectedWellFolders = state.selectedWellFolders.filter(
                name => name !== folderName
            );
        },

        // 全选/清空选中的文件夹
        SELECT_ALL_FOLDERS(state, folderNames) {
            state.selectedWellFolders = [...folderNames];
        },
        CLEAR_SELECTED_FOLDERS(state) {
            state.selectedWellFolders = [];
        },

        // 更新参数选择状态
        SET_SELECTED_PARAMS(state, params) {
            state.selectedParams = params;
        },

        // 更新已选择的文件
        UPDATE_SELECTED_FILES(state, files) {
            state.selectedFiles = files.map(f => ({
                label: f.label,
                path: f.fileObject?.name || f.label
            }));
        },

        // 更新临时文件
        UPDATE_TEMP_FILES(state, files) {
            state.tempFiles = files;
            // 同时更新井数据
            state.wellData = files.map(item => ({
                label: item.label,
                type: item.type,
                isPersisted: true
            }));
            sessionStorage.setItem('wellData', JSON.stringify(state.wellData));
        },

        // 清除临时文件
        CLEAR_TEMP_FILES(state) {
            state.tempFiles = [];
        },

        // 更新井数据
        UPDATE_WELL_DATA(state, payload) {
            const persistedData = payload.map(item => ({
                label: item.label,
                type: item.type,
                isPersisted: true
            }));
            state.wellData = persistedData;
            sessionStorage.setItem('wellData', JSON.stringify(persistedData));
        },

        // 添加物理驱动模型
        ADD_SAVED_MODEL(state, payload) {
            // 避免重复添加同名模型
            const exists = state.savedModels.some(m => m.name === payload.name);
            if (!exists) {
                state.savedModels.push({
                    ...payload,
                    timestamp: new Date().getTime()
                });
                sessionStorage.setItem('savedModels', JSON.stringify(state.savedModels));
            }
        },

        // 添加数据驱动模型
        ADD_DATA_MODEL(state, payload) {
            // 避免重复添加同名模型
            const exists = state.savedDataModels.some(m => m.name === payload.name);
            if (!exists) {
                const newModel = {
                    ...payload,
                    timestamp: new Date().getTime()
                };
                state.savedDataModels.push(newModel);
                sessionStorage.setItem('savedDataModels', JSON.stringify(state.savedDataModels));
            }
        },

        // 设置井数据
        setWellData(state, payload) {
            state.wellData = payload;
            sessionStorage.setItem('wellData', JSON.stringify(payload));
        },

        // 设置特征优化结果
        setFeatureOptimizationResult(state, data) {
            state.featureOptimizationResult = data;
        },

        // 删除物理驱动模型
        REMOVE_SAVED_MODEL(state, name) {
            state.savedModels = state.savedModels.filter(m => m.name !== name);
            sessionStorage.setItem('savedModels', JSON.stringify(state.savedModels));
        },

        // 删除数据驱动模型
        REMOVE_DATA_MODEL(state, name) {
            state.savedDataModels = state.savedDataModels.filter(m => m.name !== name);
            sessionStorage.setItem('savedDataModels', JSON.stringify(state.savedDataModels));
        }
        // 已删除重复的ADD_SELECTED_FOLDER mutation
    },
    actions: {
        // 从sessionStorage加载保存的模型
        loadSavedModels({ commit }) {
            try {
                const savedModels = sessionStorage.getItem('savedModels');
                if (savedModels) {
                    // 修复：之前直接传递数组，应逐个添加
                    const models = JSON.parse(savedModels);
                    models.forEach(model => commit('ADD_SAVED_MODEL', model));
                }

                const savedDataModels = sessionStorage.getItem('savedDataModels');
                if (savedDataModels) {
                    const models = JSON.parse(savedDataModels);
                    models.forEach(model => commit('ADD_DATA_MODEL', model));
                }
            } catch (e) {
                console.error('加载保存的模型失败:', e);
            }
        }
    },
    getters: {
        // 获取临时文件
        getTempFiles: (state) => state.tempFiles,

        // 获取当前选择的参数
        getSelectedParams: (state) => state.selectedParams,

        // 获取字段映射
        getFieldMappings: (state) => state.fieldMappings,

        // 获取井数据
        getWellData: (state) => state.wellData,

        // 根据名称获取模型
        getModelByName: (state) => (name) => {
            return state.savedModels.find(m => m.name === name);
        },

        // 根据名称获取数据驱动模型
        getDataModelByName: (state) => (name) => {
            return state.savedDataModels.find(m => m.name === name);
        },

        // 获取最新的几个数据驱动模型
        getRecentDataModels: (state) => (count = 5) => {
            return [...state.savedDataModels]
                .sort((a, b) => b.timestamp - a.timestamp)
                .slice(0, count);
        }
    }
};
