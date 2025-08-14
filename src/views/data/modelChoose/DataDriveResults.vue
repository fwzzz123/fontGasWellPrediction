<template>
    <div class="model-training-result">
        <div class="config-panel full-width-panel">
            <!-- 顶部标题栏 -->
            <div class="header-bar">
                <el-icon class="header-icon">
                    <DataAnalysis />
                </el-icon>
                <h2 class="main-title">模型训练结果 - {{ modelName }}</h2>
            </div>

            <!-- 推荐模型提示 - 高亮显示模型名称 -->
            <el-alert title="推荐模型" :description="recommendDescription" type="info" show-icon class="recommend-alert"
                v-html="recommendDescription" />

            <!-- 模型切换Tabs （动态关联availableModels）-->
            <el-tabs v-model="currentTab" class="model-tabs" @tab-click="handleTabChange">
                <el-tab-pane v-for="model in availableModels" :key="model.value" :label="model.label"
                    :name="model.value"></el-tab-pane>
            </el-tabs>

            <!-- 结果展示区（加载态控制） -->
            <section class="results-section">
                <el-empty description="训练结果加载中..." v-if="isLoading" />
                <div v-else class="results-content">
                    <!-- 指标卡片：MSE + R² -->
                    <el-row :gutter="20" class="metrics-cards">
                        <el-col :span="12">
                            <el-card class="metric-card">
                                <template #header>均方误差 (MSE)</template>
                                <div class="metric-value">{{ metrics.mse }}</div>
                                <div class="metric-desc">值越小表示模型性能越好</div>
                            </el-card>
                        </el-col>
                        <el-col :span="12">
                            <el-card class="metric-card">
                                <template #header>决定系数 (R²)</template>
                                <div class="metric-value">{{ metrics.r2 }}</div>
                                <div class="metric-desc">结果越接近1表示模型性能越好</div>
                            </el-card>
                        </el-col>
                    </el-row>

                    <!-- 预测 vs 真实值对比图表（ECharts） -->
                    <el-card class="chart-card">
                        <template #header>预测值与真实值对比</template>
                        <div class="chart-container">
                            <div ref="chartRef" class="echart" />
                        </div>
                    </el-card>

                    <!-- 模型参数配置表单 （动态生成当前模型的params）-->
                    <el-card class="params-card">
                        <template #header>模型参数配置</template>
                        <el-form :model="modelParams" class="params-form">
                            <el-row :gutter="20">
                                <!-- 动态渲染参数表单项（适配不同模型的参数） -->
                                <el-col :span="8" v-for="(value, key) in modelParams" :key="key">
                                    <el-form-item :label="key.replace(/_/g, ' ')">
                                        <!-- 显示参数值（保持原样式） -->
                                        <el-input :value="value" readonly class="param-input" />
                                    </el-form-item>
                                </el-col>
                            </el-row>
                        </el-form>
                    </el-card>

                    <!-- 保存模型区域 -->
                    <el-card class="save-card">
                        <template #header>保存模型</template>
                        <el-form class="save-form">
                            <el-row :gutter="20" align="middle">
                                <el-col :span="6">
                                    <el-form-item label="选择要保存的模型">
                                        <el-select v-model="selectedModel" placeholder="请选择">
                                            <el-option v-for="item in availableModels" :key="item.value"
                                                :label="item.label" :value="item.value" />
                                        </el-select>
                                    </el-form-item>
                                </el-col>
                                <el-col :span="2">
                                    <el-button type="success" @click="saveSelectedModel">保存选中模型</el-button>
                                </el-col>
                            </el-row>
                        </el-form>
                    </el-card>

                    <!-- 底部操作按钮 -->
                    <div class="bottom-buttons">
                        <el-button type="default" @click="goBack">返回参数配置</el-button>
                        <el-button type="primary" style="float: right;">新的训练任务</el-button>
                    </div>
                </div>
            </section>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted, watch, nextTick, toRaw } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { DataAnalysis } from '@element-plus/icons-vue';
import * as echarts from 'echarts'; // 引入ECharts
import { ElMessage, ElLoading } from 'element-plus';
import { confirmSaveModel } from '@/api/datatrain';
import { useStore } from 'vuex';

// 初始化store实例
const store = useStore();

// 路由参数
const route = useRoute();
const router = useRouter();
const modelName = ref('');
const trainingResult = ref(null); // 后端返回的完整数据

