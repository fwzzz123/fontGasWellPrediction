<template>
    <div class="geology-configurator">
        <div class="config-panel full-width-panel">
            <!-- 顶部大标题 -->
            <div class="header-bar">
                <el-icon class="header-icon">
                    <DataAnalysis />
                </el-icon>
                <h2 class="main-title">特征优化选择</h2>
            </div>

            <!-- 加载状态 -->
            <div v-if="isLoading" class="loading-container">
                <el-loading-spinner class="loading-spinner"></el-loading-spinner>
                <p class="loading-text">加载特征数据中...</p>
            </div>

            <!-- 错误状态 -->
            <div v-if="hasError" class="error-container">
                <el-icon class="error-icon">
                    <WarningFilled />
                </el-icon>
                <p class="error-text">{{ errorMessage }}</p>
            </div>

            <!-- 特征内容区域（数据加载完成后显示） -->
            <div v-else class="features-content-wrapper">
                <!-- 系统推荐特征展示区 - 固定大小方框 -->
                <section class="features-box recommended-features-box">
                    <div class="features-header">
                        <span class="features-label">系统推荐特征</span>
                        <span class="feature-count">({{ systemRecommendedFeatures.length }})</span>
                    </div>
                    <div class="features-content">
                        <el-checkbox-group v-model="localSelectedFeatures" class="checkbox-group">
                            <el-checkbox v-for="feature in systemRecommendedFeatures" :key="feature" :value="feature"
                                class="feature-item">
                                <span class="feature-text">
                                    {{ feature }}
                                    <span class="recommended-tag">推荐</span>
                                </span>
                            </el-checkbox>
                        </el-checkbox-group>
                        <div v-if="systemRecommendedFeatures.length === 0" class="empty-placeholder">
                            暂无系统推荐特征
                        </div>
                    </div>
                </section>

                <!-- 所有特征展示区 - 固定大小方框 -->
                <section class="features-box all-features-box">
                    <div class="features-header">
                        <span class="features-label">所有特征</span>
                        <span class="feature-count">({{ allFeatures.length }})</span>
                    </div>
                    <div class="features-content">
                        <el-checkbox-group v-model="localSelectedFeatures" class="checkbox-group">
                            <el-checkbox v-for="feature in allFeatures" :key="feature" :value="feature"
                                :class="{ 'is-recommended': systemRecommendedFeatures.includes(feature) }"
                                class="feature-item">
                                <span class="feature-text">
                                    {{ feature }}
                                    <span v-if="systemRecommendedFeatures.includes(feature)"
                                        class="recommended-tag">推荐</span>
                                </span>
                            </el-checkbox>
                        </el-checkbox-group>
                        <div v-if="allFeatures.length === 0" class="empty-placeholder">
                            暂无特征数据
                        </div>
                    </div>
                </section>

                <!-- 底部按钮区域 -->
                <div class="button-container">
                    <el-button type="default" size="large" @click="handleBack" class="back-button">
                        <el-icon class="button-icon">
                            <ArrowLeft />
                        </el-icon>
                        返回特征选择
                    </el-button>
                    <el-button type="primary" size="large" @click="handleGoToParameterConfig" class="next-button"
                        :disabled="localSelectedFeatures.length === 0">
                        继续到参数配置
                        <el-icon class="button-icon">
                            <ArrowRight />
                        </el-icon>
                    </el-button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useStore } from 'vuex'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { DataAnalysis, WarningFilled, ArrowLeft, ArrowRight } from '@element-plus/icons-vue';


// 状态管理与路由
const store = useStore()
const router = useRouter()
const route = useRoute(); // 获取当前路由信息
const wellList = ref([]);
const selectedFeatures = ref([]); // 用于存储从路由接收的用户初始特征

// 状态变量
const isLoading = ref(true) // 加载状态
const hasError = ref(false) // 错误状态
const errorMessage = ref('') // 错误信息
const systemRecommendedFeatures = ref([]) // 系统推荐特征（selected_features）
const allFeatures = ref([]) // 所有特征（all_features）
const localSelectedFeatures = ref([]) // 本地选中的特征（双向绑定）

