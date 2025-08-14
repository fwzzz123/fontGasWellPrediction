import instance from '@/util/request';

// 使用相对路径，代理会自动处理跨域
// 上传原始文件接口
export const uploadLasFiles = (files, endpoint = '/import/getlasinfo') => {
  const formData = new FormData();
  files.forEach(file => formData.append('files', file));

  return instance.post(endpoint, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    timeout: 30000 // 文件上传需要更长时间
  });
};


// 导入测井曲线数据接口
export const parseCurveHeaders = (file) => {
  const formData = new FormData();
  formData.append('files', file);
  return instance.post('/import/parseCurveHeader', formData, {
    headers: {
      'Accept': 'application/json'
    }
  });
};

export const getFieldOptions = () =>
  instance.get('/log/tableHeaders');

export const saveMatchingWells = (payload) =>
  instance.post('/well/saveMatchingwells', payload, {
    headers: {
      'Content-Type': 'application/json'
    }
  });