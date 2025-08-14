<template>
    <div class="modal-overlay" v-if="visible">
        <div class="modal-content">
            <div class="modal-header">
                <h3>导入测井曲线数据</h3>
                <button class="close-btn" @click="closeModal">&times;</button>
            </div>

            <div class="modal-body">
                <!-- 文件上传区域 -->
                <div class="file-upload-section">
                    <input type="file" ref="fileInput" accept=".las,.csv,.txt" @change="handleFileChange"
                        class="file-input" />
                    <button @click="triggerFileInput" class="upload-btn">
                        <i class="icon-upload"></i> 选择测井曲线文件
                    </button>
                    
                    <!-- 新增：文件信息和文件夹命名区域 -->
                    <div v-if="fileName" class="file-info-row">
                        <span class="file-name">{{ fileName }}</span>
                        <div class="folder-name-input-container" style="flex: 1">
                            <label class="folder-name-label">存放文件夹：</label>
                            <input 
                                type="text" 
                                v-model="folderName" 
                                class="folder-name-input"
                                placeholder="请输入文件夹名称"
                                :maxlength="50"
                                @input="onFolderNameInput"
                            >
                            <p class="input-hint">提示：不输入则使用默认文件夹</p>
                        </div>
                    </div>
                    
                    <div v-if="uploadProgress > 0" class="progress-bar">
                        <div class="progress" :style="{ width: uploadProgress + '%' }"></div>
                    </div>
                </div>

                <!-- 字段映射设置 -->
                <div class="mapping-section" v-if="headers.length > 0">
                    <h4>字段映射设置
                        <span v-if="isLoadingOptions" class="loading-text">(加载中...)</span>
                        <div v-if="chineseOptions.length === 0" class="empty-options">
                            未获取到字段映射选项，请检查网络连接
                        </div>
                    </h4>
                    <div class="table-container">
                        <table class="mapping-table">
                            <thead>
                                <tr>
                                    <th>原始字段名</th>
                                    <th>中文含义</th>
                                    <th>数据类型</th>
                                    <th>单位</th>
                                    <th>备注</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="(header, index) in headers" :key="index">
                                    <td>{{ header }}</td>
                                    <td>
                                        <select v-model="fieldMappings[header].selectedField"
                                            @change="updateFieldSettings(header)">
                                            <option v-for="opt in chineseOptions" :key="opt.value" :value="opt.value">
                                                {{ opt.label }}
                                            </option>
                                        </select>
                                    </td>
                                    <td>
                                        <select v-model="fieldMappings[header].type">
                                            <option v-for="type in typeOptions" :key="type.value" :value="type.value">
                                                {{ type.label }}
                                            </option>
                                        </select>
                                    </td>
                                    <td>
                                        <select v-model="fieldMappings[header].unit">
                                            <option value="">无</option>
                                            <option v-for="unit in getUnitOptions(fieldMappings[header].chineseName)"
                                                :key="unit" :value="unit">
                                                {{ unit }}
                                            </option>
                                        </select>
                                    </td>
                                    <td>
                                        <input type="text" v-model="fieldMappings[header].comment" placeholder="可选备注" />
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- 数据预览 -->
                <div class="preview-section" v-if="previewData.length > 0">
                    <h4>数据预览</h4>
                    <div v-if="previewData.length === 0" class="empty-preview">
                        <p>暂无预览数据或文件内容为空</p>
                    </div>
                    <div class="table-container">
                        <table class="preview-table">
                            <thead>
                                <tr>
                                    <th>原始文件内容</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="(line, index) in previewData" :key="index">
                                    <td>{{ line }}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div class="modal-footer">
                <button @click="closeModal" class="btn cancel-btn">取消</button>
                <button @click="confirmImport" class="btn confirm-btn" :disabled="!canConfirm">
                    {{ isImporting ? '导入中...' : '确认导入' }}
                </button>
            </div>
        </div>
    </div>
</template>

<script setup>
import axios from 'axios'
import { ref, reactive, computed, onMounted } from 'vue'

const props = defineProps({ visible: Boolean })
const emit = defineEmits(['close', 'confirm'])

// 文件夹名称
const folderName = ref('')

// 调试函数
const onFolderNameInput = (e) => {
    console.log('输入事件触发:', e.target.value)
}

// 文件上传相关
const fileInput = ref(null)
const fileName = ref('')
const uploadProgress = ref(0)
const isImporting = ref(false)

// 数据相关
const headers = ref([])
const previewData = ref([])
const fieldMappings = reactive({})

// 配置选项
const chineseOptions = ref([])
const isLoadingOptions = ref(false)

const typeOptions = ref([
    { value: 'numeric', label: '数值型' },
    { value: 'discrete', label: '离散型' },
    { value: 'text', label: '文本型' },
    { value: 'datetime', label: '日期时间' }
])

// 单位分组
const unitGroups = {
    depth: ['m', 'ft', 'cm'],
    gamma: ['API', 'gAPI'],
    acoustic: ['μs/ft', 'μs/m', 'us/ft'],
    caliper: ['in', 'cm', 'mm'],
    neutron: ['v/v', 'p.u.', '%'],
    density: ['g/cm³', 'kg/m³'],
    resistivity: ['Ω·m', 'Ω·ft', 'ohm.m'],
    sp: ['mV', 'V'],
    default: []
}

