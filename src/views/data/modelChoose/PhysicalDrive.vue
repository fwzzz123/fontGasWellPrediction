<template>
    <div class="geology-configurator">
        <!-- 左侧配置面板 -->
        <div class="config-panel left-panel">
            <section class="config-section">
                <h3 class="section-title">数据源</h3>
                <div class="data-source-control">
                    <el-button type="primary" size="small" @click="handleImportCurve">
                        <el-icon>
                            <Upload />
                        </el-icon>导入曲线
                    </el-button>
                    <el-tag type="info" class="ml-2" v-if="selectedFiles.length">
                        {{ selectedFiles.map(f => f.label).join(', ') }}
                    </el-tag>
                    <el-tag type="info" class="ml-2" v-else>
                        未选择数据
                    </el-tag>
                </div>
            </section>

            <section class="config-section">
                <h3 class="section-title">测井范围设定</h3>
                <div class="depth-range-controls">
                    <el-input-number v-model="depthRange.start" :min="0" :step="100" controls-position="right"
                        placeholder="起始深度 (m)" />
                    <span class="range-separator">—</span>
                    <el-input-number v-model="depthRange.end" :min="depthRange.start + 100" :step="100"
                        controls-position="right" placeholder="终止深度 (m)" />
                </div>
            </section>

            <section class="config-section">
                <h3 class="section-title">参数集</h3>
                <div class="depth-status">
                    <el-icon class="depth-icon">
                        <Position />
                    </el-icon>
                    <span class="depth-text">当前深度：{{ currentDepth }}m</span>
                </div>
                <el-scrollbar class="parameter-scroll">
                    <div class="param-list">
                        <div v-for="param in GEOLOGY_PARAMETERS" :key="param" class="param-item">
                            <span class="param-name">{{ param }}</span>
                            <span class="param-value">
                                {{ simulatedParams[param]?.value || '--' }}
                                <span class="param-unit">{{ simulatedParams[param]?.unit }}</span>
                            </span>
                        </div>
                    </div>
                </el-scrollbar>
            </section>
        </div>

        <!-- 第一条分割线 -->
        <div class="splitter" @mousedown="startDrag(0, $event)"></div>

        <!-- 中间面板模型配置 -->
        <div class="config-panel middle-panel">
            <section class="config-section">
                <h3 class="section-title">模型配置</h3>
                <el-form label-width="120px" label-position="top">
                    <el-form-item label="模型标识符">
                        <el-input v-model="modelConfig.name" placeholder="model1" />
                    </el-form-item>

                    <div class="model-range-group">
                        <el-form-item label="起始深度">
                            <el-input-number v-model="modelConfig.range[0]" :min="depthRange.start"
                                :max="modelConfig.range[1] - 100" />
                        </el-form-item>
                        <el-form-item label="终止深度">
                            <el-input-number v-model="modelConfig.range[1]" :min="modelConfig.range[0] + 100"
                                :max="depthRange.end" />
                        </el-form-item>
                    </div>

                    <el-form-item label="核心计算参数">
                        <el-select v-model="modelConfig.primaryParam">
                            <el-option v-for="item in CALCULATION_PARAMS" :key="item.value" :label="item.label"
                                :value="item.value" />
                        </el-select>
                    </el-form-item>

                    <el-form-item label="岩石物理公式">
                        <el-select v-model="modelConfig.formula">
                            <el-option v-for="formula in PETROPHYSICAL_FORMULAS" :key="formula.value"
                                :label="formula.label" :value="formula.value" />
                        </el-select>
                    </el-form-item>
                </el-form>
            </section>

            <section class="config-section">
                <h3 class="section-title">特殊参数通道</h3>
                <div class="parameter-channel">
                    <template v-for="channel in SPECIAL_CHANNELS" :key="channel">
                        <div class="channel-item">
                            <span class="channel-label">{{ channel }}</span>
                            <el-button size="small" @click="openFilePicker(channel)">
                                导入数据
                            </el-button>
                            <el-input v-model="channelData[channel]" :placeholder="`${channel}数据路径`" clearable />
                        </div>
                    </template>
                </div>
            </section>

            <!-- 按钮 -->
            <div class="panel-action-bar" style="margin-top: 40px;">
                <el-button type="success" @click="handleApply">应用配置</el-button>
                <el-button @click="handleReset">重置参数</el-button>
                <el-button type="primary" @click="handleSave">保存方案</el-button>
                <el-button type="warning" @click="handlePermeabilityChart">生成气水相对渗透率数据图</el-button>
                <!-- <el-button type="warning" @click="handleCapacityChart">产能图版</el-button> -->
            </div>
        </div>

        <!-- 第二条分割线 -->
        <div class="splitter" @mousedown="startDrag(1, $event)"></div>

        <!--  右侧面板 -->
        <div class="config-panel right-panel">
            <component :is="currentRightPanel" :key="modelConfig.primaryParam" v-bind="currentPanelProps"
                @update:salinityInterval="val => salinityInterval = val"
                @update:salinity="val => Object.assign(salinity, val)"
                @update:temperatureRange="val => Object.assign(temperatureRange, val)" />
        </div>
    </div>
