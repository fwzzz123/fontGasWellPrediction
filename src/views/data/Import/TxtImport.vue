<template>
    <div class="modal-overlay" v-if="visible">
        <div class="modal-content">
            <div class="modal-header">
                <h3>导入测井解释数据</h3>
                <div class="header-actions">
                    <el-input v-model="wellName" placeholder="请输入井名" size="small"
                        style="width: 200px; margin-right: 10px;" />
                    <el-select v-model="logType" placeholder="选择测井类型" size="small"
                        style="width: 200px; margin-right: 10px;">
                        <el-option label="测井解释" :value="1" />
                        <el-option label="定性解释" :value="2" />
                        <el-option label="井有效厚度测井解释" :value="3" />
                    </el-select>
                    <span class="drag-tip">点击列名切换显示（*为必填）</span>
                    <button class="close-btn" @click="closeModal">&times;</button>
                </div>
            </div>

            <!-- 列配置区域 -->
            <div class="column-config-area">
                <div class="column-scroll-container">
                    <draggable v-model="currentColumns" item-key="prop" tag="div" class="columns-wrap" @end="onDragEnd">
                        <template #item="{ element }">
                            <div class="column-tag" :class="{ 'selected': element.selected }"
                                @click="toggleColumn(element)">
                                <el-icon class="drag-handle">
                                    <Menu />
                                </el-icon>
                                <span>{{ element.label }}</span>
                                <!-- <el-tag v-if="element.required" type="danger" size="mini">必填</el-tag> -->
                            </div>
                        </template>
                    </draggable>
                </div>
            </div>

            <div class="modal-body">
                <div class="paste-section" @paste="handlePaste">
                    <!-- 可编辑表格 -->
                    <div class="data-table-container">
                        <el-table ref="tableRef" :data="tableData" height="400px" border stripe v-loading="loading"
                            @cell-mouse-down="handleMouseDown" @cell-mouse-up="handleMouseUp"
                            @cell-mouse-move="handleMouseMove">
                            <el-table-column prop="index" label="序号" width="80" align="center" fixed />

                            <el-table-column v-for="(col, colIndex) in visibleColumns" :key="col.prop" :prop="col.prop"
                                :label="col.label" :min-width="getColumnWidth(col)"
                                :align="col.type === 'number' ? 'right' : 'left'">
                                <template #header>
                                    <div class="column-header">
                                        {{ col.label }}
                                        <!-- <el-tag v-if="col.required" type="danger" size="small">必填</el-tag> -->
                                    </div>
                                </template>
                                <template #default="{ row, $index }">
                                    <div class="cell-wrapper"
                                        :class="{ 'selected-cell': isCellSelected($index, colIndex) }">
                                        <template v-if="col.type === 'select'">
                                            <el-select v-model="row[col.prop]" size="small" clearable
                                                @change="validateRow($index)"
                                                @focus="handleInputFocus($index, colIndex)">
                                                <el-option v-for="opt in getOptions(col)" :key="opt" :label="opt"
                                                    :value="opt" />
                                            </el-select>
                                        </template>
                                        <template v-else>
                                            <el-input v-model="row[col.prop]"
                                                @focus="handleInputFocus($index, colIndex)" />
                                        </template>
                                    </div>
                                </template>
                            </el-table-column>
                        </el-table>
                    </div>
                </div>
            </div>

            <div class="modal-footer">
                <el-button @click="closeModal">取消</el-button>
                <el-button type="primary" @click="handleImport" :loading="isImporting" :disabled="!canImport">
                    确认导入（{{ tableData.length }}条数据）
                </el-button>
            </div>
        </div>
    </div>
</template>

<script>
import { v4 as uuidv4 } from 'uuid'
import draggable from 'vuedraggable'
import axios from '@/util/request'

