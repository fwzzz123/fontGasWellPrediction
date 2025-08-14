<template>
    <div class="geology-configurator">
        <div class="config-panel full-width-panel">
            <!-- 顶部大标题 -->
            <div class="header-bar">
                <el-icon class="header-icon">
                    <DataAnalysis />
                </el-icon>
                <h2 class="main-title">模型训练参数配置</h2>
            </div>

            <!-- 滚动内容区（高度不够时出现滚动条） -->
            <div class="content-scroll">
                <!-- 上部：最终训练特征展示 -->
                <section class="features-section">
                    <div class="features-header">
                        <span class="features-label">最终用于训练的特征</span>
                    </div>
                    <div class="features-list">
                        <el-tag v-for="(feature, idx) in trainingFeatures" :key="idx" class="feature-tag" effect="light"
                            :closable="false">
                            {{ feature }}
                        </el-tag>
                    </div>
                </section>

                <!-- 下部：参数配置 -->
                <section class="config-section lower-section">
                    <div class="slider-container">
                        <el-radio-group v-model="trainingMode" size="large">
                            <el-radio-button label="system">系统自己训练</el-radio-button>
                            <el-radio-button label="custom">自定义训练参数</el-radio-button>
                        </el-radio-group>
                    </div>

                    <div class="training-content">
                        <!-- 系统自己训练页面 -->
                        <div v-show="trainingMode === 'system'" class="training-panel">
                            <div class="system-training-panel">
                                <div class="system-training-info">
                                    <el-card class="system-info-card">
                                        <template #header>
                                            <div class="card-header">
                                                <el-icon>
                                                    <Setting />
                                                </el-icon>
                                                <span>系统训练配置</span>
                                            </div>
                                        </template>
                                        <div class="system-info-content">
                                            <div class="vertical-content">
                                                <!-- 勾选框 -->
                                                <div class="checkbox-container">
                                                    <el-checkbox v-model="useGridSearch" class="grid-search-checkbox">
                                                        使用网格搜索优化参数
                                                    </el-checkbox>
                                                </div>

                                                <!-- 模型名称输入框 -->
                                                <div class="model-name-section">
                                                    <div class="model-name-label">模型名称</div>
                                                    <el-input v-model="modelName" placeholder="请输入模型名称" size="large"
                                                        class="model-name-input"></el-input>
                                                </div>

                                                <!-- 按钮区域 -->
                                                <div class="system-training-actions">
                                                    <el-button type="default" icon="ArrowLeft"
                                                        @click="goBackToFeatureSelection">
                                                        返回特征选择与优化
                                                    </el-button>
                                                    <el-button type="primary" icon="ArrowRight"
                                                        @click="startSystemTraining">
                                                        开始训练模型
                                                    </el-button>
                                                </div>
                                            </div>
                                        </div>
                                    </el-card>
                                </div>
                            </div>
                        </div>

                        <!-- 自定义训练参数页面 -->
                        <div v-show="trainingMode === 'custom'" class="training-panel">
                            <el-form label-width="160px" class="custom-form">
                                <!-- 1. 模型选择复选框 -->
                                <el-form-item label="选择要训练的模型（可多选）">
                                    <el-checkbox-group v-model="selectedModels" class="model-select-group">
                                        <el-checkbox label="Linear"></el-checkbox>
                                        <el-checkbox label="RandomForest"></el-checkbox>
                                        <el-checkbox label="Ridge"></el-checkbox>
                                        <el-checkbox label="XGBoost"></el-checkbox>
                                    </el-checkbox-group>
                                </el-form-item>

                                <!-- 2. Linear 模型参数（仅选中时显示） -->
                                <el-form-item label="Linear 模型参数" v-if="selectedModels.includes('Linear')">
                                    <el-form :model="modelParams.Linear" label-width="120px" class="model-param-form">
                                        <el-form-item label="learning_rate">
                                            <el-select v-model="modelParams.Linear.learningRate">
                                                <el-option label="constant" value="constant"></el-option>
                                            </el-select>
                                        </el-form-item>
                                        <el-form-item label="eta0">
                                            <el-input v-model="modelParams.Linear.eta0" type="number" step="0.001"
                                                min="0.0001"></el-input>
                                        </el-form-item>
                                        <el-form-item label="max_iter">
                                            <el-input v-model="modelParams.Linear.maxIter" type="number"
                                                min="100"></el-input>
                                        </el-form-item>
                                        <el-form-item label="tol">
                                            <el-input v-model="modelParams.Linear.tol" type="number" step="0.0001"
                                                min="0.00001"></el-input>
                                        </el-form-item>
                                    </el-form>
                                </el-form-item>

                                <el-divider
                                    v-if="selectedModels.includes('Linear') && (selectedModels.includes('RandomForest') || selectedModels.includes('Ridge') || selectedModels.includes('XGBoost'))"></el-divider>

                                <!-- 3. RandomForest 模型参数（仅选中时显示） -->
                                <el-form-item label="RandomForest 模型参数" v-if="selectedModels.includes('RandomForest')">
                                    <el-form :model="modelParams.RandomForest" label-width="120px"
                                        class="model-param-form">
                                        <el-form-item label="n_estimators">
                                            <el-input v-model="modelParams.RandomForest.nEstimators" type="number"
                                                min="10"></el-input>
                                        </el-form-item>
                                        <el-form-item label="max_depth">
                                            <el-input v-model="modelParams.RandomForest.maxDepth" type="number"
                                                min="1"></el-input>
                                        </el-form-item>
                                        <el-form-item label="min_samples_split">
                                            <el-input v-model="modelParams.RandomForest.minSamplesSplit" type="number"
                                                min="2"></el-input>
                                        </el-form-item>
                                        <el-form-item label="min_samples_leaf">
                                            <el-input v-model="modelParams.RandomForest.minSamplesLeaf" type="number"
                                                min="1"></el-input>
                                        </el-form-item>
                                        <el-form-item label="max_features">
                                            <el-input v-model="modelParams.RandomForest.maxFeatures"></el-input>
                                        </el-form-item>
                                    </el-form>
                                </el-form-item>

                                <el-divider
                                    v-if="selectedModels.includes('RandomForest') && (selectedModels.includes('Ridge') || selectedModels.includes('XGBoost'))"></el-divider>

                                <!-- 4. Ridge 模型参数（仅选中时显示） -->
                                <el-form-item label="Ridge 模型参数" v-if="selectedModels.includes('Ridge')">
                                    <el-form :model="modelParams.Ridge" label-width="120px" class="model-param-form">
                                        <el-form-item label="alpha">
                                            <el-input v-model="modelParams.Ridge.alpha" type="number" step="0.001"
                                                min="0.0001"></el-input>
                                        </el-form-item>
                                        <el-form-item label="learning_rate">
                                            <el-select v-model="modelParams.Ridge.learningRate">
                                                <el-option label="constant" value="constant"></el-option>
                                            </el-select>
                                        </el-form-item>
                                        <el-form-item label="eta0">
                                            <el-input v-model="modelParams.Ridge.eta0" type="number" step="0.001"
                                                min="0.0001"></el-input>
                                        </el-form-item>
                                        <el-form-item label="max_iter">
                                            <el-input v-model="modelParams.Ridge.maxIter" type="number"
                                                min="100"></el-input>
                                        </el-form-item>
                                        <el-form-item label="tol">
                                            <el-input v-model="modelParams.Ridge.tol" type="number" step="0.0001"
                                                min="0.00001"></el-input>
                                        </el-form-item>
                                    </el-form>
                                </el-form-item>

                                <el-divider
                                    v-if="selectedModels.includes('Ridge') && selectedModels.includes('XGBoost')"></el-divider>

                                <!-- 5. XGBoost 模型参数（仅选中时显示） -->
                                <el-form-item label="XGBoost 模型参数" v-if="selectedModels.includes('XGBoost')">
                                    <el-form :model="modelParams.XGBoost" label-width="120px" class="model-param-form">
                                        <el-form-item label="n_estimators">
                                            <el-input v-model="modelParams.XGBoost.nEstimators" type="number"
                                                min="10"></el-input>
                                        </el-form-item>
                                        <el-form-item label="learning_rate">
                                            <el-input v-model="modelParams.XGBoost.learningRate" type="number"
                                                step="0.001" min="0.0001"></el-input>
                                        </el-form-item>
                                        <el-form-item label="max_depth">
                                            <el-input v-model="modelParams.XGBoost.maxDepth" type="number"
                                                min="1"></el-input>
                                        </el-form-item>
                                        <el-form-item label="min_child_weight">
                                            <el-input v-model="modelParams.XGBoost.minChildWeight" type="number"
                                                min="1"></el-input>
                                        </el-form-item>
                                        <el-form-item label="gamma">
                                            <el-input v-model="modelParams.XGBoost.gamma" type="number" step="0.01"
                                                min="0"></el-input>
                                        </el-form-item>
                                        <el-form-item label="subsample">
                                            <el-input v-model="modelParams.XGBoost.subsample" type="number" step="0.01"
                                                min="0.1" max="1"></el-input>
                                        </el-form-item>
                                        <el-form-item label="colsample_bytree">
                                            <el-input v-model="modelParams.XGBoost.colsampleByTree" type="number"
                                                step="0.01" min="0.1" max="1"></el-input>
                                        </el-form-item>
                                    </el-form>
                                </el-form-item>

                                <el-divider v-if="selectedModels.length > 0"></el-divider>

                                <!-- 6. 模型名称 -->
                                <el-form-item label="模型名称">
                                    <el-input v-model="modelName" placeholder="请输入模型名称"></el-input>
                                </el-form-item>

                                <!-- 7. 操作按钮 -->
                                <el-form-item class="action-buttons">
                                    <div class="button-group">
                                        <el-button type="default" icon="ArrowLeft" @click="goBackToFeatureSelection">
                                            返回特征优化
                                        </el-button>
                                        <el-button type="primary" icon="ArrowRight" @click="startCustomTraining">
                                            开始训练模型
                                        </el-button>
                                    </div>
                                </el-form-item>
                            </el-form>
                        </div>
                    </div>
                </section>
            </div>
        </div>

        <!-- 训练中弹窗 -->
        <el-dialog title="模型训练中" v-model="trainingDialogVisible" :close-on-click-modal="false" :show-close="false"
            width="400px" center>
            <div class="training-dialog-content">
                <el-loading :loading="true" text="正在训练模型，请稍候..." class="dialog-loading">
                    <div class="loading-content">
                        <el-icon class="loading-icon">
                            <Loading />
                        </el-icon>
                        <p class="loading-text">模型正在训练中，请耐心等待...</p>
                        <p class="loading-subtext">训练时间取决于数据量和模型复杂度</p>
                    </div>
                </el-loading>
            </div>
            <template #footer>
                <div class="dialog-footer">
                    <el-button type="info" disabled>
                        <el-icon>
                            <Clock />
                        </el-icon>
                        训练进行中
                    </el-button>
                </div>
            </template>
        </el-dialog>
    </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElCheckbox, ElInput, ElTag, ElIcon, ElRadioGroup, ElRadioButton, ElCard, ElButton, ElSelect, ElOption, ElForm, ElFormItem, ElDivider, ElDialog, ElLoading } from 'element-plus';
