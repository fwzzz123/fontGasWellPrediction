<template>
    <el-container>
        <!-- 顶部导航 -->
        <el-header class="header">
            <div class="nav-container">
                <el-dropdown v-for="(group, index) in navGroups" :key="'navgroup-' + index" trigger="hover"
                    class="nav-group">
                    <div class="group-trigger">
                        <el-icon class="group-icon">
                            <component :is="group.icon" />
                        </el-icon>
                        <span class="group-title">{{ group.title }}</span>
                    </div>
                    <template #dropdown>
                        <el-dropdown-menu>
                            <el-dropdown-item v-for="(item, i) in group.items" :key="i" @click="handleCommand(item)">
                                <el-icon class="item-icon">
                                    <component :is="item.icon" />
                                </el-icon>
                                {{ item.label }}
                            </el-dropdown-item>
                        </el-dropdown-menu>
                    </template>
                </el-dropdown>
            </div>
        </el-header>

        <el-container>
            <!-- 侧边栏 -->
            <el-aside class="sidebar">
                <div class="sidebar-header">
                    <h3>数据查询</h3>
                </div>

                <div class="query-panel">
                    <!-- 选项卡导航 -->
                    <div class="tab-nav">
                        <div v-for="tab in tabs" :key="tab.id" :class="{ 'active-tab': activeTab === tab.id }"
                            @click="activeTab = tab.id">
                            <el-button type="text">{{ tab.label }}</el-button>
                        </div>
                    </div>

                    <!-- 选项卡内容 -->
                    <div class="tab-content">
                        <!-- 快速查询 -->
                        <div v-show="activeTab === 'quick'">
                            <p class="placeholder-text">快速查询功能开发中...</p>
                        </div>

                        <!-- 高级查询 -->
                        <div v-show="activeTab === 'advanced'">
                            <div class="filter-section">
                                <!-- 过滤项 -->
                                <div v-for="(filter, index) in filtersConfig" :key="index" class="filter-item">
                                    <label class="filter-label">{{ filter.label }}</label>
                                    <component :is="filter.component" v-model="filters[filter.model]"
                                        v-bind="filter.props" />
                                </div>

                                <!-- 数值范围 -->
                                <div class="range-group">
                                    <div class="range-item">
                                        <label class="range-label">测井孔隙度(%)</label>
                                        <div class="range-inputs">
                                            <el-input-number v-model="filters.porosityMin" :min="0" :max="2103" />
                                            <span class="separator">-</span>
                                            <el-input-number v-model="filters.porosityMax" :min="0" :max="2103" />
                                        </div>
                                    </div>

                                    <div class="range-item">
                                        <label class="range-label">测井渗透率(mD)</label>
                                        <div class="range-inputs">
                                            <el-input-number v-model="filters.permeabilityMin" :min="0" :max="19000" />
                                            <span class="separator">-</span>
                                            <el-input-number v-model="filters.permeabilityMax" :min="0" :max="19000" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <!-- 操作按钮 -->
                            <el-button type="primary" class="query-button" @click="handleQuery">
                                执行查询
                            </el-button>

                            <!-- 分组选择 -->
                            <div class="group-section">
                                <h4 class="group-title">我的分组</h4>
                                <el-checkbox-group v-model="selectedGroups">
                                    <el-checkbox v-for="group in presetGroups" :key="group" :label="group" />
                                </el-checkbox-group>
                            </div>
                        </div>
                    </div>
                </div>
            </el-aside>

            <!-- 主内容区 -->
            <el-main class="main-content">
                <div class="result-area">
                    <p class="result-placeholder">查询结果展示区</p>
                </div>
            </el-main>
        </el-container>
        <el-dialog ref="uploadDialog" :title="dialogConfig.title" v-model="dialogConfig.visible" width="30%">
            <el-upload class="upload-container" drag action="" :auto-upload="false" :on-change="handleUpload"
                :show-file-list="false" :disabled="uploading" :accept="dialogConfig.acceptType">
                <el-icon class="el-icon--upload">
                    <Upload />
                </el-icon>
                <div class="el-upload__text">
                    将文件拖到此处或 <em>点击上传</em>
                </div>
                <template #tip>
                    <div class="el-upload__tip">
                        支持格式：{{ dialogConfig.acceptType }}，文件大小不超过10MB
                    </div>
                </template>
            </el-upload>
            <div v-if="uploading" class="upload-progress">
                <el-progress :percentage="100" status="success" :stroke-width="2" :format="() => '解析中...'" />
            </div>
        </el-dialog>
    </el-container>
