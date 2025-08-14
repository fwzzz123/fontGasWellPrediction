<template>
    <div class="geology-configurator">
        <!-- 顶部标题区域 -->
        <div class="header-section">
            <div class="header-bar">
                <el-icon class="header-icon">
                    <Position />
                </el-icon>
                <h2 class="main-title">数据驱动模型预测——特征选择</h2>
            </div>
        </div>

        <!-- 下部内容区域 - 包含左右面板和分割线 -->
        <div class="content-container" :style="{ 'grid-template-columns': columns }">
            <!-- 左侧配置面板 - 保留特征选择相关内容 -->
            <div class="config-panel left-panel" ref="leftPanel">
                <section class="config-section">
                    <h3 class="section-title">导入数据</h3>
                    <div class="data-source-control">
                        <!-- 卡片展示区 - 显示主页面勾选的文件夹 -->
                        <div class="selected-folders-card">
                            <div class="card-header">已选文件夹</div>
                            <div class="card-body">
                                <div v-if="selectedFolders.length > 0" class="folder-list">
                                    <div v-for="folder in selectedFolders" :key="folder" class="folder-item">
                                        {{ folder }}
                                    </div>
                                </div>
                                <div v-else class="no-folders">
                                    请在主页面勾选井数据文件夹
                                </div>
                            </div>
                        </div>

                        <div class="import-buttons">
                            <el-button type="primary" size="small" @click="handleImportCurve"
                                :disabled="selectedFolders.length === 0">
                                <el-icon>
                                    <Download />
                                </el-icon>导入
                            </el-button>
                            <el-button type="warning" size="small" @click="clearData" style="margin-left: 10px">
                                <el-icon>
                                    <Delete />
                                </el-icon>清空数据
                            </el-button>
                        </div>
                    </div>
                </section>

                <section class="config-section feature-selection-container">
                    <!-- 特征选择标题与清空按钮容器 -->
                    <div class="section-header">
                        <h3 class="section-title">特征选择</h3>
                        <el-button type="default" size="mini" @click="clearSelectedFeatures"
                            :disabled="selectedFeatures.length <= (showMandatoryFeature ? 1 : 0)">
                            <el-icon>
                                <Close />
                            </el-icon>清空已选特征
                        </el-button>
                    </div>
                    <div class="feature-selection scrollable-features">
                        <el-checkbox-group v-model="selectedFeatures" class="feature-checkbox">
                            <!-- 必选特征：初始井产能（万方/天） -->
                            <el-checkbox v-if="showMandatoryFeature" :value="mandatoryFeature"
                                class="feature-item mandatory-feature" disabled>
                                <span class="feature-label">
                                    {{ mandatoryFeature }}
                                    <span class="mandatory-tag">必选</span>
                                </span>
                            </el-checkbox>

                            <!-- 其他可选特征（已过滤文件夹相关特征） -->
                            <el-checkbox v-for="item in filteredFieldComments" :key="item.field" :value="item.comment"
                                :class="{ 'recommended': recommendedFeatures.includes(item.comment) }"
                                class="feature-item">
                                <span class="feature-label">
                                    {{ item.comment }}
                                    <span v-if="recommendedFeatures.includes(item.comment)"
                                        class="recommended-tag">推荐</span>
                                </span>
                            </el-checkbox>
                        </el-checkbox-group>
                    </div>
                </section>
            </div>

            <!-- 分割线 -->
            <div class="splitter" @mousedown="startDrag(0, $event)"></div>

            <!-- 右侧面板 - 仅保留数据预览和底部按钮 -->
            <div class="config-panel combined-right-panel" ref="rightPanel">
                <!-- 数据预览区域 -->
                <section class="config-section data-preview-section">
                    <h3 class="section-title">数据预览</h3>
                    <div class="feature-stats">
                        <span>选中特征：{{ selectedFeatureCount }}</span>
                        <span>符合条件的井数：{{ matchingWellCount }}</span>
                        <span>总井数：{{ totalWellCount }}</span>
                        <span>导入文件夹：{{ importedFolders.length }}</span>
                    </div>

                    <!-- 表格容器 - 高度占右侧3/4 -->
                    <div class="table-container">
                        <el-table :data="rows" border class="custom-table minimal-table" style="width: 100%"
                            :header-cell-style="headerStyle" :cell-style="cellStyle">
                            <!-- 文件夹列 -->
                            <el-table-column prop="folderName" label="文件夹" min-width="120" align="center" fixed="left">
                                <template #default="{ row }">
                                    {{ row.folderName || '-' }}
                                </template>
                            </el-table-column>

                            <!-- 井ID列（统一使用wellId字段） -->
                            <el-table-column prop="wellId" label="井ID" min-width="150" align="center" fixed="left">
                                <template #default="{ row }">
                                    {{ row.wellId || '-' }}
                                </template>
                            </el-table-column>

                            <!-- 特征列 -->
                            <el-table-column v-for="col in tableColumns" :key="col.prop" :prop="col.prop"
                                :label="col.label" min-width="150" align="center">
                                <template #default="{ row }">
                                    {{ row[col.prop] || '-' }}
                                </template>
                            </el-table-column>
                        </el-table>
                    </div>

                    <!-- 底部按钮区域 -->
                    <div class="bottom-button-container">
                        <el-button type="primary" size="large" @click="navigateToModelRecommend"
                            :disabled="!selectedFeatures.length || matchingWellCount === 0" :loading="isNavigating">
                            <span class="button-content">
                                <span class="button-text">下一步：模型推荐</span>
                                <span class="arrow-right"></span>
                            </span>
                        </el-button>
                    </div>
                </section>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, reactive, computed, onBeforeUnmount, onMounted, nextTick, watch, onBeforeMount } from 'vue'