import { DataAnalysis, Setting, ArrowLeft, ArrowRight, Loading, Clock } from '@element-plus/icons-vue';
import { trainModelBysytm, trainModelByUser } from '@/api/datatrain';
import { ElMessage } from 'element-plus';

const route = useRoute();
const router = useRouter();
const trainingFeatures = ref([]);
const trainingMode = ref('system');
const originalFeatures = ref([]);
const recommendedFeatures = ref([]);
const wellList = ref([]);

const useGridSearch = ref(false);
const modelName = ref('DataModel1');
const trainingDialogVisible = ref(false);

// 自定义训练参数：模型选择 + 参数配置
const selectedModels = ref(['Linear', 'RandomForest', 'Ridge', 'XGBoost']);
const modelParams = reactive({
    Linear: {
        learningRate: 'constant',
        eta0: 0.01,
        maxIter: 1000,
        tol: 0.001
    },
    RandomForest: {
        nEstimators: 200,
        maxDepth: 20,
        minSamplesSplit: 5,
        minSamplesLeaf: 2,
        maxFeatures: 'log2'
    },
    Ridge: {
        alpha: 0.01,
        learningRate: 'constant',
        eta0: 0.01,
        maxIter: 1000,
        tol: 0.001
    },
    XGBoost: {
        nEstimators: 100,
        learningRate: 0.01,
        maxDepth: 3,
        minChildWeight: 3,
        gamma: 0.1,
        subsample: 0.8,
        colsampleByTree: 0.8
    }
});

