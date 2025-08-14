import { backendService, dataDriveService } from '@/util/request'
import { ElMessage } from 'element-plus'; // 用于错误提示

// 获得所有井表头和对应的中文名
export const getFieldComments = () => backendService.get('/well/field-comments')
    .then(res => {
        // 处理多层嵌套数据结构
        const data = res?.data?.data ||  // 处理双重data包装
            res?.data ||          // 处理标准响应结构
            res;                  // 处理直接返回数组的情况

        if (!Array.isArray(data)) {
            throw new Error(`接口返回数据格式错误，期望数组类型，实际收到：${JSON.stringify(data)}`)
        }
        return data
    })

// 根据特征与井id查询记录
export const queryByFeatures = (params) => backendService.post('/well/queryByFeatures',
    {
        wellIds: params.wellIds,
        commentFeatures: params.commentFeatures
    },
    {
        headers: { 'Content-Type': 'application/json' }
    }
).then(res => {
    // 处理多层嵌套数据结构
    const data = res?.data?.data || res?.data || res;
    if (!Array.isArray(data)) {
        throw new Error(`接口返回数据格式错误，期望数组类型，实际收到：${JSON.stringify(data)}`);
    }
    return data;
})
    .catch(error => {
        // 特殊处理404状态码，视为“无数据”
        if (error.response && error.response.status === 404) {
            return []; // 返回空数组而非抛出错误
        }
        throw error; // 其他错误继续抛出
    });


// 特征优化选择
export const selectFeatures = (params) => dataDriveService.post('/selectFeatures', params)
    .then(res => {
        // 处理响应数据（适配新的后端结构）
        const data = res?.data;

        // 验证后端返回格式
        if (data?.status === "success" && data?.data) {
            // 直接返回完整data对象（包含all_features和selected_features）
            return data;
        } else {
            throw new Error(data?.msg || '接口返回格式异常，未包含有效数据');
        }
    })
    .catch(error => {
        console.error('特征选择请求失败:', error);

        if (error.response) {
            // 服务器返回错误状态码
            console.error('响应数据:', error.response.data);
            console.error('响应状态:', error.response.status);
            throw new Error(`服务器错误 ${error.response.status}: ${error.response.data?.msg || '内部错误'}`);
        } else if (error.request) {
            // 请求已发送，但没有收到响应
            throw new Error('没有从服务器收到响应');
        } else {
            // 请求设置时出错
            throw new Error(`请求配置错误: ${error.message}`);
        }
    });


// 系统默认训练接口（数据驱动服务）
export const trainModelBysytm = (params) => {
    // 1. 严格校验参数完整性（避免遗漏必填字段）
    const requiredFields = ['well_list', 'features_list', 'initial_features', 'model_name', 'is_train_by_self', 'is_use_grid'];
    const missingFields = requiredFields.filter(field => !(field in params));
    if (missingFields.length > 0) {
        const errorMsg = `缺少必填参数：${missingFields.join(', ')}`;
        ElMessage.error(errorMsg);
        return Promise.reject(new Error(errorMsg));
    }

    // 2. 强制参数类型（确保与后端类型一致）
    const requestData = {
        well_list: Array.isArray(params.well_list) ? params.well_list : [],
        features_list: Array.isArray(params.features_list) ? params.features_list : [],
        initial_features: Array.isArray(params.initial_features) ? params.initial_features : [], // 新增：补充initial_features
        model_name: String(params.model_name).trim(),
        is_train_by_self: Number(params.is_train_by_self),
        is_use_grid: Number(params.is_use_grid)
    };

    // 3. 打印请求参数（调试用，确认格式）
    console.log('发送给后端的参数:', JSON.stringify(requestData, null, 2));

    // 4. 发送请求，显式指定Content-Type
    return dataDriveService.post('/train', requestData, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 600000, // 设置超时时间为10分钟（毫秒）
        timeoutErrorMessage: '训练请求超时，请检查服务器状态'
    })
        .then(res => {
            // 第一步：打印完整响应，确认是否与Postman一致
            console.log('后端返回的完整响应:', res);
            console.log('后端返回的res.data:', res.data);

            const data = res?.data;
            // 第二步：打印判断条件，确认status是否符合预期
            console.log('判断条件：data?.status === "success" →', data?.status === 'success');

            if (data?.status === 'success') {
                // 第三步：打印要返回的数据，确认是否存在
                console.log('接口函数返回的data.data:', data.data);
                return data.data;
            } else {
                const errorMsg = data?.msg || '后端返回非成功状态';
                ElMessage.error(`训练失败：${errorMsg}`);
                return Promise.reject(new Error(errorMsg));
            }
        })
        .catch(error => {
            // 增强错误处理逻辑
            console.error('请求错误详情:', {
                status: error.response?.status,
                statusText: error.response?.statusText,
                responseData: error.response?.data,
                config: error.config,
                code: error.code // 新增：错误代码（如ECONNABORTED表示超时）
            });

            // 区分不同类型的错误
            let errorMsg;
            if (error.code === 'ECONNABORTED') {
                // 处理超时错误
                errorMsg = error.message || '请求超时，请重试';
                ElMessage.error({
                    message: `训练超时：${errorMsg}`,
                    type: 'error',
                    duration: 5000
                });
            } else if (error.response?.status === 504) {
                // 处理网关超时
                errorMsg = '服务器处理超时，请稍后重试';
                ElMessage.error({
                    message: errorMsg,
                    type: 'error',
                    duration: 5000
                });
            } else if (error.response) {
                // 处理后端返回的错误
                errorMsg = error.response.data?.msg ||
                    `请求失败（状态码：${error.response.status}）`;
                ElMessage.error({
                    message: `训练失败：${errorMsg}`,
                    type: 'error',
                    duration: 5000
                });
            } else {
                // 处理其他错误（如网络中断）
                errorMsg = error.message || '发生未知错误';
                ElMessage.error({
                    message: `请求异常：${errorMsg}`,
                    type: 'error',
                    duration: 5000
                });
            }

            return Promise.reject(error);
        });
};