</template>

<script setup>
import { ref, reactive, onBeforeUnmount, onMounted, computed, defineAsyncComponent } from 'vue'
import { Upload } from '@element-plus/icons-vue'
import { useStore } from 'vuex'
import { ElMessage } from 'element-plus'
import { useRouter, useRoute } from 'vue-router'



const router = useRouter()
const route = useRoute()
const store = useStore()
const columns = ref('1fr 8px 2fr 8px 2fr')  // 动态列宽
const activeSplitter = ref(0) // 当前活动的分割线索引
const isDragging = ref(false)
const startX = ref(0)
const startWidths = ref([1, 2, 2])
const salinity = ref({
    min: 0,
    max: 10000
})
// 右侧子面板集合
const ViscosityPanel = defineAsyncComponent(() =>
    import('./Chart/ViscosityPanel.vue')
)
const PseudopressurePanel = defineAsyncComponent(() =>
    import('./Chart/PseudopressurePanel.vue')
)
const YieldFormula = defineAsyncComponent(() =>
    import('./Chart/YieldFormula.vue')
)
const PseuProductivity = defineAsyncComponent(() =>
    import('./Chart/PseuProductivity.vue')
)

// 模拟科学参数数据（根据常见测井参数规范）
const simulatedParams = {
    '伽马射线': { value: '82.3', unit: 'API' },
    '体积密度': { value: '2.65', unit: 'g/cm³' },
    '中子孔隙度': { value: '18.4', unit: '%' },
    '深电阻率': { value: '35.2', unit: 'Ω·m' },
    '光电因子': { value: '4.8', unit: 'b/e' },
    '横波时差': { value: '112.5', unit: 'μs/ft' },
    '纵波时差': { value: '78.3', unit: 'μs/ft' },
    '井径测量值': { value: '8.5', unit: 'inch' },
    '泥质含量': { value: '12.7', unit: '%' },
    '含水饱和度': { value: '45.3', unit: '%' },
    '渗透率': { value: '86', unit: 'mD' },
    '声波时差': { value: '95.4', unit: 'μs/ft' }
}


// 获取选中文件
const selectedFiles = computed(() => {
    return store.state.model.selectedFiles || [];
});

const salinityInterval = ref(1000)  // 默认间隔1K

const temperatureRange = reactive({
    min: -50,
    max: 250,
    value: 20
})

const currentDepth = ref(1212)



const GEOLOGY_PARAMETERS = [
    '伽马射线', '体积密度', '中子孔隙度', '深电阻率',
    '光电因子', '横波时差', '纵波时差', '井径测量值',
    '泥质含量', '含水饱和度', '渗透率', '声波时差'
]

const CALCULATION_PARAMS = [
    { value: 'porosity', label: '孔隙度' },
    { value: 'permeability', label: '渗透率' },
    { value: 'saturation', label: '含水饱和度' },
    { value: 'pseudo-pressure', label: '拟压力' },
    { value: 'productivity', label: '产能' },
    { value: 'pseudo-pressure-productivity', label: '拟压力产能计算' }
]

const PETROPHYSICAL_FORMULAS = [
    { value: 'empirical1', label: '经验公式1 (Wyllie 方程)' },
    { value: 'archie', label: 'Archie 公式' },
    { value: 'simandoux', label: 'Simandoux 模型' }
]

const SPECIAL_CHANNELS = ['纵波速度', '泥质含量']

// 响应式状态
const importedCurve = ref('DF1-1-C')
const selectedParameters = ref([])
const channelData = reactive({
    '纵波速度': '',
    '泥质含量': ''
})

const depthRange = reactive({
    start: 1000,
    end: 3000
})

const modelConfig = reactive({
    name: 'model1',
    range: [1500, 1700],
    primaryParam: 'porosity',
    formula: 'empirical1'
})


const currentRightPanel = computed(() => {
    switch (modelConfig.primaryParam) {
        case 'pseudo-pressure':
            return PseudopressurePanel
        case 'productivity':
            return YieldFormula
        case 'pseudo-pressure-productivity':
            return PseuProductivity
        default:
            return ViscosityPanel
    }
})