export default {
    props: { visible: Boolean },
    components: { draggable },
    data() {
        return {
            wellName: '',
            logType: 1,
            loading: false,
            isImporting: false,
            tableData: [],
            currentColumns: [],
            isSelecting: false,          // 是否正在选择
            selectionStart: { row: -1, col: -1 }, // 选区起点坐标
            selectionEnd: { row: -1, col: -1 },   // 选区终点坐标

            fixedColumns: [
                { prop: 'start_depth', label: '起始井深(m)', type: 'number', required: true, width: 120, selected: true },
                { prop: 'end_depth', label: '终止井深(m)', type: 'number', required: true, width: 120, selected: true },
                { prop: 'thickness', label: '厚度(m)', type: 'number', width: 100, selected: true },
                { prop: 'clay_content', label: '泥质含量(%)', type: 'number', max: 100, width: 120, selected: true },
                { prop: 'porosity', label: '孔隙度(%)', type: 'number', max: 100, width: 110, selected: true },
                { prop: 'water_saturation', label: '含水饱和度(%)', type: 'number', max: 100, width: 130, selected: true },
                { prop: 'permeability', label: '渗透率(MD)', type: 'number', width: 120, selected: true },
                { prop: 'hydrocarbon_thickness', label: '等效烃厚度(m)', type: 'number', width: 150, selected: true },
                { prop: 'start_vertical_depth', label: '起始垂深(m)', type: 'number', width: 120, selected: true },
                { prop: 'end_vertical_depth', label: '终止垂深(m)', type: 'number', width: 120, selected: true },
                { prop: 'vertical_thickness', label: '垂厚(m)', type: 'number', width: 110, selected: true },
                { prop: 'start_tvt', label: '起始TVT(m)', type: 'number', width: 120, selected: true },
                { prop: 'end_tvt', label: '终止TVT(m)', type: 'number', width: 120, selected: true },
                { prop: 'tvt_thickness', label: 'TVT厚(m)', type: 'number', width: 110, selected: true },
                {
                    prop: 'conclusion',
                    label: '结论',
                    type: 'select',
                    options: ['干层', '水层', '油层', '气层', '差气层', '未解释'],
                    width: 120,
                    selected: true
                },
                // 新增字段
                { prop: 'gamma', label: '伽马(GAPI)', type: 'number', width: 120, selected: true },
                { prop: 'deep_resistivity', label: '深阻率(OHMM)', type: 'number', width: 140, selected: true },
                { prop: 'total_hydrocarbon', label: '总烃(%)', type: 'number', width: 120, selected: true },
                { prop: 'oil_level', label: '含油级别', type: 'text', width: 120, selected: true },
                { prop: 'lithology', label: '录井岩性', type: 'text', width: 150, selected: true },
                { prop: 'apparent_resistivity', label: '视电阻率(Ω·m)', type: 'number', width: 150, selected: true },
                { prop: 'density', label: '补偿密度(g/cm³)', type: 'number', width: 150, selected: true },
                { prop: 'neutron', label: '补偿中子(%)', type: 'number', width: 140, selected: true },
                { prop: 'acoustic', label: '声波时差(us/ft)', type: 'number', width: 150, selected: true },
                { prop: 'hydrocarbon_saturation', label: '含烃饱和度(%)', type: 'number', width: 150, selected: true }
            ]
        }
    },
    computed: {
        visibleColumns() {
            return this.currentColumns.filter(
                col => col.selected && col.prop !== 'index'
            )
        },
        canImport() {
            return this.wellName.trim() !== '' &&
                this.tableData.length > 0 &&
                this.tableData.every(row => {
                    return this.fixedColumns
                        .filter(col => col.required && col.selected)
                        .every(col => row[col.prop] !== null && row[col.prop] !== undefined && row[col.prop] !== '')
                })
        }
    },
    created() {
        // 初始化时深拷贝固定列配置
        this.currentColumns = JSON.parse(JSON.stringify(this.fixedColumns))
    },
    mounted() {
        document.addEventListener('keydown', this.handleKeyNavigation)
    },
    beforeDestroy() {
        document.removeEventListener('keydown', this.handleKeyNavigation)
    },
    methods: {
        // 鼠标事件处理
        handleMouseDown(rowIndex, column) {
            this.isSelecting = true
            this.selectionStart = {
                row: rowIndex,
                col: this.getColumnIndex(column.property)
            }
            this.selectionEnd = { ...this.selectionStart }
        },

        handleMouseMove(rowIndex, column) {
            if (!this.isSelecting) return
            this.selectionEnd = {
                row: rowIndex,
                col: this.getColumnIndex(column.property)
            }
        },

        handleMouseUp() {
            this.isSelecting = false
            console.log('当前选区数据:', this.getSelectedData())
        },

        // 键盘导航
        handleKeyNavigation(e) {
            if (!this.selectionStart) return

            let newRow = this.selectionStart.row
            let newCol = this.selectionStart.col

            switch (e.key) {
                case 'ArrowUp': newRow--; break
                case 'ArrowDown': newRow++; break
                case 'ArrowLeft': newCol--; break
                case 'ArrowRight': newCol++; break
                default: return
            }

            // 边界检查
            newRow = Math.max(0, Math.min(newRow, this.tableData.length - 1))
            newCol = Math.max(0, Math.min(newCol, this.visibleColumns.length - 1))

            // 更新选区
            this.selectionStart = { row: newRow, col: newCol }
            this.selectionEnd = { ...this.selectionStart }

            // 滚动到可视区域
            this.$nextTick(() => {
                const table = this.$refs.tableRef
                table.scrollToRow?.(newRow)
            })
        },

        // 辅助方法
        getColumnIndex(prop) {
            return this.visibleColumns.findIndex(c => c.prop === prop)
        },

        isCellSelected(rowIndex, colIndex) {
            const minRow = Math.min(this.selectionStart.row, this.selectionEnd.row)
            const maxRow = Math.max(this.selectionStart.row, this.selectionEnd.row)
            const minCol = Math.min(this.selectionStart.col, this.selectionEnd.col)
            const maxCol = Math.max(this.selectionStart.col, this.selectionEnd.col)

            return rowIndex >= minRow &&
                rowIndex <= maxRow &&
                colIndex >= minCol &&
                colIndex <= maxCol
        },

        getSelectedData() {
            const data = []
            const minRow = Math.min(...[this.selectionStart.row, this.selectionEnd.row])
            const maxRow = Math.max(...[this.selectionStart.row, this.selectionEnd.row])
            const minCol = Math.min(...[this.selectionStart.col, this.selectionEnd.col])
            const maxCol = Math.max(...[this.selectionStart.col, this.selectionEnd.col])

            for (let r = minRow; r <= maxRow; r++) {
                const rowData = []
                for (let c = minCol; c <= maxCol; c++) {
                    rowData.push(this.tableData[r][this.visibleColumns[c].prop])
                }
                data.push(rowData)
            }
            return data
        },

        // 新增输入框聚焦处理方法
        handleInputFocus(rowIndex, colIndex) {
            // 当输入框聚焦时，自动设置当前单元格为选区起点
            this.selectionStart = { row: rowIndex, col: colIndex }
            this.selectionEnd = { row: rowIndex, col: colIndex }
            this.$nextTick(() => {
                this.$refs.tableRef?.scrollToRow?.(rowIndex)
            })
        },
        onDragEnd() {
            // 触发表格重新渲染
            this.$forceUpdate()
        },
        toggleColumn(col) {
            col.selected = !col.selected
        },

        getColumnWidth(col) {
            return col.width || 120
        },

        getOptions(col) {
            return col.options || []
        },

        handlePaste(event) {
            this.loading = true
            try {
                const pasteData = event.clipboardData.getData('text')
                this.tableData = this.parsePasteData(pasteData)
            } catch (error) {
                this.$message.error(`数据解析失败: ${error.message}`)
            } finally {
                this.loading = false
                event.preventDefault()
            }
        },

        parsePasteData(text) {
            const lines = text.split(/\r?\n/).filter(line => line.trim())
            const visibleProps = this.visibleColumns.map(col => col.prop)

            // 生成列位置正则（根据字段类型动态生成）
            const columnPattern = this.generateColumnPattern()

            return lines.map((line, rowIndex) => {
                // 1. 预处理并简单按空白切分
                const tokens = line
                    .replace(/[*□�﻿]/g, '')     // 清理特殊字符
                    .replace(/^\s*\d+\s*/, '')   // 去掉行首序号
                    .trim()
                    .split(/\s+/)

                // 2. 智能对齐
                const matched = this.matchColumns(tokens, columnPattern)

                // 3. 构建最终行对象
                const rowData = { index: rowIndex + 1 }
                this.visibleColumns.forEach((col, ci) => {
                    const raw = matched[ci] || ''
                    rowData[col.prop] = this.parseCellValue(
                        this.currentColumns.find(c => c.prop === col.prop),
                        raw,
                        rowIndex
                    )
                })
                return rowData
            })
        },
        // 生成动态列匹配模式
        generateColumnPattern() {
            return this.visibleColumns.map(col => {
                if (col.type === 'number') {
                    return {
                        pattern: /^-?\d+\.?\d*$/,
                        example: '123.45'
                    }
                }
                if (col.type === 'select') {
                    return {
                        pattern: new RegExp(`^(${col.options.join('|')})$`),
                        example: col.options[0]
                    }
                }
                return { pattern: /.*/, example: 'text' }
            })
        },

        // 列数据智能匹配
        matchColumns(values, patterns) {
            const result = new Array(patterns.length).fill(null)
            let valueIndex = 0

            patterns.forEach((pattern, colIndex) => {
                // 跳过已处理的列
                if (result[colIndex] !== null) return

                // 尝试匹配后续值
                for (let i = valueIndex; i < values.length; i++) {
                    if (values[i] === '') continue

                    // 类型匹配验证
                    if (pattern.pattern.test(values[i])) {
                        result[colIndex] = values[i]
                        valueIndex = i + 1
                        return
                    }
                }

                // 未找到匹配值
                result[colIndex] = ''
            })

            return result
        },

        parseCellValue(col, rawValue, rowIndex) {
            const strValue = String(rawValue).trim()

            if (strValue === '' || strValue.toUpperCase() === 'NA') {
                if (col.required) throw new Error(`第 ${rowIndex + 1} 行 "${col.label}" 为必填字段`)
                return null
            }

            // 增强空值识别
            const isEmptyValue = [
                '',
                'null',
                'undefined',
                'NA',
                'N/A',
                '-',
                '--'
            ].includes(strValue.toUpperCase())

            if (isEmptyValue) {
                if (col.required) {
                    throw new Error(`第 ${rowIndex + 1} 行 "${col.label}" 为必填字段`)
                }
                return null
            }

            // // 数值型处理（包含科学计数法）
            // if (col.type === 'number') {
            //     if (!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(strValue)) {
            //         throw new Error(`第 ${rowIndex + 1} 行 "${col.label}" 不是有效数字`)
            //     }

            //     const numValue = Number(strValue)
            //     if (col.max !== undefined && numValue > col.max) {
            //         throw new Error(`第 ${rowIndex + 1} 行 "${col.label}" 超过最大值 ${col.max}`)
            //     }

            //     // 保留合理精度
            //     const precision = Math.min(4, (strValue.split('.')[1] || '').length)
            //     // return Number(numValue.toFixed(precision))
            //     return numValue
            // }

            // 选择型字段处理
            if (col.type === 'select') {
                if (col.options && !col.options.includes(strValue)) {
                    return col.default || '未解释'
                }
            }


            return strValue
        },

        /*** 单元格粘贴：从起点 rowIndex/colProp 开始，* 支持多行多列批量粘贴，覆盖 tableData 中对应单元格*/
        onCellPaste(event, rowIndex, colProp) {
            // 如果有选区则进行批量粘贴
            if (this.selectionStart.row !== -1) {
                const text = event.clipboardData.getData('text/plain')
                const pastedData = this.parsePasteData(text)

                const startRow = Math.min(...[this.selectionStart.row, this.selectionEnd.row])
                const startCol = Math.min(...[this.selectionStart.col, this.selectionEnd.col])

                pastedData.forEach((rowValues, rowOffset) => {
                    rowValues.forEach((value, colOffset) => {
                        const targetRow = startRow + rowOffset
                        const targetCol = startCol + colOffset

                        if (targetRow < this.tableData.length &&
                            targetCol < this.visibleColumns.length) {
                            const prop = this.visibleColumns[targetCol].prop
                            this.$set(this.tableData[targetRow], prop, value)
                        }
                    })
                })

                event.preventDefault()
            } else {
                const text = event.clipboardData.getData('text/plain');
                if (!text) return;

                // 拆行、拆列（Excel 会以 tab 分隔列，以换行分隔行）
                const lines = text.split(/\r?\n/).filter(l => l !== '');
                const colProps = this.visibleColumns.map(c => c.prop);
                const startCol = colProps.indexOf(colProp);

                lines.forEach((line, i) => {
                    const values = line.split('\t');
                    const targetRow = rowIndex + i;

                    // 如果超出了当前 tableData，自动新增空行
                    if (targetRow >= this.tableData.length) {
                        const newRow = { index: targetRow + 1 };
                        colProps.forEach(p => { newRow[p] = ''; });
                        this.tableData.push(newRow);
                    }

                    // 写入每个列
                    values.forEach((val, j) => {
                        const cidx = startCol + j;
                        if (cidx < colProps.length) {
                            const prop = colProps[cidx];
                            // 直接写入字符串，再触发校验
                            this.$set(this.tableData[targetRow], prop, val.trim());
                        }
                    });

                    // 校验整行
                    this.validateRow(targetRow);
                });
            }
        },

        /*** 单元格剪切：默认剪切会把选中的文本放到剪贴板* 这里监听之后，把对应 tableData 列清空*/
        onCellCut(event, rowIndex, colProp) {
            // 让默认剪切先执行（清掉 input 里的选区），
            // 然后再同步到 data
            this.$nextTick(() => {
                this.$set(this.tableData[rowIndex], colProp, '');
                this.validateRow(rowIndex);
            });
        },



        // 确认导入按钮函数
        async handleImport() {
            this.isImporting = true
            try {
                const payload = {
                    well_name: this.wellName.trim(),
                    log_type: this.logType,
                    log_data: this.tableData.map(row => {
                        const item = {}
                        this.visibleColumns.forEach(col => {
                            item[col.prop] = row[col.prop] ?? null
                        })
                        return item
                    })
                }



                //  POST请求路径
                const response = await axios.post('/explain/save?', payload)
                if (response?.success || response?.inserted_count) {
                    const count = response.inserted_count || response.data?.inserted_count
                    this.$message.success(`成功导入${count}条数据`)
                    this.closeModal()
                } else {
                    throw new Error('后端返回数据格式异常')
                }
            } catch (error) {
                // this.$message.error(error.response?.data?.message || '导入失败')
                const errorMsg = error.response?.data?.message || error.message
                console.error('完整错误跟踪:', error)
                this.$message.error(`导入失败: ${errorMsg || '未知错误'}`)
            } finally {
                this.isImporting = false
            }
        },

        closeModal() {
            this.$emit('close')
            this.wellName = ''
            this.logType = 1
            this.tableData = []
            // 重置列选择状态
            this.fixedColumns.forEach(col => col.selected = true)
        }
    }
}
</script>