// 计算属性
const canConfirm = computed(() => {
    return headers.value.length > 0 &&
        headers.value.every(header => fieldMappings[header]?.selectedField) &&
        (folderName.value.trim() === '' || folderName.value.trim().length > 0)
})

// 方法
const triggerFileInput = () => {
    fileInput.value.click()
}

const handleFileChange = async (event) => {
    const file = event.target.files[0]
    if (!file) {
        console.log('未选择文件')
        return
    }

    folderName.value = ''
    fileName.value = file.name
    uploadProgress.value = 0

    try {
        const formData = new FormData()
        formData.append('files', file)

        const response = await axios.post(
            '/api/import/parseCurveHeader',
            formData,
            {
                onUploadProgress: progressEvent => {
                    const percent = Math.round(
                        (progressEvent.loaded / progressEvent.total) * 100
                    )
                    uploadProgress.value = percent
                },
                headers: { 'Accept': 'application/json' }
            }
        )

        const firstFileData = response.data[0]
        headers.value = (firstFileData?.curves || []).map(curve => {
            console.log('当前曲线对象:', curve)
            return curve?.lasCurveName || "未知字段"
        })

        headers.value.forEach(header => {
            fieldMappings[header] = {
                selectedField: '',
                type: 'numeric',
                unit: '',
                comment: ''
            }
        })

        previewData.value = (await readFileContent(file))
            .split('\n')
            .filter(line => line.trim().length > 0)
            .slice(0, 50)

        uploadProgress.value = 100
    } catch (error) {
        let errorMessage = '文件上传失败'

        if (error.response) {
            errorMessage = error.response.data?.message ||
                `服务器错误 (${error.response.status})`
        } else if (error.request) {
            errorMessage = '网络错误，无法连接到服务器'
        }

        console.error('上传错误:', error)
        alert(errorMessage)
        resetState()
    }
}

// 文件内容读取辅助函数
const readFileContent = (file) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = (e) => {
            let content = e.target.result
            if (content.charCodeAt(0) === 0xFEFF) {
                content = content.substring(1)
            }
            resolve(content)
        }
        reader.onerror = (error) => reject(new Error(`文件读取失败: ${error.type}`))
        reader.readAsText(file, 'UTF-8')
    })
}

// 向后端GET下拉框内容
const fetchFieldOptions = async () => {
    try {
        isLoadingOptions.value = true
        const response = await axios.get('/api/log/tableHeaders')
        chineseOptions.value = response.data.map(item => ({
            value: item.field,
            label: item.comment
        }))
    } catch (error) {
        console.error('获取字段选项失败:', error)
        alert('无法加载字段映射选项')
        chineseOptions.value = []
    } finally {
        isLoadingOptions.value = false
    }
}

const getUnitOptions = (selectedField) => {
    return unitGroups[selectedField] || unitGroups.default
}

const updateFieldSettings = (header) => {
    const mapping = fieldMappings[header]
    const fieldConfig = {
        gamma: { type: 'numeric', unit: 'API' },
        density: { type: 'numeric', unit: 'g/cm³' },
        neutron: { type: 'numeric', unit: '%' },
        acoustic: { type: 'numeric', unit: 'μs/ft' },
        resistivity: { type: 'numeric', unit: 'Ω·m' },
        well_name: { type: 'text', unit: '' },
    }[mapping.selectedField]

    if (fieldConfig) {
        mapping.type = fieldConfig.type
        mapping.unit = fieldConfig.unit || ''
    }
}

const formatDateTime = () => {
    const now = new Date()
    return now.toISOString()
}

// 确认导入按钮函数
const confirmImport = async () => {
    if (!canConfirm.value || isImporting.value) return

    isImporting.value = true

    try {
        const targetFolderName = folderName.value.trim() || '默认测井数据文件夹'
        
        const wellLogId = fileName.value
        const payload = {
            folderName: targetFolderName,
            mappingList: headers.value.map(header => ({
                wellLogId: wellLogId,
                lasCurveName: header,
                standardFieldName: fieldMappings[header].selectedField,
                createTime: formatDateTime(),
                updateTime: formatDateTime()
            }))
        }

        console.log('[DEBUG] 上传的数据内容：', JSON.stringify(payload, null, 2))

        const response = await axios.post(
            '/api/well/saveMatchingwells',
            payload,
            {
                headers: { 'Content-Type': 'application/json' },
                validateStatus: (status) => status < 500
            }
        )

        if (response.data === '保存成功') {
            alert(`文件已成功导入到「${targetFolderName}」文件夹`)
            closeModal()
        } else {
            throw new Error(`保存失败：${response.data}`)
        }
    } catch (error) {
        console.error('保存失败:', error)
        alert(
            error.response?.data?.message ||
            error.message ||
            '保存映射关系时发生未知错误'
        )
    } finally {
        isImporting.value = false
    }
}