// 分割线拖动逻辑
const startDrag = (index, e) => {
    activeSplitter.value = index
    isDragging.value = true
    const containerRect = document.querySelector('.geology-configurator').getBoundingClientRect()
    startX.value = e.clientX - containerRect.left

    // 获取当前实际列宽（像素）
    const currentWidths = [
        document.querySelector('.left-panel').offsetWidth,
        document.querySelector('.middle-panel').offsetWidth,
        document.querySelector('.right-panel').offsetWidth
    ]

    startWidths.value = currentWidths
    document.addEventListener('mousemove', onDrag)
    document.addEventListener('mouseup', stopDrag)
}

const onDrag = (e) => {
    if (!isDragging.value) return
    const containerRect = document.querySelector('.geology-configurator').getBoundingClientRect()
    const containerWidth = containerRect.width
    const delta = (e.clientX - containerRect.left) - startX.value

    const [leftWidth, middleWidth, rightWidth] = startWidths.value
    let newLeft = leftWidth
    let newMiddle = middleWidth
    let newRight = rightWidth

    if (activeSplitter.value === 0) {
        // 拖动第一个分割线
        newLeft = Math.max(200, Math.min(leftWidth + delta, containerWidth - 200 - 200 - 16))  // 限制最大最小宽度
        newMiddle = Math.max(200, containerWidth - newLeft - rightWidth - 16)
    } else if (activeSplitter.value === 1) {
        // 拖动第二个分割线
        newMiddle = Math.max(200, Math.min(
            middleWidth + delta,
            containerWidth - leftWidth - 200 - 16))
        newRight = Math.max(200, containerWidth - leftWidth - newMiddle - 16)
    }

    columns.value = `${newLeft}px 8px ${newMiddle}px 8px ${newRight}px`
}


const stopDrag = () => {
    isDragging.value = false
    startWidths.value = columns.value.split(' ').map(w => parseFloat(w))
    document.removeEventListener('mousemove', onDrag)
    document.removeEventListener('mouseup', stopDrag)
}

onBeforeUnmount(() => {
    document.removeEventListener('mousemove', onDrag)
    document.removeEventListener('mouseup', stopDrag)
})




// 方法实现
const handleImportCurve = async () => {
    try {
        // 使用本地响应式变量
        if (selectedParameters.value.length === 0) {
            ElMessage.warning('请先选择测井参数')
            return
        }

        // 使用带日期格式的时间戳
        const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
        importedCurve.value = `测井数据_${currentParams.length}参数_${timestamp}`

    } catch (error) {
        console.error('数据导入失败:', error)
        importedCurve.value = ""
    }
}


const handleParamChange = (newVal) => {
    store.commit('model/SET_SELECTED_PARAMS', newVal)
}



const openFilePicker = (channel) => {
    console.log(`打开${channel}文件选择器`)
}

const handleApply = () => {
    console.log('应用当前配置:', { depthRange, modelConfig })
}

const handleReset = () => {
    depthRange.start = 1000
    depthRange.end = 3000
    modelConfig.range = [1500, 1700]
}

const handleSave = () => {
    store.commit('model/ADD_SAVED_MODEL', {
        name: modelConfig.name,
        config: {
            ...modelConfig,
            parameters: [...selectedParameters.value],
            channels: { ...channelData }
        }
    })
    console.log('保存配置方案:', modelConfig.name)
    ElMessage.success('配置方案已保存')
}



// 跳转粘度换算图版
const generateViscosityChart = () => {
    const timestamp = Date.now()
    router.push({
        name: 'ViscosityChart',
        params: {
            tabId: timestamp,
        },

        // 输入的参数存储
        query: {
            salinityMin: salinity.value.min,
            salinityMax: salinity.value.max,
            tempMin: temperatureRange.min,
            tempMax: temperatureRange.max,
            // 间隔存储
            salinityInterval: salinityInterval.value,
            tempInterval: temperatureRange.value
        }
    })
}

onMounted(() => {
    // 添加双重空值检查
    if (store.state?.model?.selectedParams) {
        selectedParameters.value = [...store.state.model.selectedParams]
    } else {
        selectedParameters.value = []
        ElMessage.error('配置初始化失败，已重置参数选择')
    }
})


// 相对渗透率图
const handlePermeabilityChart = () => {
    const timestamp = Date.now()
    router.push({
        name: 'RelativePermeability',  // 使用实际配置的路由名称
        params: { tabId: timestamp },
        query: {
            well: route.query.well,
            model: modelConfig.name
        }
    })
}

</script>

