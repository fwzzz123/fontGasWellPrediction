<template>
    <div class="modal-overlay" v-if="visible">
        <div class="modal-content">
            <div class="modal-header">
                <h3>导入PVT数据</h3>
                <button class="close-btn" @click="closeModal">&times;</button>
            </div>

            <div class="modal-body">
                <div class="well-id-input">
                    <label>井名：</label>
                    <input type="text" v-model="wellId" placeholder="请输入井名" />
                </div>

                <div class="mapping-section">
                    <div class="table-container">
                        <table class="mapping-table">
                            <thead>
                                <tr>
                                    <th v-for="(header, index) in headerFields" :key="index" class="column-header">
                                        <div class="header-cell">
                                            <select v-model="headerFields[index]" class="header-select">
                                                <option v-for="opt in fieldOptions" :key="opt.value" :value="opt.value">
                                                    {{ opt.label }}
                                                </option>
                                            </select>
                                            <button @click="removeColumn(index)"
                                                class="small-btn danger column-remove-btn"><svg class="icon-close"
                                                    viewBox="0 0 24 24">
                                                    <path
                                                        d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                                                </svg></button>
                                        </div>
                                    </th>
                                    <th>
                                        <button @click="addColumn" class="small-btn1">+ 列</button>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="(row, rowIndex) in dataRows" :key="rowIndex">
                                    <td v-for="(header, colIndex) in headerFields" :key="colIndex">
                                        <input type="number" step="0.0001" v-model="row[header]" class="data-input"
                                            :placeholder="getPlaceholder(header)">
                                    </td>
                                    <td>
                                        <button @click="removeRow(rowIndex)" class="small-btn danger"><svg
                                                class="icon-trash" viewBox="0 0 24 24">
                                                <path
                                                    d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
                                            </svg></button>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    <div class="table-controls">
                        <button @click="addRow" class="btn add-row-btn">
                            <i class="icon-add"></i> 添加数据行
                        </button>
                    </div>
                </div>
            </div>

            <div class="modal-footer">
                <button @click="closeModal" class="btn cancel-btn">取消</button>
                <button @click="confirmImport" class="btn confirm-btn" :disabled="!canConfirm">
                    {{ isImporting ? '提交中...' : '确认提交' }}
                </button>
            </div>
        </div>
    </div>
</template>

<script setup>
import instance from '@/util/request'
import { ref, computed, onMounted } from 'vue'

const props = defineProps({ visible: Boolean })
const emit = defineEmits(['close', 'confirm'])

// 数据状态
const wellId = ref('')
const fieldOptions = ref([])
const headerFields = ref(['pvt_pressure']) // 默认初始列
const dataRows = ref([{}])
const isImporting = ref(false)

// 获取表头选项
const fetchFieldOptions = async () => {
    try {
        // 添加请求日志
        console.log('正在请求接口:', instance.defaults.baseURL + '/log/pvtTableHeaders')
        const response = await instance.get('/log/pvtTableHeaders')
        console.log('API响应状态:', response.status)
        console.log('API响应数据:', response.data)  // 调试日志

        // 处理原始响应结构
        if (Array.isArray(response.data)) {
            fieldOptions.value = response.data.map(item => ({
                value: item.field,
                label: item.comment || item.field
            }))
            return
        }
        // 如果走到这里说明响应结构异常
        throw new Error(`响应格式异常，期待数组但收到：${typeof response.data}`)
    } catch (error) {
        // 区分网络错误和响应错误
        const errorMsg = error.response
            ? `服务器响应异常（状态码：${error.response.status}）`
            : error.request
                ? '网络连接失败，请检查服务器状态'
                : error.message

        console.error('完整错误对象:', {
            config: error.config,
            response: error.response,
            request: error.request,
            message: error.message
        })

        alert(`获取配置失败: ${errorMsg}`)
        fieldOptions.value = [
            { value: 'pvt_pressure', label: '压力' },
            { value: 'pvt_temperature', label: '温度' }
        ]
    }
}

// 列操作
const addColumn = () => {
    if (fieldOptions.value.length > 0) {
        const defaultField = fieldOptions.value.find(opt =>
            opt.value.startsWith('pvt_')
        )?.value || fieldOptions.value[0].value
        headerFields.value.push(defaultField)
    }
}

const removeColumn = (index) => {
    const removedField = headerFields.value[index]
    headerFields.value.splice(index, 1)

    // 清理所有行中该字段的数据
    dataRows.value.forEach(row => {
        delete row[removedField]
    })
}

// 行操作
const addRow = () => {
    const newRow = {}
    headerFields.value.forEach(field => {
        newRow[field] = null
    })
    dataRows.value.push(newRow)
}

const removeRow = (index) => {
    if (dataRows.value.length > 1) {
        dataRows.value.splice(index, 1)
    }
}

// 数据验证
const canConfirm = computed(() => {
    return wellId.value.trim() &&
        headerFields.value.length > 0 &&
        dataRows.value.some(row =>
            headerFields.value.some(field =>
                row[field] !== null && row[field] !== undefined
            )
        )
})

// 提交数据
const confirmImport = async () => {
    if (!canConfirm.value) return

    isImporting.value = true
    try {
        const payload = {
            wellId: wellId.value.trim(),
            dataPoints: dataRows.value
                .filter(row =>
                    headerFields.value.some(field =>
                        row[field] !== null && row[field] !== undefined
                    )
                )
                .map(row => {
                    const dataPoint = {}
                    headerFields.value.forEach(field => {
                        if (row[field] !== null && row[field] !== undefined) {
                            dataPoint[field] = Number(row[field])
                        }
                    })
                    return dataPoint
                })
        }

        await instance.post('/log/pvtImport', payload)
        alert('数据提交成功')
        closeModal()
    } catch (error) {
        console.error('提交失败:', error)
        alert(`提交失败: ${error.response?.data?.message || error.message}`)
    } finally {
        isImporting.value = false
    }
}