onMounted(() => {
    try {
        const mandatoryFeature = "初始井产能（万方/天）";
        const originalFeaturesStr = route.query.originalFeatures;
        const recommendedFeaturesStr = route.query.recommendedFeatures;
        const wellListStr = route.query.wellList;
        const finalFeaturesStr = route.query.finalFeatures;

        if (typeof finalFeaturesStr === 'string') {
            trainingFeatures.value = JSON.parse(finalFeaturesStr) || [];
        }

        if (typeof originalFeaturesStr === 'string') {
            originalFeatures.value = JSON.parse(originalFeaturesStr) || [];
            if (!originalFeatures.value.includes(mandatoryFeature)) {
                originalFeatures.value = [...new Set([mandatoryFeature, ...originalFeatures.value])];
            }
        }

        if (typeof recommendedFeaturesStr === 'string') {
            recommendedFeatures.value = JSON.parse(recommendedFeaturesStr) || [];
        }
        if (typeof wellListStr === 'string') {
            wellList.value = JSON.parse(wellListStr) || [];
        }

    } catch (error) {
        console.error('[参数页] 路由参数解析失败:', error);
        ElMessage.error('参数格式错误，请返回特征筛选页重新操作');
    }
});

const goBackToFeatureSelection = () => {
    router.push('/feature-selection');
};