import { Download, Delete, Close, Position } from '@element-plus/icons-vue'
import { useStore } from 'vuex'
import { ElMessage } from 'element-plus'
import { useRouter, useRoute } from 'vue-router'
import { fetchWellFolders, fetchWellInfoByNames, getWellsByFolder } from '@/api/download'
import { getFieldComments, queryByFeatures, selectFeatures } from '@/api/datatrain'

const router = useRouter()
const route = useRoute()
const store = useStore()
const columns = ref('1fr 8px 2fr')   // 动态列宽
const activeSplitter = ref(0)
const isDragging = ref(false)
const startX = ref(0)
const startWidths = ref([0, 0, 0])
const featureToFieldMap = ref({});
const tableColumns = ref([]);
const originalWellData = ref([]);
const featureCache = ref({});
const isLoading = ref(false);
const STORAGE_KEY = 'geologyConfigState';
const selectedFeatureCount = ref(0);
const matchingWellCount = ref(0);  //符合条件的井数（筛选后）
const totalWellCount = ref(0);  // 总井数（导入的全部井）
const WELL_ID_KEY = 'wellId';  // 字段名与表格数据保持一致
const recommendedFeatures = ref([]);
const isFiltering = ref(false);
const featureLoaded = ref([]);
const filteredFeaturesResult = ref(null);


// 存储导入的文件夹及其顺序
const importedFolders = ref([]);
// 存储带文件夹信息的完整井数据（与originalWellData保持一致）
const wellDataWithFolder = ref([]);

// 从Vuex获取主页面勾选的文件夹
const selectedFolders = ref([]);

const featureToField = ref({
    "初始井产能（万方/天）": "capacityInit"
    // 可以添加其他需要映射的特征
});

const isNavigating = ref(false); // 控制按钮加载状态

const leftPanel = ref(null)
const rightPanel = ref(null)
const fieldComments = ref([])

// 必选特征设置
const mandatoryFeature = ref("初始井产能（万方/天）");
const showMandatoryFeature = ref(false); // 控制必选特征是否显示（存在于特征列表中时）


// 分页和表格数据
const currentPage = ref(1)
const pageSize = ref(14)
const features = ref(['', '', '', '', '', ''])
const selectedFeatures = ref([])
const rows = ref(Array(10).fill({}))

// 过滤后的字段注释（排除文件夹相关特征和必选特征）
const filteredFieldComments = computed(() => {
    return fieldComments.value.filter(item => {
        // 排除文件夹相关特征
        const isFolderRelated = item.comment.includes('文件夹') ||
            item.field.includes('folder') ||
            item.comment.includes('目录') ||
            item.comment.includes('路径');

        // 排除必选特征（已单独处理）
        const isMandatory = item.comment === mandatoryFeature.value;
        return !isFolderRelated && !isMandatory;
    });
});

// 表格样式
const headerStyle = ({ rowIndex }) => ({
    backgroundColor: '#f8fafc',
    borderBottom: '2px solid #e2e8f0',
    fontSize: '13px',
    color: '#64748b'
})

const cellStyle = ({ rowIndex }) => ({
    backgroundColor: rowIndex % 2 === 0 ? '#ffffff' : '#f8fafc',
    borderBottom: '1px solid #e2e8f0',
    fontSize: '13px',
    color: '#475569'
})