// 用户自定义训练接口（数据驱动服务）
export const trainModelByUser = (params) => {
    // 1. 严格校验参数完整性（包含用户训练特有参数）
    const requiredFields = [
        'well_list', 'features_list', 'initial_features',
        'model_name', 'is_train_by_self',
        'model_params'  // 自定义训练必须包含模型参数
    ];
    const missingFields = requiredFields.filter(field => !(field in params));
    if (missingFields.length > 0) {
        const errorMsg = `缺少必填参数：${missingFields.join(', ')}`;
        ElMessage.error(errorMsg);
        return Promise.reject(new Error(errorMsg));
    }

    // 2. 转换模型参数内部的键（驼峰→下划线），但保持模型名称不变
    const convertParamsToSnakeCase = (obj) => {
        if (typeof obj !== 'object' || obj === null) return obj;

        const converted = Array.isArray(obj) ? [] : {};
        Object.entries(obj).forEach(([key, value]) => {
            // 只转换参数内部的键（如maxIter→max_iter）
            const snakeKey = key.replace(/[A-Z]/g, match => `_${match.toLowerCase()}`);
            converted[snakeKey] = convertParamsToSnakeCase(value);
        });
        return converted;
    };

    // 3. 处理model_params：只转换每个模型内部的参数，保持模型名称不变
    const processedModelParams = {};
    Object.entries(params.model_params).forEach(([modelName, modelConfig]) => {
        // 模型名称（如Linear、RandomForest）保持原样
        processedModelParams[modelName] = convertParamsToSnakeCase(modelConfig);
    });

    // 4. 强制参数类型并处理格式
    const requestData = {
        well_list: Array.isArray(params.well_list) ? params.well_list : [],
        features_list: Array.isArray(params.features_list) ? params.features_list : [],
        initial_features: Array.isArray(params.initial_features) ? params.initial_features : [],
        model_name: String(params.model_name).trim(),
        is_train_by_self: 1,  // 固定为1，标识用户自定义训练
        model_params: processedModelParams  // 使用处理后的模型参数
    };

    // 5. 打印请求参数（调试用）
    console.log('用户自定义训练发送参数:', JSON.stringify(requestData, null, 2));

    // 6. 发送请求（其余逻辑不变）
    return dataDriveService.post('/train', requestData, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 600000,  // 10分钟超时设置
        timeoutErrorMessage: '训练请求超时，请检查服务器状态'
    })
        .then(res => {
            console.log('用户自定义训练完整响应:', res);
            const data = res?.data;

            if (data?.status === 'success') {
                console.log('用户自定义训练返回数据:', data.data);
                return data.data;
            } else {
                const errorMsg = data?.msg || '后端返回非成功状态';
                ElMessage.error(`训练失败：${errorMsg}`);
                return Promise.reject(new Error(errorMsg));
            }
        })
        .catch(error => {
            // 增强错误处理
            console.error('用户自定义训练错误详情:', {
                status: error.response?.status,
                statusText: error.response?.statusText,
                responseData: error.response?.data,
                config: error.config,
                code: error.code
            });

            let errorMsg;
            if (error.code === 'ECONNABORTED') {
                errorMsg = '请求超时，训练可能仍在后台进行，请稍后查看结果';
            } else if (error.response?.status === 504) {
                errorMsg = '网关超时，请稍后重试';
            } else if (error.response) {
                errorMsg = error.response.data?.msg ||
                    `请求失败（状态码：${error.response.status}）`;
            } else {
                errorMsg = error.message || '发生未知错误';
            }

            ElMessage.error({
                message: `自定义训练失败：${errorMsg}`,
                type: 'error',
                duration: 5000
            });

            return Promise.reject(error);
        });
};