// 加载态 & 核心数据（初始化空值，后续动态填充）
const isLoading = ref(true);
const currentTab = ref(''); // 当前选中的模型标签（如"xgboost"）
const metrics = ref({ mse: '', r2: '' }); // 指标数据（MSE、R²）
const predictionData = ref({ samples: [], predicted: [], actual: [] }); // 预测vs真实值
const modelParams = ref({}); // 当前模型的参数
const availableModels = ref([]); // 可用模型列表
const selectedModel = ref(''); // 选中的模型（用于保存）
const chartRef = ref(null);
const bestModelType = ref(''); // 最优模型类型
const recommendDescription = ref(''); // 推荐模型描述（带高亮）
const token = ref(''); // 存储模型的唯一标识


// 初始化ECharts（基于predictionData动态渲染）
const initEcharts = () => {
    if (!chartRef.value) return;

    // 销毁已有实例
    if (window.chartInstance) window.chartInstance.dispose();

    const chart = echarts.init(chartRef.value);
    window.chartInstance = chart;

    const option = {
        xAxis: { type: 'category', data: predictionData.value.samples },
        yAxis: { type: 'value' },
        series: [
            {
                name: '预测值',
                type: 'bar',
                data: predictionData.value.predicted,
                itemStyle: { color: '#4285F4' }
            },
            {
                name: '真实值',
                type: 'bar',
                data: predictionData.value.actual,
                itemStyle: { color: '#34C759' }
            }
        ],
        grid: { left: '5%', right: '5%', bottom: '10%', containLabel: true }
    };
    chart.setOption(option);

    // 监听窗口resize
    window.addEventListener('resize', () => chart.resize());
};


// 根据选中的模型更新页面数据（核心方法）
const updateModelData = (modelData) => {
    // 验证模型数据完整性
    if (!modelData || !modelData.pre_data || !modelData.true_data) {
        console.error('模型数据不完整:', modelData);
        return;
    }

    // 更新评估指标
    metrics.value = {
        mse: modelData.mse ? modelData.mse.toFixed(4) : 'N/A',
        r2: modelData.r2_score ? modelData.r2_score.toFixed(4) : 'N/A'
    };

    // 更新预测 vs 真实值数据
    predictionData.value = {
        samples: modelData.pre_data.map((_, i) => `样本${i + 1}`),
        predicted: modelData.pre_data,
        actual: modelData.true_data
    };

    // 更新模型参数（格式化参数名，如将下划线转为空格）
    modelParams.value = Object.entries(modelData.params || {})
        .reduce((formatted, [key, value]) => {
            formatted[key.replace(/_/g, ' ')] = value;
            return formatted;
        }, {});

    // 重新渲染图表
    nextTick(initEcharts);
};


// Tab切换事件（根据标签更新数据）
const handleTabChange = (tab) => {
    const tabName = tab.name || tab.paneName || tab.key;
    const matchedModel = availableModels.value.find(m => m.value === tabName);

    if (matchedModel) {
        updateModelData(matchedModel.rawData);
    } else {
        console.error(`未找到模型数据: ${tabName}`);
        ElMessage.warning(`未找到模型 ${tabName} 的数据`);
    }
};


// 初始化页面数据（从trainingResult提取）
const initPageData = () => {
    if (!trainingResult.value) return;

    const { best_model_type, evaluation_results, token } = trainingResult.value;
    bestModelType.value = best_model_type;

    // 设置推荐描述，使用HTML标签实现高亮
    recommendDescription.value = `根据训练结果，<span class="highlight-model">${best_model_type}</span>表现最佳，建议保存此模型。`;

    // 生成可用模型列表（兼容不同格式的模型键名）
    availableModels.value = Object.entries(evaluation_results)
        .map(([modelKey, modelData]) => {
            // 处理模型键名可能存在的格式问题（如大小写、空格）
            const normalizedKey = String(modelKey).trim();
            const isBest = normalizedKey === best_model_type;

            return {
                label: isBest ? `${normalizedKey} (推荐)` : normalizedKey,
                value: normalizedKey,
                rawData: modelData, // 缓存原始模型数据，避免重复查找
                isBest: isBest // 标记是否为最优模型
            };
        })
        .filter(model => model.value); // 过滤无效模型

    // 初始化默认选中项 - 确保选中最优模型
    if (availableModels.value.length > 0) {
        // 查找最优模型
        const bestModel = availableModels.value.find(m => m.isBest);
        // 如果找到最优模型则选中，否则选第一个
        const defaultModel = bestModel || availableModels.value[0];
        currentTab.value = defaultModel.value;
        selectedModel.value = defaultModel.value;

        // 加载默认模型数据
        updateModelData(defaultModel.rawData);
    } else {
        console.error('未找到有效模型数据');
        ElMessage.warning('未找到可用的模型训练结果');
    }
};