</template>

<script>
import {
    Folder,
    Search,
    DataAnalysis,
    Operation,
    Upload,
    Files,
    Grid,
    List
} from '@element-plus/icons-vue'

export default {
    data() {
        return {
            navGroups: [
                {
                    title: '数据集',
                    icon: Folder,
                    items: [
                        { label: '保存数据', icon: Folder },
                        { label: '导入测井数据', icon: Upload },
                        { label: '导入录井数据', icon: Files },
                        { label: '导入地质参数', icon: List }
                    ]
                },
                {
                    title: '查询工具',
                    icon: Search,
                    items: [
                        { label: '参数计算器', icon: Search },
                        { label: '查询模板', icon: Files }
                    ]
                },
                {
                    title: '分析工具',
                    icon: DataAnalysis,
                    items: [
                        { label: '对比分析', icon: DataAnalysis },
                        { label: '聚类分析', icon: Grid }
                    ]
                },
                {
                    title: '视图切换',
                    icon: Operation,
                    items: [
                        { label: '数据视图', icon: Grid },
                        { label: '数据列表', icon: List }
                    ]
                }
            ],
            tabs: [
                { id: 'quick', label: '快速查询' },
                { id: 'advanced', label: '高级查询' }
            ],
            filtersConfig: [
                {
                    label: '目标类型',
                    component: 'el-select',
                    model: 'targetType',
                    props: {
                        placeholder: '油气田',
                        options: [{ label: '油气田', value: 'oil' }]
                    }
                },
                {
                    label: '数据来源',
                    component: 'el-select',
                    model: 'dataSource',
                    props: {
                        placeholder: '数据湖',
                        options: [{ label: '数据湖', value: 'data-lake' }]
                    }
                }
            ],
            activeTab: 'quick',
            filters: {
                targetType: 'oil',
                dataSource: 'data-lake',
                porosityMin: 0,
                porosityMax: 2103,
                permeabilityMin: 0,
                permeabilityMax: 19000
            },
            dialogConfig: {
                visible: false,
                title: '',
                acceptType: ''
            },
            uploading: false,
            selectedGroups: [],
            presetGroups: ['数据湖', '自定义']
        }
    },
    methods: {
        handleCommand(item) {
            const configMap = {
                '导入测井数据': { title: '测井数据导入 (.las)', type: '.las' },
                '导入录井数据': { title: '录井数据导入 (.xls, .xlsx)', type: '.xls,.xlsx' },
                '导入地质参数': { title: '地质参数导入 (.txt)', type: '.txt' }
            };

            if (configMap[item.label]) {
                this.dialogConfig = {
                    visible: true,
                    ...configMap[item.label]
                }
            }
        },
        handleQuery() {
            console.log('查询参数:', this.filters)
        },
        handleUpload(file) {
            const isValid = this.beforeUpload(file);
            if (!isValid) return false;
            this.uploading = true;
            setTimeout(() => {
                this.uploading = false;
                this.$message.success('上传成功');
                this.dialogConfig.visible = false;
            }, 2000);
            return false;
        },
        beforeUpload(file) {
            const validTypes = this.dialogConfig.acceptType.split(',')
                .map(t => t.trim().toLowerCase());
            const isValidType = validTypes.some(t =>
                file.name.toLowerCase().endsWith(t)
            );
            const isLt10M = file.size / 1024 / 1024 < 10;

            if (!isValidType) {
                this.$message.error(`请选择${this.dialogConfig.acceptType}格式文件`);
                return false;
            }
            if (!isLt10M) {
                this.$message.error('文件大小不能超过10MB');
                return false;
            }
            return true;
        }
    }
}
</script>
<style scoped>
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

/* 顶部导航同步 */
.header {
    height: 90px !important;
    border-bottom: 2px solid #ebeef5;
    background: white;
    display: flex;
    align-items: center;
}

/* 同步顶部导航容器样式 */
.nav-container {
    display: flex;
    height: 100%;
    align-items: center;
    justify-content: center;
}

/* 同步侧边栏查询面板间距 */
.query-panel {
    margin-top: 5px;
    padding: 5px;

}