const getPlaceholder = (field) => {
    const option = fieldOptions.value.find(opt => opt.value === field)
    return option ? `${option.label} (${option.value})` : '请输入数值'
}

const closeModal = () => {
    wellId.value = ''
    headerFields.value = ['pvt_pressure']
    dataRows.value = [{}]
    emit('close')
}

onMounted(fetchFieldOptions)
</script>

<style scoped>
/* Overlay & Modal */
.modal-overlay {
    position: fixed;
    inset: 0;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
}

.modal-content {
    background: #fff;
    border-radius: 8px;
    width: 90%;
    max-width: 1000px;
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    box-shadow: 0 2px 20px rgba(0, 0, 0, 0.2);
}

/* Header */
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
    color: #999;
    line-height: 1;
    cursor: pointer;
    transition: color 0.2s;
}

.close-btn:hover {
    color: #666;
}

/* Body */
.modal-body {
    padding: 20px 24px;
    flex: 1;
    overflow-y: auto;
}

.well-id-input {
    margin-bottom: 20px;
    display: flex;
    align-items: center;
}

.well-id-input label {
    margin-right: 10px;
    font-weight: 500;
}

.well-id-input input {
    flex: 1;
    padding: 8px 12px;
    border: 1px solid #ddd;
    border-radius: 4px;
}

/* Table */
.table-container {
    max-height: 400px;
    overflow-y: auto;
    border: 1px solid #ddd;
    border-radius: 4px;
}

.mapping-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.9rem;
}

.mapping-table th,
.mapping-table td {
    padding: 10px 12px;
    border: 1px solid #eee;
}

.mapping-table th {
    background: #f8f8f8;
    position: sticky;
    top: 0;
    vertical-align: top;
    font-weight: 500;
}

.column-header {
    position: relative;
    min-width: 160px;
}

.header-cell {
    position: relative;
    padding-right: 28px;
}

.header-select {
    min-width: 120px;
    padding: 4px 8px;
    width: calc(100% - 24px);
}

.column-remove-btn {
    position: absolute;
    right: 6px;
    top: 50%;
    transform: translateY(-50%);
    background: rgba(0, 0, 0, 0.06);
    border: none;
    border-radius: 4px;
    padding: 4px;
    cursor: pointer;
    opacity: 0;
    transition: opacity 0.2s;
}

.column-header:hover .column-remove-btn {
    opacity: 1;
}

/* Inputs */
select,
input[type="text"],
.data-input {
    width: 90%;
    padding: 6px 8px;
    border: 1px solid #ddd;
    border-radius: 3px;
    font-size: 0.9rem;
}

select:focus,
input[type="text"]:focus,
.data-input:focus {
    outline: none;
    border-color: #409eff;
    box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.1);
}

/* Row Delete Button */
.row-remove-btn {
    border: none;
    background: rgba(0, 0, 0, 0.06);
    border-radius: 4px;
    padding: 4px;
    margin-left: 8px;
    cursor: pointer;
    opacity: 0.7;
    transition: opacity 0.2s, transform 0.1s;
}

tr:hover .row-remove-btn {
    opacity: 1;
}

.row-remove-btn:active {
    transform: scale(0.92);
}

/* Table Controls */
.table-controls {
    margin-top: 12px;
    text-align: left;
}

.add-row-btn {
    padding: 8px 16px;
    border-radius: 4px;
    font-size: 0.95rem;
    background-color: #67c23a;
    color: #fff;
    border: none;
    cursor: pointer;
    transition: background 0.2s;
}

.add-row-btn:hover {
    background-color: #85ce61;
}

/* Footer */
.modal-footer {
    padding: 16px 24px;
    border-top: 1px solid #eee;
    display: flex;
    justify-content: flex-end;
    gap: 12px;
}

/* Buttons */
.btn {
    padding: 8px 16px;
    border-radius: 4px;
    font-size: 0.95rem;
    cursor: pointer;
    transition: all 0.2s;
    border: 1px solid transparent;
}

.cancel-btn {
    background-color: #f5f5f5;
    border-color: #ddd;
    color: #666;
}

.cancel-btn:hover {
    background-color: #eee;
}

.confirm-btn {
    background-color: #409eff;
    border-color: #409eff;
    color: #fff;
}

.confirm-btn:hover {
    background-color: #3080e0;
}

.confirm-btn:disabled {
    background-color: #c0c4cc;
    border-color: #c0c4cc;
    cursor: not-allowed;
}

/* Icon Buttons */
.icon-btn {
    width: 28px;
    height: 28px;
    padding: 4px;
    border: none;
    background: rgba(0, 0, 0, 0.06);
    border-radius: 4px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s ease;
}

.icon-btn:hover {
    background: rgba(0, 0, 0, 0.12);
}

.icon-btn:active {
    transform: scale(0.92);
}

.icon-close,
.icon-trash {
    width: 16px;
    height: 16px;
    fill: #000;
}

.icon-btn:hover .icon-close {
    fill: #333;
}

.icon-btn:hover .icon-trash {
    fill: #ff4d4f;
}

/* Global hover pointer for any button */
button:hover {
    cursor: pointer;
}
</style>