// 开始系统默认训练
const startSystemTraining = async () => {
    try {
        const mandatoryFeature = "初始井产能（万方/天）";
        const featuresList = trainingFeatures.value.filter(f => f !== mandatoryFeature);
        let initialFeatures = [...originalFeatures.value];

        if (!initialFeatures.includes(mandatoryFeature)) {
            initialFeatures = [mandatoryFeature, ...initialFeatures];
        }

        if (!wellList.value.length) { ElMessage.warning('未获取到有效井数据'); return; }
        if (!featuresList.length) { ElMessage.warning('未获取到最终训练特征'); return; }
        if (!initialFeatures.length) { ElMessage.warning('未获取到用户初始特征'); return; }
        const modelNameVal = modelName.value.trim();
        if (!modelNameVal) { ElMessage.warning('请输入模型名称'); return; }

        trainingDialogVisible.value = true;

        const requestParams = {
            well_list: wellList.value,
            features_list: featuresList,
            initial_features: initialFeatures,
            model_name: modelNameVal,
            is_train_by_self: 0,
            is_use_grid: useGridSearch.value ? 1 : 0
        };

        const trainResult = await trainModelBysytm(requestParams);
        trainingDialogVisible.value = false;

        router.push({
            name: 'DataDriveResults',
            query: {
                modelName: modelNameVal,
                trainingResult: JSON.stringify(trainResult),
                isGrid: requestParams.is_use_grid.toString(),
                isCustom: 'false'
            }
        });
    } catch (error) {
        console.error('系统训练失败:', error);
        trainingDialogVisible.value = false;
        ElMessage.error(`训练失败: ${error.message || '未知错误'}`);
    }
};