/* 同步过滤项间距 */
.filter-item {
    margin-bottom: 18px;
}

.filter-label {
    display: block;
    margin-bottom: 8px;
    font-size: 13px;
    color: #606266;
}

/* 同步数值范围输入框样式 */
.range-inputs {
    display: flex;
    align-items: center;
    gap: 8px;
}

.separator {
    color: #909399;
    margin: 0 5px;
}

/* 同步分组选择标题样式 */
.group-title {
    font-size: 14px;
    color: #303133;
    margin-bottom: 12px;
}

/* 增强导航栏交互效果 */
.nav-group:hover .group-trigger {
    background: #f5f7fa;
    border-radius: 6px;
    transition: all 0.3s;
}

/* 优化下拉菜单样式 */
.el-dropdown-menu {
    border: 1px solid #ebeef5 !important;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1) !important;
}

.el-dropdown-menu__item {
    padding: 10px 16px !important;
    transition: background 0.2s;
}

.el-dropdown-menu__item:hover {
    background: #f5f7fa !important;
    color: #409EFF !important;
}

/* 增强选项卡交互效果 */
.tab-nav>div {
    background: #f5f7fa;
    border-radius: 6px 6px 0 0;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.tab-nav>div.active-tab {
    background: white;
    box-shadow: 0 -2px 6px rgba(0, 0, 0, 0.05);
    color: #409EFF;
    transform: translateY(-1px);
}

.tab-nav>div:not(.active-tab):hover {
    background: #e6e9ed;
    color: #606266;
}

/* 增强输入组件样式 */
.filter-item .el-select,
.filter-item .el-input-number {
    width: 100%;
    --el-input-hover-border-color: #c0c4cc;
    --el-input-focus-border-color: #409EFF;
}

.range-inputs .el-input-number {
    flex: 1;
    --el-input-number-border-radius: 4px;
}

/* 统一按钮视觉层次 */
.query-button {
    letter-spacing: 1px;
    font-weight: 500;
    transition: all 0.3s;
    border-radius: 4px;
}

/* 增强分组选择样式 */
.group-section {
    margin-top: 20px;
    padding-top: 15px;
    border-top: 1px solid #ebeef5;
}

.el-checkbox {
    margin-right: 25px;
    --el-checkbox-text-color: #606266;
}

.el-checkbox:hover {
    --el-checkbox-text-color: #409EFF;
}

.sidebar {
    width: 300px;
    height: calc(100vh - 110px);
    margin: 10px;
    border: 2px solid #ebeef5;
    box-shadow: 2px 0 8px rgba(0, 0, 0, 0.1);
    background: white;
}

.main-content {
    height: 100vh;
    margin: 10px 10px 10px 0;
    border: 2px solid #ebeef5;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.result-area {
    height: 100%;
    background: white;
    border-radius: 6px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.nav-group {
    margin-right: 30px;
    height: 100%;
}

.group-trigger {
    height: 100%;
    padding: 8px 12px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
}

.group-icon {
    font-size: 24px;
    margin-bottom: 8px;
}

.group-title {
    font-size: 14px;
    color: #606266;
}

.sidebar-header {
    padding: 15px;
    border-bottom: 1px solid #ebeef5;
}

.query-panel {
    padding: 15px;
}

.tab-nav {
    display: flex;
    gap: 0;
    /* 移除间隙 */
    border-bottom: none;
    height: 50px;
    /* 新增高度 */
}

.tab-nav>div {
    flex: 1;
    /* 等分宽度 */
    height: 100%;
    padding: 0;
    /* 移除内边距 */
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 6px 6px 0 0;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.tab-nav .el-button {
    width: 100%;
    height: 100%;
    line-height: 100px;
    /* 垂直居中 */
    font-size: 16px;
    text-align: center;
    border-radius: 6px 6px 0 0;
}

.active-tab {
    border-bottom: 2px solid #409EFF !important;
    color: #409EFF;
}

.tab-nav .el-button:hover {
    color: #409EFF;
    background: transparent;
}

.query-button {
    width: 100%;
    margin: 15px 0;
    padding: 12px 0;
}

.query-button:hover {
    background-color: #409EFF;
    color: white;
}

.item-icon {
    font-size: 16px;
    margin-right: 8px;
}

.upload-container {
    margin: 20px 0;
}
</style>