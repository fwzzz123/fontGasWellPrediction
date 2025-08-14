import { dataDriveService } from '@/util/request'

// 获取模型特征
export const FeatureAPI = {
    // 获取训练特征参数
    getFeatures: (modelInfo) => dataDriveService.post('/getTrainFeatures', modelInfo, {
        headers: {
            'Content-Type': 'application/json'
        }
    }),
}

// 开始预测
export const PredictAPI = {
    submit: (formData) => dataDriveService.post('/predict', formData, {
    }).then(response => {
        // 统一处理业务逻辑错误
        if (response.data.status === 'error') {
            return Promise.reject(new Error(response.data.message))
        }
        return response
    })
}

// 导出预测数据
export const ExportAPI = {
    submit: () => {
        const formData = new FormData()
        formData.append('prediction_id', 1)

        return dataDriveService.post('/exportPrediction', formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            },
            responseType: 'blob'
        })
    }
}