<style lang="scss" scoped>
.geology-configurator {
    height: calc(100vh - 60px);
    display: grid;
    min-height: 600px;
    width: 100%;
    height: calc(100vh - var(--breadcrumb-height, 0px));
    grid-template-columns: v-bind(columns); // 恢复动态绑定
    overflow: hidden; // 防止内容溢出
    grid-template-rows: 1fr;
    padding: 20px;
    box-sizing: border-box;

    .splitter {
        width: 8px;
        background: #ebeef5;
        cursor: col-resize;
        transition: background 0.3s;
        position: relative;
        z-index: 10; // 添加z-index确保在面板上方
        margin: 0 -3px;

        &:hover {
            background: #409eff;
        }

        &::after {
            content: '';
            position: absolute;
            left: 2px;
            top: 50%;
            height: 40px;
            width: 2px;
            background: #dcdfe6;
            transform: translateY(-50%);
        }
    }

    .config-panel {
        height: calc(100% - 20px);
        overflow: hidden;
        display: flex;
        flex-direction: column;
        background: white;
        border-radius: 8px;
        padding: 10px;
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
        position: relative;

        // 左侧面板样式
        &.left-panel {
            gap: 24px;

            .config-section {
                &:nth-child(3) {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    min-height: 200px;
                }
            }

            // .parameter-scroll {
            //     flex: 1;
            //     min-height: 200px;
            //     border: 1px solid #eee;
            //     border-radius: 4px;
            //     padding: 8px;
            // }

        }

        // 中间面板样式
        &.middle-panel {
            display: flex;
            flex-direction: column;
            gap: 24px;
        }

        // 右侧面板样式
        &.right-panel {
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 15px;

            .temperature-range {
                display: flex;
                align-items: center;
                gap: 8px;

                .range-separator {
                    color: #999;
                    padding: 0 4px;
                }
            }

            .full-width-input {
                width: 100%;

                &.mt-2 {
                    margin-top: 8px;
                }
            }

            :deep(.el-input-number) {
                width: 120px;

                &.full-width-input {
                    width: 100%;
                }
            }

            .generate-button {
                margin-top: 24px;

                .full-width-button {
                    width: 200px;
                    padding: 12px 20px;
                }
            }
        }


        .parameter-scroll {
            flex: 1;
            border: 1px solid #eee;
            border-radius: 4px;
            padding: 8px;
            // 移除固定高度
            overflow: hidden; // 外层容器不出现滚动条

            :deep(.el-scrollbar__view) {
                display: flex;
                flex-direction: column;
            }
        }


        .section-title {
            color: #2c3e50;
            font-size: 16px;
            margin-bottom: 16px;
            padding-bottom: 8px;
            border-bottom: 1px solid #eee;
        }

        .depth-range-controls {
            display: flex;
            align-items: center;
            gap: 12px;

            .range-separator {
                color: #999;
                padding: 0 8px;
            }
        }

        .parameter-scroll {
            height: 280px;
            border: 1px solid #eee;
            border-radius: 4px;
            padding: 8px;
        }

        .parameter-item {
            display: block;
            margin: 6px 0;

        }

        .model-range-group {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 16px;
        }

        .parameter-channel {
            display: flex;
            flex-direction: column;
            gap: 12px;

            .channel-item {
                display: grid;
                grid-template-columns: 100px 80px 1fr;
                align-items: center;
                gap: 8px;
            }
        }

        .action-bar {
            grid-column: 1 / -1;
            text-align: right;
            padding-top: 20px;
            border-top: 1px solid #eee;
        }
    }
}

:deep(.el-input-number) {
    width: 100%;
}

:deep(.el-checkbox__label) {
    white-space: nowrap;
}


.param-list {
    padding: 8px;

    .param-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 12px;
        margin: 4px 0;
        background: #f8f9fa;
        border-radius: 4px;

        .param-name {
            font-size: 14px;
            color: #2c3e50;
            font-family: 'Helvetica Neue', sans-serif; // 添加更优雅的字体
        }

        .param-value {
            font-family: 'Segoe UI', system-ui, sans-serif; // 使用系统默认字体
            font-weight: 500;
            color: #1677ff;

            .param-unit {
                color: #666; // 加深单位颜色
                font-size: 0.85em; // 稍微增大字号
                margin-left: 4px;
                font-family: 'Microsoft YaHei', sans-serif; // 使用更清晰的中文字体
            }
        }

        &:hover {
            background: #f0f2f5;
        }
    }
}


// 当前深度
.depth-status {
    margin-top: 15px;
    padding: 12px;
    background: #f8f9fa;
    border: 1px solid #ebeef5;
    border-radius: 4px;
    display: flex;
    align-items: center;

    .depth-icon {
        color: #409eff;
        font-size: 18px;
        margin-right: 10px;
    }

    .depth-text {
        color: #606266;
        font-size: 14px;
        font-family: 'Microsoft YaHei';
    }
}


@media (max-width: 1200px) {
    .config-panel {
        min-width: 280px !important;

        :deep(.el-input-number) {
            width: 100% !important;
        }
    }
}

@mixin range-container {
    display: flex;
    align-items: center;
    gap: 8px;

    .range-separator {
        color: #999;
        padding: 0 4px;
    }
}

// 应用混合器
.temperature-range,
.salinity-range {
    @include range-container;
}
</style>