// 开始自定义训练（调用用户自己训练接口）
const startCustomTraining = async () => {
    try {
        // 验证模型选择
        if (!selectedModels.value.length) {
            ElMessage.warning('请至少选择一个模型进行训练');
            return;
        }

        // 验证模型名称
        const modelNameVal = modelName.value.trim();
        if (!modelNameVal) {
            ElMessage.warning('请输入模型名称');
            return;
        }

        // 显示训练弹窗
        trainingDialogVisible.value = true;

        // 处理特征列表（与系统训练保持一致）
        const mandatoryFeature = "初始井产能（万方/天）";
        const featuresList = trainingFeatures.value.filter(f => f !== mandatoryFeature);

        // 处理初始特征
        let initialFeatures = [...originalFeatures.value];
        if (!initialFeatures.includes(mandatoryFeature)) {
            initialFeatures = [mandatoryFeature, ...initialFeatures];
        }

        // 过滤模型参数，只保留选中的模型
        const filteredModelParams = {};
        selectedModels.value.forEach(model => {
            if (modelParams[model]) {
                // 深拷贝参数对象，避免修改原数据
                const params = { ...modelParams[model] };

                // 针对 XGBoost 的 colsampleByTree 转换为 colsample_bytree
                if (model === 'XGBoost') {
                    // 转换 colsampleByTree -> colsample_bytree
                    if ('colsampleByTree' in params) {
                        params.colsample_bytree = params.colsampleByTree; // 后端需要的键
                        delete params.colsampleByTree; // 删除原驼峰式键
                    }
                }

                filteredModelParams[model] = params;
            }
        });

        // 构造完整参数
        const trainingParams = {
            well_list: wellList.value,
            features_list: featuresList,
            initial_features: initialFeatures,
            model_name: modelNameVal,
            is_train_by_self: 1,
            model_params: filteredModelParams
        };

        // 彻底删除可能存在的is_use_grid属性（防御性编程）
        if ('is_use_grid' in trainingParams) {
            delete trainingParams.is_use_grid;
        }
        console.log("[自定义训练] 发送参数:", trainingParams);

        // 调用用户自己训练接口
        const trainResult = await trainModelByUser(trainingParams);

        // 关闭弹窗
        trainingDialogVisible.value = false;

        // 跳转结果页
        router.push({
            name: 'DataDriveResults',
            query: {
                modelName: modelNameVal,
                trainingResult: JSON.stringify(trainResult),
                isCustom: 'true'
            }
        });

    } catch (error) {
        console.error('自定义训练失败:', error);
        trainingDialogVisible.value = false;
        ElMessage.error(`自定义训练失败: ${error.message || '未知错误'}`);
    }
};
</script>

<style lang="scss" scoped>
.geology-configurator {
    width: 100%;
    height: calc(100vh - 60px);
    /* 适配顶部导航高度 */
    min-height: 600px;
    padding: 20px;
    box-sizing: border-box;
    background-color: #f5f7fa;
    overflow: hidden;
}

.config-panel.full-width-panel {
    width: 100%;
    height: 100%;
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

/* 顶部大标题样式 */
.header-bar {
    display: flex;
    align-items: center;
    padding: 14px 20px;
    border-bottom: 2px solid #e6e9ed;
    background-color: #f8fafc;
}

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
    margin: 0;
}

/* 滚动内容区（高度不够时出现滚动条） */
.content-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 20px;
    box-sizing: border-box;
}

/* 特征展示区样式 */
.features-section {
    padding: 10px 0 20px;
    border-bottom: 1px solid #eee;
    margin-bottom: 20px;
}

.features-header {
    margin-bottom: 12px;
}

.features-label {
    font-size: 14px;
    font-weight: 500;
    color: #475569;
}

.features-list {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    padding: 10px 0;
}

.feature-tag {
    background-color: #e6f3ff;
    color: #1677ff;
    padding: 6px 14px;
    border-radius: 18px;
    font-size: 13px;
    display: flex;
    align-items: center;
    transition: all 0.2s;

    &:hover {
        transform: translateY(-1px);
        box-shadow: 0 1px 6px rgba(64, 158, 255, 0.2);
    }
}