// 保存数据驱动模型接口
export const confirmSaveModel = (params) => {
    // 1. 校验必填参数
    const requiredFields = ['token', 'model_type'];
    const missingFields = requiredFields.filter(field => !(field in params));
    if (missingFields.length > 0) {
        const errorMsg = `缺少必填参数：${missingFields.join(', ')}`;
        ElMessage.error(errorMsg);
        return Promise.reject(new Error(errorMsg));
    }

    // 2. 构造FormData参数（与后端form-data格式匹配）
    const formData = new FormData();
    formData.append('token', params.token.trim());
    formData.append('model_type', params.model_type.trim());

    // 3. 打印请求参数（调试用）
    console.log('保存模型发送参数:', {
        token: params.token.trim(),
        model_type: params.model_type.trim()
    });

    // 4. 发送请求
    return dataDriveService.post('/confirmSave', formData, {
        timeout: 30000,
        timeoutErrorMessage: '保存模型请求超时，请重试'
    })
        .then(res => {
            // 处理成功响应（包括后端返回的success状态）
            const data = res?.data || {};
            console.log('保存模型响应:', data);

            // 无论状态码如何，优先使用后端返回的msg
            if (data.status === 'success') {
                ElMessage.success(data.msg || '模型保存成功');
                return data;
            } else {
                // 后端返回error状态但HTTP状态码为200的情况
                ElMessage.error(data.msg || '模型保存失败');
                return Promise.reject(new Error(data.msg || '保存失败'));
            }
        })
        .catch(error => {
            // 处理HTTP错误状态（包括400 Bad Request）
            console.error('保存模型错误详情:', {
                status: error.response?.status,
                responseData: error.response?.data,
                message: error.message
            });

            // 关键：优先提取后端返回的msg，兼容400状态
            const responseData = error.response?.data || {};
            const errorMsg = responseData.msg ||
                (error.response?.status === 400 ? '请求参数错误' : error.message);

            // 根据后端特定场景显示对应提示
            if (responseData.status === 'error') {
                ElMessage.error(errorMsg); // 如"模型DataModel1已经保存"
            } else {
                ElMessage.error(`保存失败：${errorMsg}`);
            }

            return Promise.reject(new Error(errorMsg));
        });
};

// 获取已训练的模型列表（适配后端接口：GET /api/getModelList）
export const getTrainedModelList = () => {
    // 1. 发送GET请求（无参数，与Postman一致）
    return dataDriveService.get('/getModelList')
        .then(res => {
            const responseData = res?.data;
            console.log('获取模型列表完整响应:', responseData);

            // 2. 校验后端返回格式
            if (responseData?.status !== 'success') {
                const errorMsg = responseData?.msg || '获取模型列表失败（后端状态异常）';
                ElMessage.error(errorMsg);
                return Promise.reject(new Error(errorMsg));
            }

            // 3. 提取有效数据（后端约定的 data 字段）
            const modelData = responseData?.data;
            if (typeof modelData !== 'object' || modelData === null) {
                const errorMsg = '接口返回数据格式错误，期望对象类型';
                ElMessage.error(errorMsg);
                return Promise.reject(new Error(errorMsg));
            }

            // 4. 返回标准化数据（直接返回后端的 data 字段内容）
            return modelData;
        })
        .catch(error => {
            // 5. 增强错误调试与提示
            console.error('获取已训练模型列表错误详情:', {
                status: error.response?.status,
                responseData: error.response?.data,
                message: error.message
            });

            let errorMsg;
            if (error.response) {
                // 服务器返回错误（如500、404等）
                errorMsg = error.response.data?.msg ||
                    `请求失败（状态码：${error.response.status}）`;
            } else if (error.request) {
                // 请求已发送但无响应（网络问题）
                errorMsg = '未收到服务器响应，请检查网络连接';
            } else {
                // 请求初始化错误（如配置问题）
                errorMsg = `请求异常：${error.message}`;
            }

            ElMessage.error(errorMsg);
            return Promise.reject(new Error(errorMsg));
        });
};