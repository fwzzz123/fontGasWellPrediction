import instance from '@/util/request';

export const downloadBinaryFile = async (endpoint, fileName) => {
    try {
        const response = await instance.get(endpoint, {
            responseType: 'blob'
        });

        // 创建下载链接
        const blobUrl = URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();

        // 清理资源
        URL.revokeObjectURL(blobUrl);
        document.body.removeChild(link);

        return response;
    } catch (error) {
        console.error('下载失败:', error);
        throw error;
    }
};


// 获取相对渗透率数据
export const getRelativePermeabilityData = async (wellId) => {
    try {
        // TODO: 实际接口对接后替换为真实请求
        // const response = await instance.get(`/relative-permeability/${wellId}`);
        // return response.data;

        // 临时静态数据
        return [
            { Sw: 33.25, Krg: 1, Krw: 0 },
            { Sw: 44.35, Krg: 0.1293, Krw: 0.0273 },
            { Sw: 54, Krg: 0.0588, Krw: 0.0669 },
            { Sw: 62.68, Krg: 0.0176, Krw: 0.0893 },
            { Sw: 69.44, Krg: 0.0091, Krw: 0.1604 },
            { Sw: 75.23, Krg: 0.0024, Krw: 0.1835 },
            { Sw: 79.09, Krg: 0.0016, Krw: 0.2571 },
            { Sw: 81.99, Krg: 0.0008, Krw: 0.2781 },
            { Sw: 84.88, Krg: 0.0007, Krw: 0.3111 },
            { Sw: 86.81, Krg: 0.0005, Krw: 0.3223 },
            { Sw: 88.74, Krg: 0.0004, Krw: 0.3764 },
            { Sw: 89.71, Krg: 0.0002, Krw: 0.4496 },
        ];
    } catch (error) {
        console.error('获取相对渗透率数据失败:', error);
        throw error;
    }
};

export const downloadRelativePermeabilityReport = (wellId) =>
    downloadBinaryFile(`/api/relative-permeability/export/${wellId}`, 'relative_permeability_report.xlsx');

// 获取井数据接口
export const fetchWellData = async () => {
    try {
        const response = await instance.get('/well/getAllWellIds', {
            headers: {
                'Accept': 'application/json'
            }
        });
        return response.data;
    } catch (error) {
        console.error('获取井数据失败:', error);
        throw error;
    }
};

// 获取井数据文件夹接口
export const fetchWellFolders = async () => {
    try {
        const response = await instance.get('/folder/getAll', {
            headers: {
                'Accept': 'application/json'
            }
        });
        return response.data; // 直接返回字符串数组
    } catch (error) {
        console.error('获取文件夹数据失败:', error);
        throw error;
    }
};


// 通过文件夹名获取文件夹下井数据（井名）的接口
export const getWellsByFolder = async (folderName) => {
    try {
        const response = await instance.post(
            '/folder/getWellNameByFolderName', // URL
            null, // 请求体为空
            { params: { folderName } } //  查询参数放在第三个参数
        );
        return response.data;
    } catch (error) {
        console.error('获取文件夹井名失败:', error);
        throw error;
    }
}

// 根据井名列表获取井信息
export const fetchWellInfoByNames = async (wellNames) => {
    try {
        const response = await instance.post('/well/getWellInfoListByWellNames',
            wellNames, // 直接传递井名数组
            {
                headers: {
                    'Content-Type': 'application/json'
                }
            }
        );
        return response.data;
    } catch (error) {
        console.error('根据井名获取井信息失败:', error);
        throw error;
    }
};