// 从Vuex获取后端返回的特征数据
const featureOptimizationResult = computed(() => {
    return store.state.model.featureOptimizationResult
})




// 初始化数据
onMounted(() => {
    try {
        // 1. 从路由 query 中解析用户初始特征
        const selectedFeaturesStr = route.query.selectedFeatures;
        if (typeof selectedFeaturesStr === 'string') {
            selectedFeatures.value = JSON.parse(selectedFeaturesStr) || [];
        }
        console.log("[中间页] 接收的用户初始特征（含用户勾选）:", selectedFeatures.value);

        // 2. 解析井列表
        const wellListStr = route.query.wellList;
        if (typeof wellListStr === 'string') {
            wellList.value = JSON.parse(wellListStr) || [];
        }

        // 3. 验证特征数据完整性
        if (!featureOptimizationResult.value) {
            throw new Error('未获取到特征优化数据，请返回上一页重试');
        }
        if (!featureOptimizationResult.value.all_features) {
            throw new Error('特征数据不完整（缺少所有特征）');
        }
        if (!featureOptimizationResult.value.selected_features) {
            throw new Error('特征数据不完整（缺少推荐特征）');
        }

        // 3. 初始化所有特征和系统推荐特征
        allFeatures.value = [...new Set(featureOptimizationResult.value.all_features)];
        systemRecommendedFeatures.value = [...new Set(featureOptimizationResult.value.selected_features)];
        console.log("[中间页] 系统推荐特征:", systemRecommendedFeatures.value);

        // 4. 合并用户初始特征与系统推荐特征（使用修正后的 selectedFeatures.value）
        const userInitialFeatures = selectedFeatures.value || []; // 此处改为从路由解析的值
        const mergedFeatures = [...new Set([...userInitialFeatures, ...systemRecommendedFeatures.value])];
        localSelectedFeatures.value = mergedFeatures;
        console.log("[中间页] 合并后的初始选中特征（用户+推荐）:", localSelectedFeatures.value);

        isLoading.value = false;
    } catch (error) {
        isLoading.value = false;
        hasError.value = true;
        errorMessage.value = error.message;
        console.error('特征数据初始化失败：', error);
    }
});

// 返回上一页
const handleBack = () => {
    router.go(-1)
}

// 继续到参数配置
const handleGoToParameterConfig = () => {
    if (localSelectedFeatures.value.length === 0) {
        ElMessage.warning('请至少选择一个特征');
        return;
    }

    const params = {
        finalFeatures: JSON.stringify(localSelectedFeatures.value),
        recommendedFeatures: JSON.stringify(systemRecommendedFeatures.value),
        // 关键修复：将 props.selectedFeatures 改为从路由解析的 selectedFeatures.value
        originalFeatures: JSON.stringify(selectedFeatures.value),
        wellList: JSON.stringify(wellList.value)
    };

    console.log("[中间页] 传递到参数页的finalFeatures（含用户勾选）:", params.finalFeatures);

    router.push({
        name: 'DataDriveParameterConfig',
        query: params
    });
};


</script>

<style lang="scss" scoped>
.geology-configurator {
    height: calc(100vh - 60px);
    width: 100%;
    padding: 20px;
    box-sizing: border-box;
    overflow: hidden;
}