<style scoped>
.cell-wrapper {
    position: relative;
    height: 100%;
    cursor: cell;
}

.selected-cell {
    background: rgba(64, 158, 255, 0.1) !important;
    outline: 2px solid #409eff !important;
    z-index: 1;
}

/* 保持原有样式，新增选中状态 */
.column-tag.selected {
    background-color: #409eff;
    color: white;
    border-color: #409eff;
}

.column-tag.selected .el-tag {
    color: #333;
    background-color: #fff;
}

/* 基础弹窗样式（保留原有样式） */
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
    z-index: 2000;
}

.modal-content {
    background-color: white;
    border-radius: 8px;
    width: 90%;
    max-width: 1200px;
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    box-shadow: 0 2px 20px rgba(0, 0, 0, 0.2);
}

.modal-header {
    padding: 16px 24px;
    border-bottom: 1px solid #eee;
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.header-actions {
    display: flex;
    align-items: center;
    gap: 15px;
}

.drag-tip {
    font-size: 12px;
    color: #666;
    flex-grow: 1;
}

.drag-handle {
    margin-right: 4px;
    font-size: 14px;
}

.drag-handle:hover {
    color: #409EFF;
}

/* 调整选中状态样式 */
.column-tag.selected {
    background-color: #409eff;
    color: white;
    border-color: #409eff;
}

.close-btn {
    background: none;
    border: none;
    font-size: 1.8rem;
    cursor: pointer;
    color: #999;
    line-height: 1;
    margin-left: auto;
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

.el-table .cell.null-value {
    color: #999;
    font-style: italic;
}

.column-config-area {
    padding: 8px 15px;
    border-bottom: 1px solid #eee;
    background-color: #f8f9fa;
}

.column-scroll-container {
    overflow: visible;
}

.columns-horizontal {
    display: flex;
    gap: 6px;
    padding: 4px 0;
}

.column-tag {
    flex: 0 0 auto;
    /* 保持原始尺寸 */
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 6px 12px;
    background: #fff;
    border-radius: 4px;
    border: 1px solid #ebeef5;
    font-size: 12px;
    cursor: move;
    transition: all 0.2s;
    margin: 2px 0;
    /* 添加垂直间距 */
}

.columns-wrap {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    /* 关键控制点：统一调整所有间隔 */
    padding: 4px;
}

.column-tag .drag-handle {
    color: #999;
    font-size: 12px;
    margin-right: 2px;
}

/* 隐藏滚动条（可选） */
.column-config-area::-webkit-scrollbar {
    height: 4px;
}

.column-config-area::-webkit-scrollbar-thumb {
    background: #ddd;
    border-radius: 2px;
}

/* 数据表格样式 */
.data-table-container {
    margin-top: 15px;
    border: 1px solid #ebeef5;
    border-radius: 4px;
}

.column-header {
    display: flex;
    align-items: center;
    gap: 4px;
}

/* 表格单元格样式 */
:deep(.el-table .cell) {
    padding: 0 5px !important;
}

:deep(.el-table .el-input__inner) {
    background: transparent;
    border-radius: 0;
}

:deep(.el-table .el-input__inner:focus) {
    border: 1px solid #409eff !important;
    z-index: 2;
    /* 确保输入框在选区上层 */
}

:deep(.el-table .el-select) {
    width: 100%;
}
</style>

<style>
/* 全局覆盖样式 */
.column-select-dialog .el-message-box__message {
    padding: 15px 0;
}
</style>