// 状态保存与恢复
const saveAllState = () => {
    const stateToSave = {
        originalWellData: originalWellData.value,
        selectedFeatures: selectedFeatures.value,
        featureCache: featureCache.value,
        rows: rows.value,
        tableColumns: tableColumns.value,
        currentPage: currentPage.value,
        pageSize: pageSize.value,
        columns: columns.value,
        importedFolders: importedFolders.value
    };

    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch (error) {
        console.error('保存状态失败:', error);
    }
};
const restoreAllState = () => {
    try {
        const storedData = sessionStorage.getItem(STORAGE_KEY);
        if (!storedData) return false;

        const parsedData = JSON.parse(storedData);

        importedFolders.value = parsedData.importedFolders || [];
        wellDataWithFolder.value = parsedData.originalWellData || [];
        originalWellData.value = parsedData.originalWellData || [];

        let restoredFeatures = parsedData.selectedFeatures || [];

        // 关键修复：如果恢复后没有数据，清空选中特征
        if (originalWellData.value.length === 0) {
            restoredFeatures = [];
        } else if (!restoredFeatures.includes(mandatoryFeature.value)) {
            restoredFeatures = [mandatoryFeature.value, ...restoredFeatures];
        }
        selectedFeatures.value = restoredFeatures;

        featureCache.value = parsedData.featureCache || {};
        rows.value = parsedData.rows || Array(10).fill({ folderName: '-', wellId: '-' });
        tableColumns.value = parsedData.tableColumns || [];
        currentPage.value = parsedData.currentPage || 1;
        pageSize.value = parsedData.pageSize || 14;
        columns.value = parsedData.columns || '3fr 8px 2fr';

        totalWellCount.value = originalWellData.value.length;
        const validWellsInTable = rows.value.filter(row => row.wellId && row.wellId !== '-').length;
        matchingWellCount.value = validWellsInTable;
        selectedFeatureCount.value = selectedFeatures.value.length;

        if (selectedFeatures.value.length > 0 && fieldComments.value.length > 0 && originalWellData.value.length > 0) {
            const cacheKey = selectedFeatures.value.sort().join(',');
            if (featureCache.value[cacheKey]) {
                processResponse(featureCache.value[cacheKey], selectedFeatures.value);
            }
        }

        return true;
    } catch (error) {
        console.error('恢复状态失败:', error);
        return false;
    }
};

const isStateRestored = ref(false);

// 字段注释查询
const getFeatureComment = (field) => {
    const item = fieldComments.value.find(c => c.field === field);
    return item?.comment || field;
};

// 导入井数据 - 修改为处理多个文件夹
const handleImportCurve = async () => {
    try {
        if (selectedFolders.value.length === 0) {
            ElMessage.warning('请先在主页面选择文件夹');
            return;
        }

        // 关键：从Vuex获取主页面勾选的井ID列表
        const checkedWellIds = store.state.model.selectedWells || [];
        if (checkedWellIds.length === 0) {
            ElMessage.warning('请在主页面勾选需要导入的井数据');
            return;
        }

        // 重置导入文件夹记录
        importedFolders.value = [];
        wellDataWithFolder.value = [];
        originalWellData.value = [];

        // 按顺序收集所有选中文件夹的井数据（仅保留勾选的井）
        for (const folder of selectedFolders.value) {
            importedFolders.value.push(folder);
            const allWellNames = await getWellsByFolder(folder); // 获取文件夹下所有井名

            // 关键：过滤出勾选的井（只保留在checkedWellIds中的井）
            const checkedWellNames = allWellNames.filter(wellName =>
                checkedWellIds.includes(wellName)
            );

            if (checkedWellNames.length === 0) {
                ElMessage.info(`文件夹"${folder}"中没有勾选的井数据，已跳过`);
                continue;
            }

            // 只获取勾选井的详细信息
            const wellData = await fetchWellInfoByNames(checkedWellNames);
            // 为每个井添加文件夹信息
            const wellDataWithFolderInfo = wellData.map(well => ({
                ...well,
                folderName: folder,
                wellId: well.wellId || well.id || well.name // 确保wellId与勾选的ID一致
            }));
            wellDataWithFolder.value.push(...wellDataWithFolderInfo);
        }

        if (wellDataWithFolder.value.length === 0) {
            ElMessage.warning('所有选中的文件夹中均没有勾选的井数据');
            return;
        }

        // 后续逻辑保持不变，但基于过滤后的井数据初始化
        originalWellData.value = wellDataWithFolder.value;
        selectedFeatures.value = [mandatoryFeature.value];

        // 初始化计数（过滤后的数据）
        totalWellCount.value = originalWellData.value.length;
        matchingWellCount.value = totalWellCount.value; // 初始状态显示全部勾选的井
        selectedFeatureCount.value = selectedFeatures.value.length;

        // 加载字段注释（保持不变）
        const allFieldComments = await getFieldComments() || [];
        fieldComments.value = allFieldComments.filter(c => c.field !== 'wellId');
        showMandatoryFeature.value = fieldComments.value.some(
            item => item.comment === mandatoryFeature.value
        );

        if (!showMandatoryFeature.value) {
            ElMessage.warning(`警告：未找到必选特征"${mandatoryFeature.value}"`);
        }

        if (!selectedFeatures.value.includes(mandatoryFeature.value)) {
            selectedFeatures.value = [mandatoryFeature.value, ...selectedFeatures.value];
        }

        // 初始化表格数据（仅包含勾选的井）
        const newRows = wellDataWithFolder.value.map(well => ({
            folderName: well.folderName,
            wellId: well.wellId,
        }));

        while (newRows.length < 10) {
            newRows.push({ folderName: '-', wellId: '-' });
        }
        rows.value = newRows;
        tableColumns.value = [];

        store.commit('model/setWellData', wellDataWithFolder.value);
        saveData({
            originalWellData: originalWellData.value,
            selectedFeatures: selectedFeatures.value,
            featureCache: featureCache.value,
            rows: rows.value,
            tableColumns: tableColumns.value,
            importedFolders: importedFolders.value
        });

        ElMessage.success(`成功导入 ${importedFolders.value.length} 个文件夹，共 ${wellDataWithFolder.value.length} 口勾选的井`);

    } catch (error) {
        console.error('数据导入失败:', error);
        ElMessage.error(`导入失败: ${error.message}`);
    }
};