.full-width-panel {
    width: 100%;
    height: 100%;
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

// 头部样式
.header-bar {
    display: flex;
    align-items: center;
    padding: 14px 20px;
    border-bottom: 2px solid #e6e9ed;
    background-color: #f8fafc;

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
}

// 加载状态样式
.loading-container {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: 16px;
}

.loading-spinner {
    width: 40px;
    height: 40px;
    color: #1677ff;
}

.loading-text {
    color: #64748b;
    font-size: 14px;
}

// 错误状态样式
.error-container {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: 16px;
    padding: 20px;
}

.error-icon {
    font-size: 40px;
    color: #faad14;
}

.error-text {
    color: #f5222d;
    font-size: 14px;
    text-align: center;
    max-width: 500px;
}

// 特征内容容器
.features-content-wrapper {
    display: flex;
    flex-direction: column;
    flex: 1;
    padding: 20px;
    gap: 20px;
    overflow: hidden;
    box-sizing: border-box;
}

// 特征方框样式 - 固定大小
.features-box {
    display: flex;
    flex-direction: column;
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    overflow: hidden;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
    transition: all 0.3s ease;

    &:hover {
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
    }

    // 系统推荐特征方框 - 固定高度
    &.recommended-features-box {
        height: 35%;
        background-color: #f0f7ff;
        border-color: #d6eaff;
    }

    // 所有特征方框 - 固定高度
    &.all-features-box {
        height: calc(65% - 20px); // 减去间距
    }

    .features-header {
        padding: 12px 16px;
        border-bottom: 1px solid #e4e7ed;
        background-color: #fafafa;
        display: flex;
        justify-content: space-between;
        align-items: center;

        .features-label {
            font-size: 16px;
            font-weight: 600;
            color: #2c3e50;
        }

        .feature-count {
            font-size: 14px;
            color: #64748b;
            background-color: #e2e8f0;
            padding: 2px 8px;
            border-radius: 12px;
        }
    }

    .features-content {
        flex: 1;
        padding: 16px;
        overflow-y: auto;

        // 滚动条样式优化
        &::-webkit-scrollbar {
            width: 6px;
        }

        &::-webkit-scrollbar-track {
            background: #f1f1f1;
            border-radius: 10px;
        }

        &::-webkit-scrollbar-thumb {
            background: #ccc;
            border-radius: 10px;
        }

        &::-webkit-scrollbar-thumb:hover {
            background: #aaa;
        }
    }

    .checkbox-group {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
        gap: 12px;
    }

    .feature-item {
        :deep(.el-checkbox) {
            width: 100%;
            padding: 10px 12px;
            border: 1px solid #e4e7ed;
            border-radius: 6px;
            background: white;
            transition: all 0.2s;

            &:hover {
                transform: translateY(-2px);
                box-shadow: 0 4px 12px rgba(64, 158, 255, 0.15);
            }

            &.is-checked {
                background: #e8f3ff;
                border-color: #99ccff;
            }

            // 推荐特征在所有特征区的特殊样式
            &.is-recommended {
                border-color: #91d5ff;
                background-color: #f6ffed;
            }
        }

        .feature-text {
            display: inline-flex;
            align-items: center;
            width: 100%;
            font-size: 14px;
            word-break: break-all; // 处理长特征名换行
        }

        .recommended-tag {
            margin-left: 8px;
            padding: 1px 6px;
            background-color: #409eff;
            color: white;
            font-size: 12px;
            border-radius: 4px;
            white-space: nowrap;
        }
    }

    .empty-placeholder {
        color: #94a3b8;
        font-size: 14px;
        text-align: center;
        padding: 40px 20px;
        font-style: italic;
        border: 1px dashed #e4e7ed;
        border-radius: 6px;
        margin-top: 10px;
    }
}

// 底部按钮区域
.button-container {
    padding: 16px 20px;
    display: flex;
    justify-content: space-between;
    background-color: #f8fafc;
    border-top: 1px solid #eee;
    margin-top: auto;
}

.back-button,
.next-button {
    padding: 10px 24px;
    font-size: 15px;
    display: flex;
    align-items: center;
    gap: 8px;
}

.button-icon {
    font-size: 16px;
}

// 响应式适配
@media (max-width: 768px) {
    .features-box {
        .checkbox-group {
            grid-template-columns: 1fr;
        }

        // 调整移动端方框高度
        &.recommended-features-box {
            height: 30%;
        }

        &.all-features-box {
            height: calc(70% - 20px);
        }
    }

    .button-container {
        flex-direction: column;
        gap: 12px;

        .back-button,
        .next-button {
            width: 100%;
            justify-content: center;
        }
    }
}
</style>