// 保存模型（使用token）
const saveSelectedModel = async () => {
    if (!token.value) {
        ElMessage.warning('模型标识不存在，无法保存');
        return;
    }
    if (!selectedModel.value) {
        ElMessage.warning('请选择要保存的模型');
        return;
    }

    const loading = ElLoading.service({
        lock: true,
        text: '正在保存模型...',
        background: 'rgba(0, 0, 0, 0.7)'
    });

    try {
        const requestData = {
            token: token.value.trim(),
            model_type: selectedModel.value.trim(),
        };

        console.log('发送保存请求参数:', requestData);
        const response = await confirmSaveModel(requestData);

        // 只有后端返回success状态才更新Vuex
        if (response.status === 'success') {
            store.commit('model/ADD_DATA_MODEL', {
                name: modelName.value,
                type: selectedModel.value,
                timestamp: new Date().getTime(),
                config: {
                    parameters: Object.keys(modelParams.value),
                    bestModel: bestModelType.value,
                },
            });
        }

    } catch (error) {
        // 这里的错误信息已经在confirmSaveModel中处理过，仅做日志记录
        console.error('保存模型流程错误:', error.message);
    } finally {
        loading.close();
    }
};

// 返回参数配置页
const goBack = () => {
    router.push('DataDriveParameterConfig'); // 替换为实际路由
};

// 页面加载完成后执行
onMounted(() => {
    // 1. 获取并保存模型名称
    modelName.value = route.query.modelName || '未命名模型';

    // 2. 获取并解析后端返回的完整训练结果
    try {
        const trainingResultStr = route.query.trainingResult;
        if (!trainingResultStr) {
            throw new Error('未接收到训练结果数据');
        }

        // 解析后端返回的JSON数据
        trainingResult.value = JSON.parse(trainingResultStr);
        // 关键：从训练结果中提取 token 并赋值
        token.value = trainingResult.value.token;  // 确保这里正确赋值
        console.log('后端返回的完整训练结果:', trainingResult.value);

        // 验证核心数据结构是否完整
        if (!trainingResult.value.evaluation_results) {
            throw new Error('训练结果缺少 evaluation_results 字段');
        }
        if (!trainingResult.value.best_model_type) {
            throw new Error('训练结果缺少 best_model_type 字段');
        }

        // 验证 token 格式（示例：假设 token 是字符串且不为空）
        if (typeof token.value !== 'string' || token.value.trim() === '') {
            throw new Error('获取的 token 格式无效');
        }

        // 初始化页面数据（必须在DOM就绪后执行）
        nextTick(() => {
            initPageData();
        });

    } catch (error) {
        console.error('解析训练结果失败:', error);
        ElMessage.error(`数据加载失败: ${error.message}`);
    } finally {
        isLoading.value = false;
    }
});


</script>

<style lang="scss" scoped>
.model-training-result {
    height: calc(100vh - 60px);
    width: 100%;
    padding: 20px;
    box-sizing: border-box;
}

.full-width-panel {
    width: 100%;
    height: 100%;
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
    display: flex;
    flex-direction: column;
}

.header-bar {
    display: flex;
    align-items: center;
    padding: 14px 20px;
    border-bottom: 2px solid #e6e9ed;
    background-color: #f8fafc;
    border-radius: 8px 8px 0 0;

    .header-icon {
        color: #1677ff;
        font-size: 20px;
        margin-right: 10px;
        background-color: #e6f3ff;
        padding: 6px;
        border-radius: 6px;
    }

    .main-title {
        font-size: 18px;
        font-weight: 600;
        color: #2c3e50;
        letter-spacing: 0.5px;
    }
}

.recommend-alert {
    margin: 16px 20px;

    // 高亮模型名称的样式
    .highlight-model {
        color: #ff6900;
        font-weight: bold;
        font-size: 15px;
        padding: 0 3px;
        border-radius: 3px;
        background-color: #fff7e6;
    }
}

.model-tabs {
    margin: 0 20px;
}

.results-section {
    flex: 1;
    padding: 20px;
    overflow: auto;
}

.results-content {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

/* 指标卡片样式 */
.metrics-cards {
    .metric-card {
        .el-card__header {
            font-size: 16px;
            font-weight: 600;
        }

        .metric-value {
            font-size: 24px;
            font-weight: bold;
            color: #ff6900;
            margin: 10px 0;
        }

        .metric-desc {
            font-size: 14px;
            color: #666;
        }
    }
}

/* 图表卡片样式 */
.chart-card {
    .chart-container {
        .echart {
            height: 300px;
            /* 必须设置高度，否则ECharts不显示 */
            width: 100%;
        }
    }
}

/* 参数表单 & 保存区域样式 */
.params-card,
.save-card {
    .el-card__header {
        font-size: 16px;
        font-weight: 600;
    }

    .params-form,
    .save-form {
        padding: 20px;
    }
}

/* 底部按钮 */
.bottom-buttons {
    margin-top: 20px;

    .el-button {
        margin-right: 10px;
    }
}
</style>