const closeModal = () => {
    resetState()
    emit('close')
}

const resetState = () => {
    fileName.value = ''
    folderName.value = ''
    uploadProgress.value = 0
    headers.value = []
    previewData.value = []
    Object.keys(fieldMappings).forEach(key => {
        delete fieldMappings[key]
    })
    if (fileInput.value) {
        fileInput.value.value = ''
    }
}

onMounted(() => {
    fetchFieldOptions()
})
</script>

<style scoped>
/* 文件夹命名区域样式调整 */
.file-info-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 12px;
    padding: 10px;
    background-color: #f8fafc;
    border-radius: 4px;
}

.folder-name-input-container {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1; /* 占满剩余宽度 */
    min-width: 250px; /* 设置最小宽度 */
}

.folder-name-label {
    color: #666;
    white-space: nowrap;
    margin-right: 8px;
}

.folder-name-input {
    flex: 1; /* 占满容器剩余宽度 */
    min-width: 150px; /* 确保最小宽度 */
    padding: 8px 12px; /* 增加内边距 */
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 0.95rem; /* 稍微增大字体 */
}

.folder-name-input:focus {
    outline: none;
    border-color: #409eff;
    box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.1);
}

.input-hint {
    margin: 0;
    font-size: 0.8rem;
    color: #999;
    flex-basis: 100%;
    margin-top: 4px;
}

/* 其他原有样式... */
.modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
}

.modal-content {
    background-color: white;
    border-radius: 8px;
    width: 90%;
    max-width: 1000px;
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    box-shadow: 0 2px 20px rgba(0, 0, 0, 0.2);
}

.modal-header {
    padding: 16px 24px;
    border-bottom: 1px solid #eee;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.modal-header h3 {
    margin: 0;
    font-size: 1.3rem;
    color: #333;
}

.close-btn {
    background: none;
    border: none;
    font-size: 1.8rem;
    cursor: pointer;
    color: #999;
    line-height: 1;
}

.close-btn:hover {
    color: #666;
}

.modal-body {
    padding: 20px 24px;
    flex: 1;
    overflow-y: auto;
}

.modal-footer {
    padding: 16px 24px;
    border-top: 1px solid #eee;
    display: flex;
    justify-content: flex-end;
    gap: 12px;
}

.file-upload-section {
    margin-bottom: 24px;
}

.file-input {
    display: none;
}

.empty-preview {
    padding: 20px;
    text-align: center;
    color: #888;
    border: 1px dashed #ddd;
    border-radius: 4px;
}

.upload-btn {
    padding: 10px 16px;
    background-color: #409eff;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 0.95rem;
    display: inline-flex;
    align-items: center;
    gap: 8px;
}

.upload-btn:hover {
    background-color: #3080e0;
}

.file-name {
    margin-left: 12px;
    color: #666;
    font-size: 0.9rem;
}

.progress-bar {
    margin-top: 8px;
    height: 6px;
    background-color: #f0f0f0;
    border-radius: 3px;
    overflow: hidden;
}

.progress {
    height: 100%;
    background-color: #67c23a;
    transition: width 0.3s;
}

.mapping-section,
.preview-section {
    margin-top: 24px;
}

.mapping-section h4,
.preview-section h4 {
    margin: 0 0 12px 0;
    font-size: 1.1rem;
    color: #333;
}

.table-container {
    max-height: 400px;
    overflow-y: auto;
    border: 1px solid #ddd;
    border-radius: 4px;
    display: block;
}

.mapping-table,
.preview-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.9rem;
}

.mapping-table th,
.mapping-table td,
.preview-table th,
.preview-table td {
    padding: 10px 12px;
    border: 1px solid #eee;
}

.mapping-table th,
.preview-table th {
    background-color: #f8f8f8;
    position: sticky;
    top: 0;
    font-weight: 500;
}

.mapping-table td {
    background-color: white;
}

.preview-table td {
    background-color: #fcfcfc;
}

select,
input[type="text"] {
    width: 100%;
    padding: 6px 8px;
    border: 1px solid #ddd;
    border-radius: 3px;
    font-size: 0.9rem;
}

select:focus,
input[type="text"]:focus {
    outline: none;
    border-color: #409eff;
    box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.1);
}

.btn {
    padding: 8px 16px;
    border-radius: 4px;
    font-size: 0.95rem;
    cursor: pointer;
    transition: all 0.2s;
}

.cancel-btn {
    background-color: #f5f5f5;
    border: 1px solid #ddd;
    color: #666;
}

.cancel-btn:hover {
    background-color: #eee;
}

.confirm-btn {
    background-color: #409eff;
    border: 1px solid #409eff;
    color: white;
}

.confirm-btn:hover {
    background-color: #3080e0;
}

.confirm-btn:disabled {
    background-color: #c0c4cc;
    border-color: #c0c4cc;
    cursor: not-allowed;
}

.icon-upload {
    display: inline-block;
    width: 14px;
    height: 14px;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='white'%3E%3Cpath d='M19 13v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5M12 3v14m-5-5l5-5 5 5'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: center;
}
</style>