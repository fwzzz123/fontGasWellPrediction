import { backendService } from '@/util/request'
import { ElMessage } from 'element-plus';

// 统一错误处理
const handleError = (error, defaultMessage) => {
    console.error(defaultMessage, error);

    // 统一错误提示
    ElMessage({
        message: error.message || defaultMessage,
        type: 'error',
        duration: 3000
    });

    throw error;
};

export default {
    // 获取所有文件夹
    async fetchFolders() {
        try {
            const response = await backendService.get('/folder/getAll');
            return Array.isArray(response.data) ? response.data : [];
        } catch (error) {
            handleError(error, '获取文件夹列表失败');
        }
    },

    // 创建新文件夹
    async createFolder(folderName) {
        try {
            await backendService.post(
                '/folder/add',
                { folderName }
            );
            ElMessage.success('文件夹创建成功');
            return true;
        } catch (error) {
            handleError(error, '文件夹已存在，创建失败');
        }
    },

    // 重命名文件夹
    async updateFolder(oldName, newName) {
        try {
            await backendService.post(
                '/folder/renameFolder',
                {},
                {
                    params: {
                        oldFolderName: oldName,
                        newFolderName: newName
                    }
                }
            );
            ElMessage.success('文件夹重命名成功');
            return true;
        } catch (error) {
            handleError(error, '重命名文件夹失败');
        }
    },

    // 删除文件夹
    async deleteFolder(folderName) {
        try {
            await backendService.post(
                '/folder/delFolderByFolderName',
                {},
                { params: { folderNames: folderName } }
            );
            ElMessage.success('文件夹删除成功');
            return true;
        } catch (error) {
            if (error.response && error.response.status === 409) {
                const message = error.response.data.message || '文件夹可能非空';
                ElMessage.error(`删除失败: ${message}`);
                throw new Error(message);
            }
            handleError(error, '删除文件夹失败');
        }
    },


    // 获取文件夹下的井
    async fetchWellsByFolderName(folderName) {
        try {
            const response = await backendService.post(
                '/folder/getWellNameByFolderName',
                {}, // 请求体为空
                {
                    params: { folderName }, // 参数通过 URL 传递
                }
            )

            // 假设后端返回的是井名数组，如 ["井1", "井2"]
            const wellNames = Array.isArray(response.data) ? response.data : []

            // 可选：如果想直接返回 { id, name } 对象数组，可以这样（但建议在组件里处理）
            // const wells = wellNames.map(name => ({ id: generateId(), name }))
            // 不过为了和现有代码风格统一，这里只返回井名数组，由调用方转换

            return wellNames

        } catch (error) {
            handleError(error, '获取井数据失败')
        }
    }
};    