// 清空所有数据 - 修复计数重置逻辑
const clearData = () => {
    // 清除选中的特征
    selectedFeatures.value = [];

    // 清除表格数据
    rows.value = Array(10).fill({ folderName: '-', wellId: '-' });

    // 清除原始井数据
    originalWellData.value = [];
    wellDataWithFolder.value = [];
    importedFolders.value = [];

    // 清除特征缓存
    featureCache.value = {};

    // 重置表格列
    tableColumns.value = [];

    // 关键修复：重置计数为0
    selectedFeatureCount.value = 0;
    matchingWellCount.value = 0;
    totalWellCount.value = 0;

    // 清除存储的状态
    sessionStorage.removeItem(STORAGE_KEY);

    ElMessage.success('数据已清空');
};

// 清空已选特征（保留必选特征）
const clearSelectedFeatures = () => {
    const newSelected = showMandatoryFeature.value
        ? [mandatoryFeature.value]
        : [];
    selectedFeatures.value = newSelected;
    ElMessage.success('已清空选中的特征');
};

const filterOutWellId = (comments) => {
    return comments.filter(c => c.field !== 'wellId');
};

// 监听选中特征变化 - 修复筛选时的计数逻辑
watch(selectedFeatures, async (newVal) => {
    try {
        const mandatory = mandatoryFeature.value;
        // 确保必选特征始终存在
        if (!newVal.includes(mandatory) && showMandatoryFeature.value) {
            selectedFeatures.value = [...new Set([mandatory, ...newVal])];
            return;
        }

        // 更新选中特征计数
        selectedFeatureCount.value = newVal.length;
        isLoading.value = true;

        // 获取有效井ID列表
        const validWells = originalWellData.value.filter(well =>
            well.wellId && well.wellId !== '-'
        );
        const uniqueWellIds = [...new Set(validWells.map(well => well.wellId))];
        const totalWells = uniqueWellIds.length;

        // 关键修复：当没有选择特征时，显示全部井数
        if (newVal.length === 0) {
            rows.value = validWells.map(well => ({
                folderName: well.folderName,
                wellId: well.wellId
            }));
            // 补充空行
            while (rows.value.length < 10) {
                rows.value.push({ folderName: '-', wellId: '-' });
            }
            matchingWellCount.value = totalWells; // 无筛选条件时显示全部
            tableColumns.value = [];
            isLoading.value = false;
            return;
        }

        // 构建特征列
        const featureColumns = newVal.map(feature => ({
            label: feature,
            prop: feature,
            align: 'center'
        }));
        tableColumns.value = featureColumns;

        // 检查缓存
        const cacheKey = newVal.sort().join(',');
        if (featureCache.value[cacheKey]) {
            processResponse(featureCache.value[cacheKey], newVal);
            isLoading.value = false;
            return;
        }

        // 调用接口获取筛选后的数据
        const requestParams = {
            wellIds: uniqueWellIds,
            commentFeatures: newVal
        };
        const response = await queryByFeatures(requestParams);
        featureCache.value[cacheKey] = response;
        processResponse(response, newVal);

        saveData({
            originalWellData: originalWellData.value,
            selectedFeatures: newVal,
            featureCache: featureCache.value,
            rows: rows.value,
            tableColumns: tableColumns.value
        });
    } catch (error) {
        console.error('请求失败:', error);
        ElMessage.error(`数据加载失败: ${error.message}`);
    } finally {
        isLoading.value = false;
    }
}, { deep: true });

// 处理响应数据 - 修复筛选后的计数逻辑
const processResponse = (response, newVal) => {
    const filteredWells = response || [];

    // 关键修复：从接口返回数据计算符合条件的井数
    matchingWellCount.value = filteredWells.length;

    // 构建带文件夹信息的行数据
    const newRows = filteredWells.map(well => {
        const originalWell = wellDataWithFolder.value.find(w => w.wellId === well.wellId);
        const row = {
            folderName: originalWell?.folderName || '-',
            wellId: well.wellId || '-'
        };
        newVal.forEach(feature => {
            const field = featureToFieldMap.value[feature] || feature;
            row[feature] = well[field] !== undefined ? well[field] : '-';
        });
        return row;
    });

    // 补充空行
    while (newRows.length < 10) {
        const emptyRow = { folderName: '-', wellId: '-' };
        newVal.forEach(feature => {
            emptyRow[feature] = '-';
        });
        newRows.push(emptyRow);
    }

    // 更新表格列和数据
    const featureColumns = newVal.map(feature => ({
        label: feature,
        prop: feature,
        align: 'center'
    }));
    tableColumns.value = featureColumns;
    rows.value = newRows;

    // 双重校验：确保计数与表格数据一致
    const actualValidRows = rows.value.filter(row => row.wellId && row.wellId !== '-').length;
    if (actualValidRows !== matchingWellCount.value) {
        console.warn('计数校验不一致，已自动修正', {
            calculated: matchingWellCount.value,
            actual: actualValidRows
        });
        matchingWellCount.value = actualValidRows;
    }
};