/* 下部参数配置区 */
.lower-section {
    width: 100%;
}

/* 滑块容器样式 */
.slider-container {
    margin-bottom: 20px;
    display: flex;
    justify-content: center;
}

/* 训练内容区域 */
.training-content {
    width: 100%;
}

.training-panel {
    width: 100%;
}

/* 系统训练面板样式 */
.system-training-panel {
    width: 100%;
    display: flex;
    flex-direction: column;
}

.system-training-info {
    flex: 1;
    margin-bottom: 20px;
}

.system-info-card {
    width: 100%;
}

.card-header {
    display: flex;
    align-items: center;
    font-weight: 500;
    color: #333;

    el-icon {
        margin-right: 8px;
    }
}

.system-info-content {
    padding: 20px;
}

/* 垂直排列内容容器 */
.vertical-content {
    display: flex;
    flex-direction: column;
    gap: 24px;
    max-width: 600px;
    margin: 0 auto;
}

/* 勾选框样式 */
.checkbox-container {
    display: flex;
    align-items: center;
    padding: 8px 0;

    .grid-search-checkbox {
        font-size: 14px;
        color: #333;
    }
}

/* 模型名称输入区域样式 */
.model-name-section {
    display: flex;
    flex-direction: column;
    gap: 8px;

    .model-name-label {
        color: #475569;
        font-size: 14px;
        font-weight: 500;
    }

    .model-name-input {
        width: 100%;
    }
}

/* 系统训练按钮区域 */
.system-training-actions {
    display: flex;
    gap: 16px;
    justify-content: center;
    margin-top: 16px;
}

// 自定义训练参数表单核心优化
.custom-form {
    width: 100%;
    padding: 0 20px;
    min-width: 900px;
    box-sizing: border-box;

    .el-form-item {
        &:not(.action-buttons) .el-form-item__label {
            white-space: nowrap !important;
            overflow: visible !important;
            text-overflow: clip !important;
            min-width: auto !important;
            padding-right: 16px;
        }

        .el-form-item__content {
            display: flex;
            justify-content: center;
            width: 100%;
        }
    }

    .model-select-group {
        display: flex;
        gap: 32px;
        flex-wrap: wrap;
        justify-content: center;
        padding: 10px 0;
    }

    .model-param-form {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 24px 60px;
        justify-content: center;
        width: 100%;
        max-width: 1200px;
        margin: 0 auto;
    }

    .model-param-form .el-form-item__label {
        white-space: nowrap !important;
        min-width: auto !important;
        width: auto !important;
        padding-right: 16px;
    }

    .el-input,
    .el-select {
        width: 100%;
        max-width: 200px;
    }

    .el-form-item[label^="Linear"],
    .el-form-item[label^="RandomForest"],
    .el-form-item[label^="Ridge"],
    .el-form-item[label^="XGBoost"] {
        .el-form-item__label {
            min-width: 180px;
            font-size: 15px;
        }
    }

    .action-buttons {
        .button-group {
            justify-content: center;
            gap: 24px;
        }
    }
}

/* 训练中弹窗样式 */
.training-dialog-content {
    padding: 20px 0;
}

.loading-content {
    text-align: center;
    padding: 20px 0;
}

.loading-icon {
    font-size: 48px;
    color: #1677ff;
    margin-bottom: 16px;
    animation: spin 2s linear infinite;
}

.loading-text {
    font-size: 16px;
    color: #333;
    margin-bottom: 8px;
}

.loading-subtext {
    font-size: 14px;
    color: #666;
}

.dialog-loading {
    background-color: transparent !important;
}

.dialog-footer {
    text-align: center;
}

@keyframes spin {
    from {
        transform: rotate(0deg);
    }

    to {
        transform: rotate(360deg);
    }
}

/* 响应式适配（小屏幕下布局调整） */
@media (max-width: 768px) {
    .custom-form {
        min-width: auto;
        padding: 0;
    }

    .model-param-form {
        grid-template-columns: 1fr;
        gap: 16px;
    }

    .el-form-item {
        width: 100%;
    }
}
</style>