// 数据存储相关
const restoreData = () => {
    try {
        const storedData = sessionStorage.getItem(STORAGE_KEY);
        if (storedData) {
            return JSON.parse(storedData);
        }
        return null;
    } catch (error) {
        console.error('恢复数据失败:', error);
        return null;
    }
};

const saveData = (data) => {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
        console.error('保存数据失败:', error);
    }
};

// 分割线拖动
const startDrag = (index, e) => {
    activeSplitter.value = 0
    isDragging.value = true
    const containerRect = document.querySelector('.content-container').getBoundingClientRect()
    startX.value = e.clientX - containerRect.left

    startWidths.value = [
        leftPanel.value?.offsetWidth || 0,
        rightPanel.value?.offsetWidth || 0
    ]

    document.addEventListener('mousemove', onDrag)
    document.addEventListener('mouseup', stopDrag)
}

const onDrag = (e) => {
    if (!isDragging.value) return

    const containerRect = document.querySelector('.content-container').getBoundingClientRect()
    const containerWidth = containerRect.width
    const delta = e.clientX - containerRect.left - startX.value

    const [initialLeft] = startWidths.value
    const newLeft = Math.max(
        300,
        Math.min(
            initialLeft + delta,
            containerWidth - 400 - 8
        )
    )

    columns.value = `${newLeft}px 8px ${containerWidth - newLeft - 8}px`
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

// 导航到特征优化页面
const goToFeatureOptimization = async () => {
    try {
        // 点击后立即设置加载状态
        isNavigating.value = true;

        const mandatory = mandatoryFeature.value;
        // 再次验证必选特征是否在初始选择中
        if (!selectedFeatures.value.includes(mandatory)) {
            selectedFeatures.value = [...new Set([mandatory, ...selectedFeatures.value])];
        }

        // 确认跳转前的 selectedFeatures
        console.log("[DataDrive.vue] 跳转前的用户选中特征:", selectedFeatures.value);
        console.log("[第一个页] 传递到中间页的selectedFeatures:", selectedFeatures.value);

        if (matchingWellCount.value === 0) {
            ElMessage.warning('没有符合条件的井数据');
            isNavigating.value = false; // 关闭加载状态
            return;
        }

        // 2.准备接口所需参数
        const wellList = rows.value
            .filter(row => {
                // 过滤条件：井ID存在且不为'-'
                return row[WELL_ID_KEY] && row[WELL_ID_KEY] !== '-';
            })
            .map(row => row[WELL_ID_KEY]);  // 提取正确的井ID字段

        // 3. 新增参数校验，确保井列表不为空
        if (wellList.length === 0) {
            ElMessage.warning('未找到有效的井数据，请检查表格内容');
            isNavigating.value = false;
            return;
        }

        const params = {
            well_list: wellList,
            features_list: selectedFeatures.value
        };

        console.log('调用selectFeatures接口，参数：', params);  // 此时well_list应为非空数组

        // 调用接口
        const response = await selectFeatures(params);

        // 打印返回数据到控制台
        console.log('selectFeatures接口返回数据：', response);

        // 将返回数据保存到Vuex中，供跳转后的页面使用
        store.commit('model/setFeatureOptimizationResult', response.data);

        // 传递当前页面的关键参数到DataDriveSelect页面
        router.push({
            name: 'DataDriveSelect',
            query: {
                selectedFeatures: JSON.stringify(selectedFeatures.value), // 确保包含必选特征
                wellList: JSON.stringify(wellList)
            }
        });

    } catch (error) {
        console.error('导航失败:', error);
        ElMessage.error(`导航失败: ${error.message}`);
    } finally {
        // 无论成功失败都关闭加载状态
        isNavigating.value = false;
    }
}

// 导航至模型推荐页面
const navigateToModelRecommend = async () => {  // 方法名与模板绑定一致
    try {
        isNavigating.value = true;

        const mandatory = mandatoryFeature.value;
        if (!selectedFeatures.value.includes(mandatory)) {
            selectedFeatures.value = [...new Set([mandatory, ...selectedFeatures.value])];
        }

        if (matchingWellCount.value === 0) {
            ElMessage.warning('没有符合条件的井数据');
            isNavigating.value = false;
            return;
        }

        const wellList = rows.value
            .filter(row => row[WELL_ID_KEY] && row[WELL_ID_KEY] !== '-')
            .map(row => row[WELL_ID_KEY]);

        if (wellList.length === 0) {
            ElMessage.warning('未找到有效的井数据，请检查表格内容');
            isNavigating.value = false;
            return;
        }

        const params = {
            well_list: wellList,
            features_list: selectedFeatures.value
        };

        const response = await selectFeatures(params);
        store.commit('model/setFeatureOptimizationResult', response.data);

        // 修正路由目标为DataPredictModelRecommend
        router.push({
            name: 'DataPredictModelRecommend',  // 改为目标页面的路由名称
            query: {
                selectedFeatures: JSON.stringify(selectedFeatures.value),
                wellList: JSON.stringify(wellList)
            }
        });

    } catch (error) {
        console.error('导航失败:', error);
        ElMessage.error(`导航失败: ${error.message}`);
    } finally {
        isNavigating.value = false;
    }
};

onBeforeMount(() => {
    isStateRestored.value = restoreAllState();
    // 从Vuex获取主页面勾选的文件夹
    const folders = store.state.model.selectedWellFolders || [];
    selectedFolders.value = folders;
    if (!isStateRestored.value) {
        columns.value = '1fr 8px 2fr';
    }
});

onMounted(() => {
    if (!isStateRestored.value) {
        restoreAllState();
    }

    const loadFieldComments = async () => {
        try {
            const comments = await getFieldComments() || [];
            fieldComments.value = comments.filter(c => c.field !== 'wellId');

            showMandatoryFeature.value = fieldComments.value.some(
                item => item.comment === mandatoryFeature.value
            );

            if (!showMandatoryFeature.value) {
                ElMessage.warning(`警告：未找到必选特征"${mandatoryFeature.value}"，请检查数据完整性`);
            }

            const fieldToComment = comments.reduce((map, item) => {
                map[item.field] = item.comment;
                return map;
            }, {});

            const commentToField = comments.reduce((map, item) => {
                map[item.comment] = item.field;
                return map;
            }, {});

            featureToFieldMap.value = {
                ...fieldToComment,
                ...commentToField
            };

            features.value = fieldComments.value.map(c => c.field);

            // 关键修复：仅在有数据时才自动添加必选特征
            if (originalWellData.value.length > 0 &&
                !selectedFeatures.value.includes(mandatoryFeature.value) &&
                showMandatoryFeature.value) {
                selectedFeatures.value = [mandatoryFeature.value, ...selectedFeatures.value];
            }

            if (isStateRestored.value && selectedFeatures.value.length > 0 && originalWellData.value.length > 0) {
                const cacheKey = selectedFeatures.value.sort().join(',');
                if (featureCache.value[cacheKey]) {
                    processResponse(featureCache.value[cacheKey], selectedFeatures.value);
                }
            }
        } catch (error) {
            console.error('字段注释加载失败:', error);
        };


        // 新增：监听主页面井勾选状态变化
        store.watch(
            state => state.model.selectedWells,
            (newCheckedWells) => {
                // 如果当前已有导入的数据，提示用户重新导入
                if (originalWellData.value.length > 0) {
                    ElMessage.info('井数据勾选状态已更新，请重新导入以应用最新选择');
                }
            },
            { deep: true }
        );
    };

    loadFieldComments();

    nextTick(() => {
        if (leftPanel.value && rightPanel.value) {
            startWidths.value = [
                leftPanel.value.offsetWidth,
                rightPanel.value.offsetWidth
            ];
        }
    });

    // 监听Vuex中主页面勾选的文件夹变化
    store.watch(
        state => state.model.selectedWellFolders,
        (newFolders) => {
            selectedFolders.value = newFolders || [];
        },
        { deep: true }
    );

    // 监听表格数据变化，实时更新计数（最终保障）
    watch(rows, (newRows) => {
        const validWells = newRows.filter(row => row.wellId && row.wellId !== '-').length;
        if (validWells !== matchingWellCount.value) {
            console.log('表格数据变化，自动修正计数', {
                old: matchingWellCount.value,
                new: validWells
            });
            matchingWellCount.value = validWells;
        }
    }, { deep: true });
});

watch([
    originalWellData,
    selectedFeatures,
    featureCache,
    rows,
    tableColumns,
    currentPage,
    pageSize,
    columns,
    importedFolders
], () => {
    saveAllState();
}, { deep: true });


// 确保必选特征被正确处理
watch(selectedFeatures, async (newVal) => {
    // 关键修复：无数据时直接返回，不执行任何逻辑
    if (originalWellData.value.length === 0) {
        return;
    }

    try {
        const mandatory = mandatoryFeature.value;
        if (!newVal.includes(mandatory) && showMandatoryFeature.value) {
            selectedFeatures.value = [...new Set([mandatory, ...newVal])];
            return;
        }

        selectedFeatureCount.value = newVal.length;
        isLoading.value = true;

        const validWells = originalWellData.value.filter(well =>
            well.wellId && well.wellId !== '-'
        );
        const uniqueWellIds = [...new Set(validWells.map(well => well.wellId))];
        const totalWells = uniqueWellIds.length;

        if (totalWells === 0) {
            rows.value = Array(10).fill({ folderName: '-', wellId: '-' });
            tableColumns.value = [];
            matchingWellCount.value = 0;
            isLoading.value = false;
            return;
        }

        if (newVal.length === 0) {
            rows.value = validWells.map(well => ({
                folderName: well.folderName,
                wellId: well.wellId
            }));
            while (rows.value.length < 10) {
                rows.value.push({ folderName: '-', wellId: '-' });
            }
            matchingWellCount.value = totalWells;
            tableColumns.value = [];
            isLoading.value = false;
            return;
        }

        const featureColumns = newVal.map(feature => ({
            label: feature,
            prop: feature,
            align: 'center'
        }));
        tableColumns.value = featureColumns;

        const cacheKey = newVal.sort().join(',');
        if (featureCache.value[cacheKey]) {
            processResponse(featureCache.value[cacheKey], newVal);
            isLoading.value = false;
            return;
        }

        const requestParams = {
            wellIds: uniqueWellIds,
            commentFeatures: newVal
        };
        const response = await queryByFeatures(requestParams);
        featureCache.value[cacheKey] = response;
        processResponse(response, newVal);

        saveData({
            originalWellData: originalWellData.value,
            selectedFeatures: newVal,
            featureCache: featureCache.value,
            rows: rows.value,
            tableColumns: tableColumns.value
        });
    } catch (error) {
        console.error('请求失败:', error);
        ElMessage.error(`数据加载失败: ${error.message}`);
    } finally {
        isLoading.value = false;
    }
}, { deep: true });

// 监听 selectedFeatures 变化时打印
watch(selectedFeatures, (newVal) => {
    console.log("用户当前选中的特征（含必选）:", newVal);
}, { deep: true });

onBeforeUnmount(() => {
    saveAllState();
    document.removeEventListener('mousemove', onDrag);
    document.removeEventListener('mouseup', stopDrag);
});
</script>

<style lang="scss" scoped>
.geology-configurator {
    width: 100%;
    height: calc(100vh - 60px);
    min-height: 600px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    padding: 20px;
    box-sizing: border-box;
    background-color: #f5f7fa;

    // 顶部标题区域
    .header-section {
        flex: 0 0 auto;
        margin-bottom: 0; // 移除底部间隔

        .header-bar {
            display: flex;
            align-items: center;
            padding: 14px 20px;
            border-bottom: 2px solid #e6e9ed;
            background-color: #f8fafc;
            border-radius: 8px 8px 0 0;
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
    }

    // 下部内容区域
    .content-container {
        flex: 1;
        display: grid;
        grid-template-columns: 1fr 8px 2fr;
        overflow: hidden;
        min-height: 0;
    }

    .splitter {
        width: 8px;
        background: #ebeef5;
        cursor: col-resize;
        transition: background 0.3s;
        position: relative;
        z-index: 10;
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
        height: 100%;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        background: white;
        padding: 20px;
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
        position: relative;
        box-sizing: border-box;

        // 左侧面板样式
        &.left-panel {
            gap: 16px;
            border-radius: 0 0 0 8px;

            .config-section {
                &:first-child {
                    flex: 0 0 auto;
                    padding-bottom: 10px;
                }

                &.feature-selection-container {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    overflow: hidden;
                }
            }
        }

        // 右侧面板样式 - 仅数据预览
        &.combined-right-panel {
            display: flex;
            flex-direction: column;
            height: 100%;
            overflow: hidden;
            border-radius: 0 0 8px 0;

            .data-preview-section {
                display: flex;
                flex-direction: column;
                flex: 1;
                overflow: hidden;
            }
        }
    }

    // 特征选择标题与按钮容器样式
    .section-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 16px;
        padding-bottom: 8px;
        border-bottom: 1px solid #eee;

        .section-title {
            margin-bottom: 0;
            padding-bottom: 0;
            border-bottom: none;
        }
    }

    // 左侧特征选择区域 - 可滚动
    .scrollable-features {
        flex: 1;
        overflow-y: auto;
        min-height: 0;
        max-height: calc(100% - 30px);

        // 自定义滚动条样式
        &::-webkit-scrollbar {
            width: 6px;
        }

        &::-webkit-scrollbar-track {
            background: #f1f1f1;
            border-radius: 3px;
        }

        &::-webkit-scrollbar-thumb {
            background: #c1c1c1;
            border-radius: 3px;
        }

        &::-webkit-scrollbar-thumb:hover {
            background: #a8a8a8;
        }
    }

    // 特征选择区域样式
    .feature-selection {
        overflow-x: auto;
        padding: 12px;
        background: #f8fafc;
        border-radius: 8px;

        :deep(.el-checkbox-group) {
            display: grid !important;
            grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
            gap: 65px;
            padding: 16px;
        }

        .feature-item {
            margin: 0 !important;

            :deep(.el-checkbox) {
                width: 100%;
                margin: 0;
                padding: 12px;
                border: 1px solid #e4e7ed;
                border-radius: 6px;
                background: white;
                transition: all 0.2s;

                &:hover {
                    transform: translateY(-3px);
                    box-shadow: 0 6px 16px rgba(64, 158, 255, 0.2);
                    background-color: #f8fbff;
                }
            }

            :deep(.is-checked) {
                background: #e8f3ff;
                box-shadow: 0 4px 12px rgba(64, 158, 255, 0.1);
            }
        }

        // 必选特征样式
        .mandatory-feature {
            :deep(.el-checkbox) {
                background-color: #fff8e6 !important;
                border-color: #ffc107 !important;
                cursor: not-allowed;

                &.is-checked {
                    background-color: #fff3cd !important;
                }
            }

            .mandatory-tag {
                display: inline-block;
                margin-left: 6px;
                padding: 1px 4px;
                background-color: #ff9800;
                color: white;
                font-size: 10px;
                border-radius: 3px;
                vertical-align: middle;
            }
        }
    }

    // 表格容器 - 占右侧3/4高度
    .table-container {
        flex: 0 0 calc(80% - 30px);
        overflow: hidden;
        margin-bottom: 15px;
        border-radius: 6px;
        border: 1px solid #ebeef5;

        :deep(.el-table) {
            height: 100% !important;
            display: flex;
            flex-direction: column;

            :deep(.el-table__fixed-left) {
                box-shadow: 2px 0 6px rgba(0, 0, 0, 0.06);
            }
        }

        :deep(.el-table__body-wrapper) {
            overflow-y: auto !important;
            flex: 1;
        }
    }

    // 计数标签样式
    .feature-stats {
        display: flex;
        gap: 16px;
        align-items: center;
        font-size: 14px;
        color: #475569;
        margin-bottom: 16px;
        flex-wrap: wrap;
        padding: 8px 0;

        span {
            padding: 4px 8px;
            background: #f8fafc;
            border-radius: 4px;
        }
    }

    // 底部按钮容器 - 上移调整
    .bottom-button-container {
        flex: none;
        padding: 15px 20px;
        margin-top: auto;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        box-sizing: border-box;
    }

    // 底部按钮样式
    .bottom-button-container .el-button {
        padding: 10px 28px;
        font-size: 15px;
        width: 100%;
        max-width: 300px;

        .button-content {
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .arrow-right {
            display: inline-block;
            width: 14px;
            height: 14px;
            border-top: 2px solid white;
            border-right: 2px solid white;
            transform: rotate(45deg);
            transition: transform 0.3s ease;
        }

        &:hover .arrow-right {
            transform: rotate(45deg) translateX(3px);
        }
    }

    // 通用样式
    .section-title {
        color: #2c3e50;
        font-size: 16px;
        margin-bottom: 16px;
        padding-bottom: 8px;
        border-bottom: 1px solid #eee;
    }

    .minimal-table {
        :deep(.el-table__header) {
            th {
                border-right: none !important;

                &.is-leaf {
                    border-bottom: 2px solid #e2e8f0;
                }
            }
        }

        :deep(.el-table__body) {
            td {
                border-right: none !important;
                border-bottom: 1px solid #e2e8f0;

                &:hover {
                    background-color: #f1f5f9 !important;
                }
            }
        }

        :deep(.el-table__empty-block) {
            border-bottom: 1px solid #e2e8f0;

            &:after {
                content: '暂无数据';
                color: #94a3b8;
            }
        }
    }

    .feature-item.recommended {
        background-color: #e8f3ff !important;
        border-color: #409eff !important;
        box-shadow: 0 2px 8px rgba(64, 158, 255, 0.2);

        .recommended-tag {
            display: inline-block;
            margin-left: 6px;
            padding: 1px 4px;
            background-color: #409eff;
            color: white;
            font-size: 10px;
            border-radius: 3px;
            vertical-align: middle;
        }
    }

    // 数据导入区域样式
    .data-source-control {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
    }

    // 文件夹卡片样式
    .selected-folders-card {
        width: 100%;
        border: 1px solid #e4e7ed;
        border-radius: 8px;
        overflow: hidden;
        transition: all 0.2s;

        &:hover {
            border-color: #409eff;
            box-shadow: 0 2px 12px rgba(64, 158, 255, 0.1);
        }

        .card-header {
            padding: 10px 16px;
            background-color: #f5f7fa;
            border-bottom: 1px solid #e4e7ed;
            font-weight: 500;
            color: #1f2329;
            font-size: 14px;
        }

        .card-body {
            padding: 12px 16px;
            max-height: 180px;
            overflow-y: auto;

            .folder-list {
                display: flex;
                flex-direction: column;
                gap: 6px;
            }

            .folder-item {
                padding: 6px 10px;
                background-color: #f8fafc;
                border-radius: 4px;
                font-size: 13px;
                color: #4e5969;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }

            .no-folders {
                color: #909399;
                text-align: center;
                padding: 15px 0;
                font-size: 13px;
                background-color: #fafafa;
                border-radius: 4px;
            }
        }
    }

    .import-buttons {
        display: flex;
        justify-content: flex-start;
        align-items: center;
    }

    @media (max-width: 1200px) {
        .config-panel {
            min-width: 280px !important;
        }
    }
}
</style>
