<template>
    <el-container>
        <!-- 顶部导航 -->
        <el-header class="header">
            <div class="nav-container">
                <div class="nav-item" v-for="(item, index) in flatNavItems" :key="index"
                    @mouseenter="handleNavHover(index)" @mouseleave="handleNavLeave"
                    @click.stop="item.label === '导入数据' ? null : handleNavClick(item)"
                    :class="{ 'has-submenu': item.label === '导入数据', 'is-active': activeSubMenu === index }">
                    <el-icon class="nav-icon">
                        <component :is="item.icon" />
                    </el-icon>
                    <span class="nav-label">{{ item.label }}</span>

                    <!-- 导入数据悬浮菜单 -->
                    <transition name="el-zoom-in-top">
                        <div v-show="item.label === '导入数据' && activeSubMenu === index" class="import-submenu"
                            @mouseenter="keepSubMenu" @mouseleave="hideSubMenu">
                            <div class="submenu-item" @click="handleImportType('txt')">导入测井解释数据</div>
                            <div class="submenu-item" @click="handleImportType('las')">导入测井曲线数据</div>
                            <div class="submenu-item" @click="handleImportType('pvt')">导入PVT数据</div>
                        </div>
                    </transition>
                </div>
            </div>

        </el-header>
        <input ref="fileInput" type="file" style="display: none" @change="handleFileUpload" multiple>

        <el-container>
            <!-- 侧边栏 -->
            <el-aside class="sidebar">
                <div ref="topSection" class="top-section">
                    <div class="header-box">输 入</div>
                    <div class="inner-box" style="margin:5px;height: calc(100% - 10px)">
                        <div class='input-menu'>
                            <!-- 井数据文件夹列表 -->
                            <div class="menu-item">
                                <div class="menu-header" @click="toggleFolderList">
                                    <div class="solid-triangle" :class="{ 'is-open': isFolderListExpanded }"></div>
                                    <span>井数据</span>
                                    <span v-if="loading.root" class="loading-spinner">⏳</span>
                                </div>

                                <transition name="el-collapse-transition">
                                    <div v-show="isFolderListExpanded" class="sub-menu">
                                        <div v-if="folders.length > 0" class="sub-sub-menu">
                                            <div v-for="(folder, index) in folders" :key="folder.id"
                                                class="well-data-item folder-container"
                                                @contextmenu.prevent="showContextMenu($event, { item: folder, index }, 'folder')">
                                                <!-- 文件夹标题行 -->
                                                <div class="well-data-item" @click.stop="toggleWellList(folder)">
                                                    <div class="checkbox" :class="{ checked: folder.checked }"
                                                        @click.stop="handleCheckboxChange(folder)"></div>
                                                    <span class="file-name">{{ folder.name }}</span>
                                                    <span v-if="folder.loadingWells" class="loading-spinner">⏳</span>
                                                    <div class="solid-triangle"
                                                        :class="{ 'is-open': folder.isWellListExpanded }"></div>
                                                </div>

                                                <!-- 井数据列表 -->
                                                <transition name="el-collapse-transition">
                                                    <div v-show="folder.isWellListExpanded" class="well-sub-menu">
                                                        <div v-if="folder.loadingWells" class="loading-spinner">⏳ 加载中...
                                                        </div>
                                                        <div v-else-if="!folder.wells || folder.wells.length === 0"
                                                            class="empty-message">暂无井数据</div>
                                                        <div v-else class="well-data-list">
                                                            <div v-for="well in folder.wells" :key="well.id"
                                                                class="well-item"
                                                                @contextmenu.prevent="showContextMenu($event, { item: well, folder }, 'well')">
                                                                <div class="checkbox" :class="{ checked: well.checked }"
                                                                    @click.stop="handleWellCheckboxChange(well, folder)">
                                                                </div>
                                                                <span class="well-name">{{ well.name }}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </transition>
                                            </div>
                                        </div>
                                        <div v-else class="empty-message">
                                            暂无文件夹
                                        </div>
                                    </div>
                                </transition>
                            </div>

                            <!-- 其他菜单内容 -->
                            <div v-for="(menu, index) in inputMenus" :key="index" class="menu-item"
                                :class="{ 'is-open': menu.isOpen }">
                                <div class="menu-header" @click="toggleMenu(index)">
                                    <div class="solid-triangle" :class="{ 'is-open': menu.isOpen }"></div>
                                    <span>{{ menu.title }}</span>
                                </div>
                                <transition name="el-collapse-transition">
                                    <div v-show="menu.isOpen" class="sub-menu">
                                        <!-- 子菜单循环 -->
                                        <div v-for="(subMenu, subIndex) in menu.items" :key="subIndex"
                                            class="sub-menu-item">
                                            <div v-if="menu.title === '井数据'" class="well-data-item"
                                                @click.stop="handleSubClick(subMenu)">
                                                <div class="checkbox" :class="{ checked: subMenu.checked }"></div>
                                                <span class="file-name">{{ subMenu.label }}</span>
                                            </div>
                                            <div v-else class="menu-header" @click.stop="toggleSubMenu(subMenu)">
                                                <!-- 全选复选框 -->
                                                <div v-if="subMenu.title === '本地数据'" class="checkbox"
                                                    :class="{ 'checked': subMenu.checkAll }"
                                                    @click.stop="handleCheckAll(subMenu)">
                                                </div>
                                                <div class="solid-triangle" :class="{ 'is-open': subMenu.isOpen }">
                                                </div>
                                                <span>{{ subMenu.title }}</span>
                                            </div>
                                            <transition name="el-collapse-transition">
                                                <div v-show="subMenu.isOpen" class="sub-sub-menu">
                                                    <div v-for="(item, itemIndex) in subMenu.items" :key="itemIndex"
                                                        class="file-item" @click.stop="handleSubClick(item, subMenu)">
                                                        <div class="checkbox" :class="{ checked: item.checked }"></div>
                                                        <span class="file-name">{{ item.label }}</span>
                                                    </div>
                                                </div>
                                            </transition>
                                        </div>
                                    </div>
                                </transition>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 拖拽手柄 -->
                <div ref="dragHandle" class="drag-handle" @mousedown="startResize"></div>

                <!-- 侧边栏模型模块 -->
                <div ref="bottomSection" class="bottom-section">
                    <div class="header-box resizable-header">
                        模 型
                    </div>
                    <div class="inner-box" style="margin:5px;height: calc(100% - 40px)">
                        <div class='input-menu'>
                            <div v-for="(menu, index) in modelMenus" :key="index" class="menu-item"
                                :class="{ 'is-open': menu.isOpen }">
                                <div class="menu-header" @click="toggleModelMenu(index)">
                                    <div class="solid-triangle" :class="{ 'is-open': menu.isOpen }"></div>
                                    <span>{{ menu.title }}</span>
                                </div>
                                <transition name="el-collapse-transition">
                                    <div v-show="menu.isOpen" class="sub-menu">
                                        <div v-for="(item, subIndex) in menu.items" :key="subIndex" class="sub-item"
                                            @click.stop="handleSubClick(item)">
                                            <el-icon class="model-icon">
                                                <component :is="item.icon" />
                                            </el-icon>
                                            {{ item.label }}
                                        </div>
                                    </div>
                                </transition>
                            </div>
                        </div>
                    </div>
                </div>
            </el-aside>

            <!-- 主内容区 -->
            <el-main class="main-content">
                <div class="result-area">
                    <!-- 面包屑导航 -->
                    <div class="tab-container" v-if="activeFunctions.length > 0 || isPersistentBreadcrumbRoute">
                        <draggable v-model="activeFunctions" item-key="path" class="tab-list" @end="onDragEnd">
                            <template #item="{ element, index }">
                                <div class="tab-item" :class="{ 'active': $route.params.tabId === element.tabId }"
                                    @click="switchTab(element)" @mousedown="startDrag(index)">
                                    <span>{{ element.title }}</span>
                                    <el-icon @click.stop="closeTab(index)">
                                        <Close />
                                    </el-icon>
                                    <div class="tab-divider"></div>
                                </div>
                            </template>
                        </draggable>
                    </div>
                    <!-- 结果展示区 -->
                    <el-container class="result-container">
                        <router-view v-if="isMounted" :key="$route.fullPath"></router-view>
                    </el-container>
                </div>
            </el-main>
        </el-container>
        <!-- 右键菜单 -->
        <div v-show="contextMenu.visible" class="context-menu"
            :style="{ top: contextMenu.top + 'px', left: contextMenu.left + 'px' }" @mouseleave="hideContextMenu">
            <div class="menu-item" v-if="contextMenu.target === 'header' || contextMenu.target === 'folder'"
                @click="addNewFolder">
                <span class="menu-icon">📁</span> 新建文件夹
            </div>
            <div class="menu-item" v-if="contextMenu.target === 'folder'" @click="editFolderName">
                <span class="menu-icon">✏️</span> 重命名
            </div>
            <div class="menu-item" v-if="contextMenu.target === 'folder'" @click="deleteFolderHandler">
                <span class="menu-icon">🗑️</span> 删除
            </div>
            <div class="menu-divider"></div>
            <div class="menu-item" @click="hideContextMenu">
                <span class="menu-icon">❌</span> 取消
            </div>
        </div>

        <!-- 编辑对话框 -->
        <div v-if="editDialog.visible" class="modal-overlay" @click.self="editDialog.visible = false">
            <div class="edit-dialog">
                <h3>{{ editDialog.title }}</h3>
                <input type="text" v-model="editDialog.newName" placeholder="请输入文件夹名称" @keyup.enter="confirmEdit"
                    ref="editInput" />
                <div class="dialog-buttons">
                    <button @click="editDialog.visible = false">取消</button>
                    <button @click="confirmEdit" class="primary">确定</button>
                </div>
            </div>
        </div>
    </el-container>
    <TxtImport :visible="showTxtImport" @close="showTxtImport = false" />
    <FileImportModel :visible="showLasImport" @close="showLasImport = false" />
    <PvtImport :visible="showPvtImport" @close="showPvtImport = false" />
</template>

<script>
// 导入图标
import {
    Document, Folder, Upload, DataAnalysis, Operation,
    MagicStick, Position, HelpFilled, ArrowRight, Close,
    FolderAdd, DataBoard
} from '@element-plus/icons-vue'
import draggable from 'vuedraggable'
import { uploadLasFiles } from '@/api/upload.js';
import { ElLoading, ElMessage } from 'element-plus'
import TxtImport from '@/views/data/Import/TxtImport.vue'
import FileImportModel from '@/views/data/Import/FileImportModel.vue'
import PvtImport from '@/views/data/Import/PvtImport.vue'
import DataDrivePredict from '@/views/data/modelChoose/DataDrivePredict.vue'
import { ref, onMounted, markRaw, onBeforeUnmount, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import folderApi from '@/api/folderApi.js'
import { getTrainedModelList } from '@/api/datatrain';

export default {
    name: 'FolderManager',
    components: {
        TxtImport, FileImportModel, PvtImport,
        ArrowRight, Close, draggable, DataDrivePredict
    },
    computed: {
        flatNavItems() {
            return this.navGroups.flatMap(group => group.items)
        },

        isPersistentBreadcrumbRoute() {
            // 判断当前路由是否在目标页面列表中
            return this.persistentBreadcrumbRoutes.includes(this.$route.name);
        },

        modelMenus() {
            return [
                {
                    title: '物理驱动模型',
                    isOpen: this.modelMenuState.physicsOpen,
                    items: [
                        ...(this.$store.state.model.savedModels ?? []).map(m => ({
                            label: m.name,
                            type: 'physics-model',
                            config: m.config,
                            timestamp: m.timestamp,
                            icon: MagicStick
                        })),
                    ].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
                },
                {
                    title: '数据驱动模型',
                    isOpen: this.modelMenuState.dataOpen,
                    items: [
                        // 展示从后端获取的模型和本地保存的模型
                        ...[
                            ...this.$store.state.model.savedDataModels ?? [],
                            ...this.backendDataModels // 后端获取的模型
                        ].map(m => ({
                            label: m.name,
                            type: 'data-model',
                            config: m.config || {},
                            timestamp: m.timestamp,
                            icon: DataBoard
                        })).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
                    ]
                }
            ]
        },
        // 获取已选中的文件夹列表
        selectedFolders() {
            return this.$store.state.model.selectedWellFolders || [];
        }
    },
    watch: {
        selectedWell: {
            handler() {
                this.$nextTick(() => {
                    if (this.$el) {
                        this.updateBreadcrumbHeight();
                    }
                });
            },
            immediate: true
        },
        // 监听选中文件夹变化，同步更新文件夹状态
        selectedFolders: {
            handler(newVal) {
                this.folders.forEach(folder => {
                    folder.checked = newVal.includes(folder.name);
                });
            },
            deep: true
        },

        // 监听路由变化，进入目标页面时初始化
        '$route.name'(newName) {
            if (this.persistentBreadcrumbRoutes.includes(newName)) {
                this.initPersistentBreadcrumb();
            }
        }
    },
    data() {
        return {
            backendDataModels: [], // 存储从后端获取的数据驱动模型
            activeFunctions: [],
            uploadProgress: 0,
            selectedFile: null,
            isUploading: false,
            file: null,
            activeSubMenu: -1,
            dragStartIndex: -1,
            isMounted: false,
            dialogVisible: false,
            selectedFileType: '',
            subMenuTimer: null,
            showTxtImport: false,
            showLasImport: false,
            showPvtImport: false,
            apiBase: '/api',
            folders: [],
            selectedFolder: null,
            selectedWell: null,
            loading: { root: false, modelList: false },
            contextMenu: {
                visible: false,
                top: 0,
                left: 0,
                target: '',
                itemData: null
            },
            editDialog: {
                visible: false,
                oldName: '',
                newName: '',
                title: '',
                itemData: null
            },
            isFolderListExpanded: false,
            activeIndex: '1',
            isResizing: false,
            startY: 0,
            initialTopHeight: 0,
            sidebarHeight: 0,

            // 目标页面路由名称（与路由配置中的name一致）
            persistentBreadcrumbRoutes: [
                'DataDrive',           // 数据驱动特征选择
                'DataDriveSelect',     // 数据驱动特征优化
                'DataDriveParameterConfig', // 数据驱动参数配置
                'DataDriveResults',    // 数据驱动模型训练结果
                'DataDrivePredict',    // 数据驱动预测
                'PhysicalDrive'        // 物理驱动模型
            ],
            // 导航菜单配置
            navGroups: [{
                title: '核心功能',
                icon: Operation,
                items: [
                    { label: '导入数据', icon: DataBoard, type: 'las' },
                    { label: '图表显示', icon: DataAnalysis },
                    { label: '物理驱动模型', icon: MagicStick },
                    { label: '数据驱动模型训练', icon: DataAnalysis, children: [] },
                    { label: '数据驱动模型预测', icon: Position },
                ]
            }],
            // 模型菜单状态
            modelMenuState: {
                isOpen: true,
                physicsOpen: true,
                dataOpen: true
            },
            // 输入菜单配置
            inputMenus: [{
                title: '测井数据',
                isOpen: false,
                items: [{
                    title: '本地数据',
                    isOpen: false,
                    items: []
                }, {
                    title: '数据库',
                    isOpen: false,
                    items: []
                }]
            }, {
                title: '测井解释数据',
                isOpen: false,
                items: [{ label: 'DF1-1-1C', type: 'DF1-1-1C', checked: false }]
            }, {
                title: '地层参数',
                isOpen: false,
                items: [{
                    title: '孔隙度',
                    isOpen: false,
                    items: [{ label: 'DF1-1-1C', type: '孔隙度-DF1-1-1C', checked: false }]
                }, {
                    title: '渗透率',
                    isOpen: false,
                    items: []
                }, {
                    title: '饱和度',
                    isOpen: false,
                    items: []
                }]
            }, {
                title: 'pvt数据',
                isOpen: false,
                items: []
            }, {
                title: '电缆测试数据',
                isOpen: false,
                items: []
            }]
        }
    },
    methods: {
        /**
         * 从卡片移除文件夹
         */
        removeFolder(folderName) {
            const folder = this.folders.find(f => f.name === folderName);
            if (folder) {
                folder.checked = false;
                this.$store.commit('model/REMOVE_SELECTED_FOLDER', folderName);
            }
        },

        /**
         * 获取后端数据驱动模型列表
         */
        async fetchBackendDataModels() {
            this.loading.modelList = true;
            try {
                const response = await getTrainedModelList();
                console.log('后端返回的模型列表:', response);

                // 格式化模型数据
                const formattedModels = [];
                Object.entries(response).forEach(([modelType, modelNames]) => {
                    modelNames.forEach(name => {
                        formattedModels.push({
                            name: name,
                            type: modelType,
                            timestamp: new Date().getTime(),
                            config: {
                                modelType: modelType,
                                parameters: []
                            }
                        });
                    });
                });

                // 去重处理
                const existingNames = this.$store.state.model.savedDataModels.map(m => m.name);
                this.backendDataModels = formattedModels.filter(
                    m => !existingNames.includes(m.name)
                );

                ElMessage.success(`成功加载 ${this.backendDataModels.length} 个数据驱动模型`);
            } catch (error) {
                console.error('获取数据驱动模型列表失败:', error);
                ElMessage.error(`加载模型列表失败: ${error.message || '未知错误'}`);
            } finally {
                this.loading.modelList = false;
            }
        },

        /**
         * 生成唯一ID
         */
        generateId() {
            return Math.random().toString(36).substr(2, 9);
        },

        /**
         * 切换文件夹列表展开/折叠状态
         */
        toggleFolderList() {
            this.isFolderListExpanded = !this.isFolderListExpanded;
        },

        /**
         * 获取文件夹列表
         */
        async fetchFolders() {
            try {
                const folderNames = await folderApi.fetchFolders();
                return folderNames.map(name => ({
                    id: this.generateId(),
                    name: name || '未命名文件夹',
                    type: 'folder',
                    checked: this.selectedFolders.includes(name),
                    createTime: new Date().toISOString(),
                    fileCount: Math.floor(Math.random() * 10),
                    isWellListExpanded: false,
                    wells: [],
                    loadingWells: false
                }));
            } catch (error) {
                throw error;
            }
        },

        /**
         * 创建新文件夹
         */
        async createFolder(folderData) {
            try {
                await folderApi.createFolder(folderData.name);
                return {
                    id: this.generateId(),
                    name: folderData.name,
                    type: 'folder',
                    checked: false,
                    createTime: new Date().toISOString(),
                    fileCount: 0,
                    isWellListExpanded: false,
                    wells: [],
                    loadingWells: false
                };
            } catch (error) {
                throw error;
            }
        },

        /**
         * 更新文件夹名称
         */
        async updateFolder(oldName, newName) {
            try {
                await folderApi.updateFolder(oldName, newName);
                // 如果文件夹正在被选中，更新Vuex中的记录
                if (this.selectedFolders.includes(oldName)) {
                    this.$store.commit('model/REMOVE_SELECTED_FOLDER', oldName);
                    this.$store.commit('model/ADD_SELECTED_FOLDER', newName);
                }
                return newName;
            } catch (error) {
                throw error;
            }
        },

        /**
         * 删除文件夹请求
         */
        async deleteFolderRequest(folder) {
            try {
                await folderApi.deleteFolder(folder.name);
                // 如果文件夹正在被选中，从Vuex中移除
                if (this.selectedFolders.includes(folder.name)) {
                    this.$store.commit('model/REMOVE_SELECTED_FOLDER', folder.name);
                }
                return true;
            } catch (error) {
                throw error;
            }
        },

        /**
         * 删除文件夹
         */
        async deleteFolder() {
            console.log('进入deleteFolder');
            const { item, index } = this.contextMenu.itemData;
            try {
                this.loading[item.id] = true;
                await this.deleteFolderRequest(item);
                this.folders.splice(index, 1);
                ElMessage.success('删除成功');
            } catch (error) {
                ElMessage.error(`删除失败: ${error.message}`);
            } finally {
                this.loading[item.id] = false;
            }
        },

        /**
         * 加载初始数据
         */
        async loadInitialData() {
            try {
                this.loading.root = true;
                const folderList = await this.fetchFolders();
                this.folders = folderList;
            } catch (error) {
                console.error('加载数据失败:', error);
                ElMessage.error('加载数据失败，请刷新页面重试');
            } finally {
                this.loading.root = false;
            }
        },

        /**
         * 选择文件夹
         */
        selectFolder(folder) {
            this.selectedFolder = folder;
        },

        /**
         * 选择井数据
         */
        selectWell(well, folder) {
            this.selectedWell = well;
            this.selectedFolder = folder;

            // 更新选中状态
            this.folders.forEach(f => {
                f.wells.forEach(w => {
                    w.checked = false;
                });
            });

            well.checked = true;
            this.$store.commit('model/UPDATE_SELECTED_WELL', well);
        },

        /**
         * 处理复选框状态变化
         */
        handleCheckboxChange(folder) {
            const newState = !folder.checked;
            folder.checked = newState;

            // 同步文件夹选中状态到Vuex（原有逻辑）
            if (newState) {
                this.$store.commit('model/ADD_SELECTED_FOLDER', folder.name);
            } else {
                this.$store.commit('model/REMOVE_SELECTED_FOLDER', folder.name);
            }

            // 关键：批量处理文件夹下所有井的选中状态
            if (folder.wells && folder.wells.length > 0) {
                folder.wells.forEach(well => {
                    well.checked = newState; // 同步井的勾选状态

                    // 批量更新Vuex中的选中井数组
                    if (newState) {
                        this.$store.commit('model/ADD_SELECTED_WELL', well.name);
                    } else {
                        this.$store.commit('model/REMOVE_SELECTED_WELL', well.name);
                    }
                });
            }
        },

        /**
         * 显示右键菜单
         */
        showContextMenu(event, itemData, target) {
            event.preventDefault();
            this.contextMenu.visible = true;
            this.contextMenu.top = event.clientY;
            this.contextMenu.left = event.clientX;
            this.contextMenu.target = target;
            this.contextMenu.itemData = itemData;
            document.addEventListener('click', this.hideContextMenu, { once: true });
        },

        /**
         * 隐藏右键菜单
         */
        hideContextMenu() {
            this.contextMenu.visible = false;
        },

        /**
         * 添加新文件夹
         */
        addNewFolder() {
            this.hideContextMenu();
            this.editDialog.visible = true;
            this.editDialog.oldName = '新建文件夹';
            this.editDialog.newName = '';
            this.editDialog.title = '新建文件夹';
            this.editDialog.itemData = null;
            this.$nextTick(() => {
                this.$refs.editInput?.focus();
            });
        },

        /**
         * 编辑文件夹名称
         */
        editFolderName() {
            this.hideContextMenu();
            const { item } = this.contextMenu.itemData;
            this.editDialog.visible = true;
            this.editDialog.oldName = item.name;
            this.editDialog.newName = item.name;
            this.editDialog.title = '重命名文件夹';
            this.editDialog.itemData = this.contextMenu.itemData;
            this.$nextTick(() => {
                this.$refs.editInput?.focus();
            });
        },

        /**
         * 删除文件夹处理
         */
        async deleteFolderHandler() {
            this.hideContextMenu();
            const { item } = this.contextMenu.itemData;
            if (!confirm(`确定要删除 "${item.name}" 文件夹吗?`)) return;
            try {
                await this.deleteFolder();
            } catch (error) {
                console.error('删除处理失败:', error);
            }
        },

        /**
         * 确认编辑操作
         */
        async confirmEdit() {
            if (this.editDialog.newName.trim() === '') {
                ElMessage.warning('名称不能为空');
                return;
            }
            try {
                if (this.editDialog.oldName === '新建文件夹') {
                    this.loading['new-folder'] = true;
                    const newFolder = await this.createFolder({ name: this.editDialog.newName });
                    this.folders.unshift(newFolder);
                } else {
                    const { item, index } = this.editDialog.itemData;
                    const updatedName = await this.updateFolder(item.name, this.editDialog.newName);
                    this.folders[index].name = updatedName;
                    if (this.selectedFolder?.id === item.id) {
                        this.selectedFolder.name = updatedName;
                    }
                }
                this.editDialog.visible = false;
                ElMessage.success('操作成功');
            } catch (error) {
                console.error('操作失败:', error);
                ElMessage.error(`操作失败: ${error.message}`);
            } finally {
                this.editDialog.visible = false;
                this.loading['new-folder'] = false;
            }
        },

        /**
         * 获取选中的文件夹
         */
        getSelectedFolders() {
            return this.folders.filter(folder => folder.checked);
        },

        /**
         * 全选/取消全选文件夹
         */
        toggleSelectAll(selectAll = true) {
            this.folders.forEach(folder => {
                folder.checked = selectAll;
                if (selectAll) {
                    this.$store.commit('model/ADD_SELECTED_FOLDER', folder.name);
                } else {
                    this.$store.commit('model/REMOVE_SELECTED_FOLDER', folder.name);
                }
            });
        },

        /**
         * 删除选中的文件夹
         */
        async deleteSelectedFolders() {
            const selected = this.getSelectedFolders();
            if (selected.length === 0) {
                ElMessage.warning('请先选择要删除的文件夹');
                return;
            }
            if (!confirm(`确定要删除选中的 ${selected.length} 个文件夹吗?`)) return;
            try {
                for (const folder of selected) {
                    this.loading[folder.id] = true;
                    await this.deleteFolderRequest(folder);
                    const index = this.folders.findIndex(f => f.id === folder.id);
                    if (index !== -1) {
                        this.folders.splice(index, 1);
                    }
                    this.loading[folder.id] = false;
                }
                ElMessage.success('批量删除成功');
            } catch (error) {
                console.error('批量删除失败:', error);
                ElMessage.error('批量删除失败，请重试');
            }
        },

        /**
         * 导航栏点击事件
         */
        handleNavClick(item) {
            const routeMap = {
                '物理驱动模型': 'PhysicalDrive',
                '图表显示': 'Graph',
                '数据驱动模型训练': 'DataDrive',
                '数据驱动模型预测': 'DataDrivePredict'
            };
            if (item.label === '导入文件') {
                this.$refs.fileInput.click();
                return;
            }
            if (item.label === '上传文件') {
                this.uploadFile();
                return;
            }
            if (!routeMap[item.label]) return;
            const tabId = `${routeMap[item.label]}_${Date.now()}`;
            const existingTab = this.activeFunctions.find(tab =>
                tab.name === routeMap[item.label] &&
                tab.query.well === this.selectedWell
            );
            if (existingTab) {
                this.switchTab(existingTab);
                return;
            }
            this.$router.push({
                name: routeMap[item.label],
                params: { tabId }
            });
            this.updateBreadcrumb({
                title: item.label,
                name: routeMap[item.label],
                tabId
            });
        },

        /**
         * 显示子菜单
         */
        showSubMenu(index) {
            if (this.flatNavItems[index].children) {
                this.activeSubMenu = index;
            }
        },

        /**
         * 隐藏子菜单
         */
        hideSubMenu() {
            this.activeSubMenu = -1;
        },

        /**
         * 处理模型选择
         */
        handleModelSelect(model) {
            this.$router.push({
                name: 'DataDrive',
                query: { model: model.type }
            });
            this.updateBreadcrumb(model.label);
        },

        /**
         * 切换标签页
         */
        switchTab(tab) {
            this.$router.push({
                name: tab.name,
                params: {
                    tabId: tab.tabId,
                    ...this.$route.params
                },
                query: {
                    ...this.$route.query,
                    ...tab.query
                }
            });
        },

        /**
         * 鼠标进入导航项时显示子菜单
         */
        handleNavHover(index) {
            // 只有“导入数据”项需要显示子菜单
            if (this.flatNavItems[index].label === '导入数据') {
                this.activeSubMenu = index;
            }
        },

        /**
         * 鼠标离开导航项时隐藏子菜单
         */
        handleNavLeave() {
            // 延迟隐藏，避免鼠标快速划过子菜单时立即消失
            clearTimeout(this.subMenuTimer);
            this.subMenuTimer = setTimeout(() => {
                this.activeSubMenu = -1;
            }, 200);
        },

        /**
         * 保持子菜单显示
         */
        keepSubMenu() {
            clearTimeout(this.subMenuTimer);
        },

        /**
         * 关闭标签页
         */
        closeTab(index) {
            const currentTabId = this.$route.params.tabId;
            const isActive = this.activeFunctions[index]?.tabId === currentTabId;
            this.activeFunctions.splice(index, 1);
            if (this.activeFunctions.length === 0) {
                this.$router.push('/');
            } else if (isActive) {
                const newIndex = Math.max(index - 1, 0);
                const targetTab = this.activeFunctions[newIndex];
                this.$router.push({
                    name: targetTab.name,
                    params: {
                        tabId: targetTab.tabId,
                        ...this.$route.params
                    },
                    query: {
                        ...this.$route.query,
                        ...targetTab.query
                    }
                });
            }
        },

        /**
         * 拖拽结束事件
         */
        onDragEnd(e) {
            const newIndex = e.newIndex;
            const targetTab = this.activeFunctions[newIndex];
            if (targetTab) {
                this.$router.push({
                    name: targetTab.name,
                    params: { tabId: targetTab.tabId },
                    query: targetTab.query
                });
            }
        },

        /**
         * 开始拖拽
         */
        startDrag(index) {
            this.dragStartIndex = index
        },

        /**
         * 更新面包屑
         */
        updateBreadcrumb(routeInfo) {
            const exists = this.activeFunctions.some(tab =>
                tab.tabId === routeInfo.tabId &&
                tab.name === routeInfo.name
            );
            if (!exists) {
                this.activeFunctions.push({
                    ...routeInfo,
                    path: this.$route.path,
                    title: routeInfo.title
                });
            }
        },

        /**
         * 处理查询
         */
        handleQuery() {
            console.log('查询参数:', this.filters)
        },

        /**
         * 处理上传
         */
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

        /**
         * 上传前验证
         */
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
        },

        /**
         * 切换菜单展开状态
         */
        toggleMenu(index) {
            this.inputMenus[index].isOpen = !this.inputMenus[index].isOpen
        },

        /**
         * 切换模型菜单展开状态
         */
        toggleModelMenu(index) {
            if (index === 0) {
                this.modelMenuState.physicsOpen = !this.modelMenuState.physicsOpen
            } else {
                this.modelMenuState.dataOpen = !this.modelMenuState.dataOpen
            }
        },

        /**
         * 处理子菜单点击
         */
        handleSubClick(item, subMenu) {
            console.log('选中:', item.type)
            if (item.type?.startsWith('well-')) {
                item.checked = !item.checked;
                if (subMenu && subMenu.title === '本地数据') {
                    const checkedCount = subMenu.items.filter(i => i.checked).length;
                    if (checkedCount === subMenu.items.length) {
                        subMenu.checkAll = true;
                    } else if (subMenu.checkAll) {
                        subMenu.checkAll = false;
                    }
                }
                const wellDataMenu = this.inputMenus.find(m => m.title === '井数据');
                if (wellDataMenu) {
                    wellDataMenu.items.forEach(wellItem => {
                        if (wellItem !== item) {
                            wellItem.checked = false;
                        }
                    });
                }
                this.selectedWell = item.checked ? item.label : null;
                this.$store.commit('model/UPDATE_SELECTED_FILES',
                    subMenu ? subMenu.items.filter(i => i.checked) : []
                );
                return;
            }
            if (item.type === 'physics-model' && item.config) {
                this.loadModelConfig(item.config)
                return
            }
            if (item.type === 'data-model') {
                this.loadDataModelConfig(item.config);
                return;
            }
            if (item.type?.startsWith('well-')) {
                const newState = !item.checked;
                item.checked = !item.checked;
                this.inputMenus.forEach(menu => {
                    if (menu.title === '测井数据') {
                        menu.items.forEach(subMenu => {
                            if (subMenu.title === '本地数据') {
                                subMenu.items.forEach(fileItem => {
                                    if (fileItem !== item) {
                                        fileItem.checked = false;
                                    }
                                });
                            }
                        });
                    }
                });
                this.selectedWell = newState ? item.label : null;
                this.$store.commit('model/UPDATE_SELECTED_FILES',
                    subMenu ? subMenu.items.filter(i => i.checked) : []
                );
            }
        },

        /**
         * 处理全选
         */
        handleCheckAll(subMenu) {
            subMenu.checkAll = !subMenu.checkAll;
            subMenu.items.forEach(item => {
                item.checked = subMenu.checkAll;
            });
            this.$store.commit('model/UPDATE_SELECTED_FILES',
                subMenu.items.filter(i => i.checked)
            );
        },

        /**
         * 加载数据模型配置
         */
        loadDataModelConfig(config) {
            this.selectedParameters = config.parameters;
            this.depthRange = config.depthRange;
            ElMessage.success(`已加载数据模型：${config.parameters.join(',')}`);
        },

        /**
         * 加载模型配置
         */
        loadModelConfig(config) {
            console.log('加载模型配置:', config)
            ElMessage.success(`已加载配置：${config.name}`)
        },

        /**
         * 开始调整大小
         */
        startResize(e) {
            this.isResizing = true;
            this.startY = e.clientY;

            const topSection = this.$refs.topSection;
            this.initialTopHeight = topSection ? topSection.offsetHeight : 0;

            const sidebar = this.$refs.dragHandle?.closest('.sidebar');
            this.sidebarHeight = sidebar ? sidebar.offsetHeight : 0;

            if (!sidebar || !topSection) {
                console.warn("未找到必要的布局元素");
                return;
            }

            const handleMouseMove = (e) => this.resizing(e);
            const handleMouseUp = () => {
                this.stopResize(handleMouseMove, handleMouseUp);
            };

            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);

            this.resizeEventListeners = { handleMouseMove, handleMouseUp };

            const dragHandle = this.$refs.dragHandle;
            if (dragHandle) {
                dragHandle.classList.add('dragging');
            }
        },

        /**
         * 调整大小中
         */
        resizing(e) {
            // 新增组件挂载状态检查
            if (!this._isMounted) return;

            if (!this.isResizing || !this.$el || !(this.$el instanceof HTMLElement) || typeof this.$el.querySelector !== 'function') {
                return;
            }

            const deltaY = e.clientY - this.startY;
            let newTopHeight = this.initialTopHeight + deltaY;

            const minHeight = 150;
            if (newTopHeight < minHeight) {
                newTopHeight = minHeight;
            }
            if (this.sidebarHeight - newTopHeight < minHeight) {
                newTopHeight = this.sidebarHeight - minHeight;
            }

            const topSection = this.$el.querySelector('.top-section');
            const bottomSection = this.$el.querySelector('.bottom-section');

            if (this.$refs.topSection && this.$refs.bottomSection) {
                this.$refs.topSection.style.height = `${newTopHeight}px`;
                this.$refs.bottomSection.style.height = `${this.sidebarHeight - newTopHeight}px`;
            }
        },

        /**
         * 停止调整大小
         */
        stopResize(moveHandler, upHandler) {
            this.isResizing = false;

            document.removeEventListener('mousemove', moveHandler);
            document.removeEventListener('mouseup', upHandler);

            if (this.resizeEventListeners) {
                this.resizeEventListeners = null;
            }

            const dragHandle = this.$refs.dragHandle;
            if (dragHandle) {
                dragHandle.classList.remove('dragging');
            }
        },

        /**
         * 切换子菜单展开状态
         */
        toggleSubMenu(item) {
            item.isOpen = !item.isOpen
        },

        /**
         * 更新面包屑高度
         */
        updateBreadcrumbHeight() {
            // 确保组件已挂载且 $el 是有效的 DOM 元素
            if (!this._isMounted || !this.$el || !(this.$el instanceof HTMLElement)) return;

            const breadcrumb = this.$el.querySelector('.breadcrumb-container');
            if (!breadcrumb) return;
            const height = breadcrumb.offsetHeight + 20;
            document.documentElement.style.setProperty('--breadcrumb-height', `${height}px`);
        },

        initPersistentBreadcrumb() {
            const currentRoute = this.$route;
            // 如果activeFunctions为空，自动添加当前页面
            if (this.activeFunctions.length === 0) {
                const routeTitleMap = {
                    'DataDrive': '数据驱动模型训练',
                    'DataDriveSelect': '特征优化',
                    'DataDriveParameterConfig': '参数配置',
                    'DataDriveResults': '训练结果',
                    'DataDrivePredict': '数据驱动模型预测',
                    'PhysicalDrive': '物理驱动模型'
                };
                this.activeFunctions.push({
                    title: routeTitleMap[currentRoute.name] || currentRoute.name,
                    name: currentRoute.name,
                    tabId: `${currentRoute.name}_${Date.now()}`,
                    path: currentRoute.path
                });
            }
        },

        /**
         * 处理文件上传
         */
        async handleFileUpload(event) {
            const files = Array.from(event.target.files);
            if (files.length === 0) return;
            const wellMenu = this.inputMenus.find(m => m.title === '测井数据');
            if (wellMenu) {
                const localDataMenu = wellMenu.items.find(m => m.title === '本地数据');
                files.forEach(file => {
                    const fileName = file.name.replace(/\.[^/.]+$/, "");
                    const exists = localDataMenu.items.some(item => item.label === fileName);
                    if (!exists) {
                        localDataMenu.items.push({
                            label: fileName,
                            type: `well-${Date.now()}`,
                            checked: false,
                            fileObject: file
                        });
                    }
                });
                ElMessage.success('文件已添加至测井数据列表');
                wellMenu.isOpen = true;
                localDataMenu.isOpen = true;
            }
            event.target.value = '';
            this.$store.commit('model/UPDATE_WELL_DATA', wellMenu.items.map(item => ({
                ...item,
                isPersisted: true,
            })));
            this.$store.commit('model/UPDATE_TEMP_FILES', files);
        },

        /**
         * 刷新数据
         */
        refreshData() {
            console.log('执行数据刷新...')
            this.$emit('data-updated')
        },

        /**
         * 上传文件
         */
        async uploadFile() {
            const localDataMenu = this.inputMenus
                .find(m => m.title === '测井数据')?.items
                .find(sub => sub.title === '本地数据');
            console.log('本地数据菜单结构:', JSON.parse(JSON.stringify(localDataMenu)));
            const selectedFiles = localDataMenu?.items
                .filter(item => item.checked && item.fileObject)
                .map(item => item.fileObject) || [];
            console.log('最终选中文件:', selectedFiles);
            if (selectedFiles.length === 0) {
                ElMessage.warning('请先勾选要上传的文件');
                return;
            }
            const loading = ElLoading.service({
                lock: true,
                text: '文件上传中...',
                background: 'rgba(0, 0, 0, 0.7)'
            });
            try {
                const result = await uploadLasFiles(selectedFiles);
                console.log('服务器响应:', result);
                ElMessage.success(`上传成功，处理文件数: ${selectedFiles.length}`);
            } catch (error) {
                console.error('完整错误信息:', error);
                ElMessage.error(`上传失败: ${error.message}`);
            } finally {
                loading.close();
            }
        },

        /**
         * 显示导入对话框
         */
        showImportDialog() {
            this.dialogVisible = true;
        },

        /**
         * 处理导入类型选择
         */
        handleImportType(type) {
            if (type === 'txt') {
                this.showTxtImport = true
            } else if (type === 'las') {
                this.showLasImport = true
            } else if (type === 'pvt') {
                this.showPvtImport = true
            } else {
                this.$refs.fileInput.click()
            }
        },

        /**
         * 全局点击处理
         */
        handleGlobalClick(event) {
            // 全局点击相关的处理逻辑
        },

        /**
         * 切换井数据列表展开状态
         */
        toggleWellList(folder) {
            if (!folder) return;

            if (!folder.wells) {
                folder.wells = [];
            }

            if (folder.wells.length === 0 && !folder.loadingWells) {
                this.fetchWellsByFolder(folder);
            }

            folder.isWellListExpanded = !folder.isWellListExpanded;
        },

        /**
         * 获取指定文件夹下的井数据
         */
        async fetchWellsByFolder(folder) {
            if (!folder) return;

            try {
                folder.loadingWells = true;
                const wellNames = await folderApi.fetchWellsByFolderName(folder.name);

                // 关键：初始化井的勾选状态时，同步Vuex中已选中的井
                folder.wells = wellNames.map(name => ({
                    id: this.generateId(),
                    name: name,
                    // 如果Vuex中已有该井，则默认勾选
                    checked: this.$store.state.model.selectedWells.includes(name)
                }));

            } catch (error) {
                console.error('获取井数据失败:', error);
                folder.wells = [];
                ElMessage.error('获取井数据失败，请重试');
            } finally {
                folder.loadingWells = false;
            }
        },

        handleFolderCheckboxChange(folder) {
            // 切换文件夹复选状态
            folder.checked = !folder.checked;

            // 如果有井数据，同步所有井数据的复选状态
            if (folder.wells && folder.wells.length > 0) {
                folder.wells.forEach(well => {
                    well.checked = folder.checked;
                });
            }
        },

        // 处理井数据复选框变化
        handleWellCheckboxChange(well, folder) {
            // 切换井数据复选状态
            well.checked = !well.checked;

            // 关键：将井的唯一标识（这里用well.name，根据实际情况可改为well.id）存入Vuex
            if (well.checked) {
                this.$store.commit('model/ADD_SELECTED_WELL', well.name); // 存入选中的井标识
            } else {
                this.$store.commit('model/REMOVE_SELECTED_WELL', well.name); // 移除取消选中的井标识
            }

            // 检查是否所有井数据都被选中
            const allChecked = folder.wells.every(w => w.checked);
            // 检查是否所有井数据都未被选中
            const noneChecked = folder.wells.every(w => !w.checked);

            // 更新文件夹复选状态
            if (allChecked) {
                folder.checked = true;
                this.$store.commit('model/ADD_SELECTED_FOLDER', folder.name);
            } else if (noneChecked) {
                folder.checked = false;
                this.$store.commit('model/REMOVE_SELECTED_FOLDER', folder.name);
            }
            // 部分选中时文件夹保持当前状态
        },
    },
    created() {
        const wellMenu = this.inputMenus.find(m => m.title === '测井数据')
        try {
            wellMenu.items.forEach(subMenu => {
                subMenu.items = this.$store.state.model.wellData
                    .filter(data => data.parent === subMenu.title)
            })
            wellMenu.isOpen = true
        } catch (e) {
            console.error('加载测井数据失败:', e)
            wellMenu.items.forEach(subMenu => subMenu.items = [])
        }
    },

    mounted() {
        this.$store.dispatch('model/loadSavedModels').then(() => {
            this.loadInitialData().then(() => {
                this.fetchBackendDataModels();
            });
        });

        this.$store.watch(
            state => state.model.selectedWells,
            (newVal) => {
                console.log('当前选中的井：', newVal); // 测试用，确认数据正确
            },
            { deep: true }
        );

        document.addEventListener('click', this.handleGlobalClick);

        this.$nextTick(() => {
            this.isMounted = true;
            const sidebar = this.$el.querySelector('.sidebar');
            const topSection = this.$el.querySelector('.top-section');
            const bottomSection = this.$el.querySelector('.bottom-section');

            if (sidebar && topSection && bottomSection) {
                const sidebarHeight = sidebar.offsetHeight;
                topSection.style.height = `${sidebarHeight * 0.6}px`;
                bottomSection.style.height = `${sidebarHeight * 0.4}px`;
            }
        });
        this.initPersistentBreadcrumb();
    },

    beforeUnmount() {
        // 移除鼠标事件监听器
        if (this.resizeEventListeners) {
            const { handleMouseMove, handleMouseUp } = this.resizeEventListeners;
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        }
        document.removeEventListener('click', this.handleGlobalClick);

        // 清除可能的定时器
        clearTimeout(this.subMenuTimer);
    }
}
</script>


<style scoped>
/* 全局样式 */
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

/* 侧边栏样式 */
.sidebar {
    display: flex;
    flex-direction: column;
    height: calc(100vh - 110px);
    width: 300px;
    margin: 10px;
    border: 2px solid #ebeef5;
    box-shadow: 2px 0 8px rgba(0, 0, 0, 0.1);
    background: white;
    overflow: hidden;
    /* 防止内容溢出 */
}

/* 标题盒子样式 */
.header-box {
    height: 30px;
    line-height: 30px;
    padding-left: 15px;
    font-size: 14px;
    font-weight: 600;
    color: #303133;
    background: #f5f7fa;
    border-radius: 6px 6px 0 0;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

/* 侧边栏上下区域样式 */
.top-section,
.bottom-section {
    overflow: auto;
    /* 允许内容滚动 */
    background: white;
    border-radius: 6px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
    transition: height 0.2s ease;
    /* 添加平滑过渡 */
}

.top-section {
    min-height: 150px;
    /* 增加最小高度 */
    height: 60%;
    /* 初始高度 */
}

.bottom-section {
    min-height: 150px;
    /* 增加最小高度 */
    height: 40%;
    /* 初始高度 */
}

.inner-box {
    background: white;
    border-radius: 0 0 4px 4px;
    box-shadow: inset 0 0 4px rgba(0, 0, 0, 0.05);
    height: calc(100% - 40px);
    display: flex;
    flex-direction: column;
}

/* 主内容区样式 */
.main-content {
    height: 100% !important;
    min-height: 0;
    padding: 0;
    overflow: hidden;
}

.result-area {
    height: 100%;
    display: flex;
    flex-direction: column;
}

/* 顶部导航样式 */
.header {
    height: 90px !important;
    border-bottom: 2px solid #ebeef5;
    background: white;
    display: flex;
    align-items: center;
    overflow: visible !important;
    /* 允许下拉菜单溢出header区域 */
}

.nav-container {
    display: flex;
    height: 100%;
    align-items: center;
    justify-content: center;
    padding: 0 20px;
}

.nav-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 8px 15px;
    min-width: 80px;
    cursor: pointer;
    transition: all 0.3s;
    border-radius: 4px;
    position: relative;
    height: 60px;
    z-index: 1;

    &.is-active {
        .nav-label::after {
            transform: rotate(180deg);
        }
    }
}

.nav-item:hover {
    background: #f5f7fa;
}

.nav-icon {
    font-size: 24px;
    margin-bottom: 6px;
    color: #606266;
}

.nav-label {
    font-size: 12px;
    color: #606266;
    white-space: nowrap;
    position: relative;
    display: inline-block;
}

/* 模型子菜单样式 */
.model-submenu {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    min-width: 140px;
    padding: 8px 0;
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    border: 1px solid #ebeef5;
    z-index: 2000;
    transform: translateY(5px);

    &::before {
        content: '';
        position: absolute;
        top: -6px;
        left: 50%;
        transform: translateX(-50%);
        border-left: 6px solid transparent;
        border-right: 6px solid transparent;
        border-bottom: 6px solid #fff;
        z-index: 2001;
    }

    .submenu-item {
        position: relative;
        padding: 10px 20px;
        margin: 0 8px;
        border-radius: 4px;
        font-size: 13px;
        color: #606266;
        transition: all 0.2s;

        &:hover {
            background: #f5f7fa;
            color: #409eff;
        }

        &.is-active {
            color: #409eff;
            background: #f0faff;
        }
    }

    .arrow {
        position: absolute;
        right: 12px;
        font-size: 12px;
        opacity: 0;
        transition: all 0.2s;
    }
}

/* 上传进度样式 */
.upload-progress {
    position: absolute;
    right: -25px;
    top: -8px;
    font-size: 10px;
    color: #67C23A;
    font-weight: bold;
}

/* 输入菜单样式 */
.input-menu {
    padding: 8px;
    overflow-y: auto;
    flex: 1;
    max-height: 100%;
}

/* 菜单通用样式 */
.menu-item {
    margin: 6px 0;
    background: transparent !important;
    border: none !important;
    width: 100%;
    overflow: visible;
}

.menu-header {
    padding: 8px 12px;
    display: flex;
    align-items: center;
    cursor: pointer;
    transition: background 0.3s;
    border-radius: 4px;
}

.menu-header:hover {
    background: #f5f7fa;
}

.sub-menu {
    background: transparent;
    border: none;
    margin-left: 16px;
}

.sub-item {
    display: flex;
    align-items: center;
    padding: 4px 20px;
    color: #606266;
    border-radius: 4px;
    font-size: 12px;
    min-height: 28px;
}

.sub-sub-menu .sub-item {
    padding: 4px 24px;
}

.sub-item:hover {
    background: #f0f2f5;
}

/* 三角形展开/折叠图标 */
.solid-triangle {
    width: 0;
    height: 0;
    border-left: 6px solid #000;
    border-top: 4px solid transparent;
    border-bottom: 4px solid transparent;
    margin-right: 8px;
    transition: transform 0.2s;
}

.solid-triangle.is-open {
    transform: rotate(90deg);
    border-left-color: #409eff;
}

/* 可调整大小区域样式 */
.resizable-header {
    position: relative;
    user-select: none;
}

/* 拖拽手柄样式 */
.drag-handle {
    width: 100%;
    height: 6px;
    background-color: #e5e7eb;
    cursor: ns-resize;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background-color 0.2s;
    z-index: 10;
}

.drag-handle:hover {
    background-color: #d1d5db;
}

.drag-handle::after {
    content: '';
    width: 30px;
    height: 2px;
    background-color: #9ca3af;
    border-radius: 1px;
}

.drag-handle.dragging {
    background-color: #409eff;
}

.drag-handle.dragging::after {
    background-color: white;
}

/* 勾选框样式 */
.checkbox {
    order: -1;
    margin-right: 8px;
    width: 14px;
    height: 14px;
    border: 1px solid #dcdfe6;
    border-radius: 3px;
    cursor: pointer;
    transition: all 0.2s;
    flex-shrink: 0;
    /* 禁止复选框被压缩 */
    margin-right: 8px;
    /* 固定右侧边距，确保与文字的间距 */


    &.checked {
        background: #409eff;
        border-color: #409eff;
        position: relative;

        &::after {
            content: '';
            position: absolute;
            left: 4px;
            top: 1px;
            width: 4px;
            height: 8px;
            border: solid white;
            border-width: 0 2px 2px 0;
            transform: rotate(45deg);
        }
    }
}

/* 地层参数子菜单结构 */
.sub-sub-menu {
    margin-left: 20px;
    border-left: 1px solid #ebeef5;
}

.sub-menu-item {
    margin-left: 20px;
}

/* 文件项样式 */
.file-item {
    display: flex;
    align-items: center;
    padding: 6px 16px;
    cursor: pointer;

    &:hover {
        background: #f5f7fa;
    }
}

.file-name {
    margin-left: 8px;
    font-size: 12px;
    color: #606266;
}

/* 面包屑样式 */
.breadcrumb-container {
    padding: 10px;
    border-bottom: 1px solid #ffffff;

    .el-breadcrumb {
        display: flex;
        align-items: center;

        .el-breadcrumb__item {
            display: flex;
            align-items: center;

            .el-icon {
                margin-left: 8px;
                cursor: pointer;
                color: #909399;

                &:hover {
                    color: #409eff;
                }
            }
        }
    }
}

/* 标签页样式 */
.tab-container {
    height: 40px;
    background: #f5f7fa;
    border-bottom: 1px solid #e4e7ed;
    user-select: none;
    margin: 10px 10px 0 10px;
}

.tab-list {
    display: flex;
    height: 100%;
    padding-left: 16px;
    overflow-x: auto;
    align-items: center;
}

.tab-item {
    position: relative;
    display: flex;
    align-items: center;
    height: 100%;
    padding: 0 28px 0 16px;
    background: #ffffff;
    border: 1px solid #e4e7ed;
    border-bottom: none;
    cursor: pointer;
    transition: all 0.3s;
    max-width: 200px;
    margin-right: 8px;
}

.tab-item.active {
    background: #fff;
    color: #409eff;
    z-index: 1;
    border-top: 2px solid #409eff;
    box-shadow: 0 2px 4px rgba(64, 158, 255, 0.1);
}

.tab-item .el-icon {
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    padding: 2px;
    border-radius: 50%;
}

.tab-item .el-icon:hover {
    background: #f56c6c;
    color: #fff;
}

.tab-divider {
    position: absolute;
    right: -1px;
    top: 50%;
    transform: translateY(-50%);
    width: 1px;
    height: 16px;
    background: #e4e7ed;
}

/* 滚动条样式 */
.tab-list::-webkit-scrollbar {
    height: 4px;
}

.tab-list::-webkit-scrollbar-thumb {
    background: #c0c4cc;
    border-radius: 4px;
}

.crumb-link {
    cursor: pointer;
    transition: color 0.2s;

    &:hover {
        color: #409eff;
        text-decoration: underline;
    }
}

/* 主区域样式 */
.result-container {
    height: calc(100vh - 180px);
    display: flex;
    flex-direction: column;

    .el-main {
        padding: 0;
        height: 100%;

        &>div {
            height: 100%;
            display: flex;
            flex-direction: column;
        }
    }

    router-view {
        flex: 1;
        min-height: 0;
        overflow: hidden;
    }
}

/* 子项特殊样式 */
.sub-item {
    padding: 8px 16px;
    display: flex;
    align-items: center;
    transition: all 0.3s;

    &.new-item {
        background: #f0f9eb;
        color: #67c23a;
        font-weight: 500;

        .model-icon {
            color: #67c23a;
        }
    }

    .model-icon {
        margin-right: 8px;
        font-size: 16px;
    }
}

/* 导入数据模块悬浮窗样式 */
.import-submenu {
    position: absolute;
    top: 100% !important;
    left: 50% !important;
    transform: translateX(-50%) !important;
    min-width: 140px;
    background: #fff;
    border-radius: 4px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);
    z-index: 9999;
    padding: 5px 0;

    .submenu-item {
        padding: 8px 16px;
        font-size: 13px;
        cursor: pointer;
        transition: all 0.2s;

        &:hover {
            background: #f5f7fa;
            color: #409eff;
        }
    }
}

/* 井数据项样式 */
.well-data-item {
    display: flex;
    align-items: center;
    padding: 8px 16px;
    cursor: pointer;
    transition: all 0.3s;
}

.well-data-item:hover {
    background: #f5f7fa;
}

/* 井数据列表样式 */
.well-sub-menu {
    padding-left: 20px;
    margin-top: 2px;
    border-left: 1px dashed #cbd5e1;
    transition: all 0.3s ease;
}

.well-item {
    padding: 6px 16px;
    font-size: 12px;
    color: #64748b;
    cursor: pointer;
    transition: all 0.2s;
    border-radius: 4px;
}

.well-item:hover {
    background: #f1f5f9;
    color: #3b82f6;
}

/* 文件夹容器样式 */
.folder-container {
    display: flex;
    flex-direction: column;
    margin-bottom: 8px;
    border-radius: 4px;
    background-color: #f8fafc;
    transition: all 0.3s;
}

/* 全选复选框样式调整 */
.sub-menu-item .menu-header {
    padding-left: 8px;
}

.sub-menu-item .menu-header .checkbox {
    margin-right: 8px;
}

.file-item .checkbox {
    margin-left: 8px;
}

/* 多选提示 */
.multi-select-hint {
    position: fixed;
    bottom: 20px;
    right: 20px;
    background: rgba(0, 0, 0, 0.7);
    color: white;
    padding: 8px 16px;
    border-radius: 4px;
    font-size: 12px;
    z-index: 999;
}

/* 模型列表加载中提示 */
.model-loading {
    padding: 10px 16px;
    color: #606266;
    font-size: 12px;
    display: flex;
    align-items: center;
}

.model-loading::before {
    content: "⏳";
    margin-right: 6px;
}

/* 空状态提示 */
.empty-message {
    padding: 15px;
    text-align: center;
    color: #909399;
    font-size: 14px;
}

/* 加载中图标 */
.loading-spinner {
    margin-left: 8px;
    font-size: 12px;
}

/* 右键菜单样式 */
.context-menu {
    position: fixed;
    z-index: 1000;
    width: 180px;
    background: white;
    border: 1px solid #ddd;
    border-radius: 4px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);
    padding: 5px 0;
}

.menu-item {
    padding: 8px 15px;
    cursor: pointer;
    align-items: center;
    font-size: 13px;
}

.menu-item:hover {
    background-color: #f5f7fa;
    color: #409eff;
}

.menu-icon {
    margin-right: 8px;
    font-size: 14px;
}

.menu-divider {
    height: 1px;
    background-color: #eee;
    margin: 5px 0;
}

/* 编辑对话框样式 */
.modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1001;
}

.edit-dialog {
    background: white;
    padding: 20px;
    border-radius: 5px;
    width: 300px;
}

.edit-dialog h3 {
    margin-top: 0;
    margin-bottom: 15px;
}

.edit-dialog input {
    width: 100%;
    padding: 8px;
    margin-bottom: 15px;
    border: 1px solid #ddd;
    border-radius: 3px;
}

.dialog-buttons {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
}

.dialog-buttons button {
    padding: 5px 15px;
    border: 1px solid #ddd;
    border-radius: 3px;
    cursor: pointer;
}

.dialog-buttons button.primary {
    background-color: #409eff;
    color: white;
    border-color: #409eff;
}

/* 过渡动画 */
.el-collapse-transition-enter-active,
.el-collapse-transition-leave-active {
    transition: all 0.3s ease;
}

.el-collapse-transition-enter-from,
.el-collapse-transition-leave-to {
    opacity: 0;
    transform: translateY(-10px);
}

.el-zoom-in-top-enter-active,
.el-zoom-in-top-leave-active {
    transition: all 0.3s cubic-bezier(0.3, 1.2, 0.5, 1);
    transform-origin: center top;
}



/* 新增全选复选框样式调整 */
.sub-menu-item .menu-header {
    padding-left: 8px;
}

.sub-menu-item .menu-header .checkbox {
    margin-right: 8px;
}

.file-item .checkbox {
    margin-left: 8px;
}


/* 多选提示 */
.multi-select-hint {
    position: fixed;
    bottom: 20px;
    right: 20px;
    background: rgba(0, 0, 0, 0.7);
    color: white;
    padding: 8px 16px;
    border-radius: 4px;
    font-size: 12px;
    z-index: 999;
}



/* 保留原有样式，新增井数据列表相关样式 */
.folder-manager {
    font-family: Arial, sans-serif;
    height: 100vh;
    display: flex;
    flex-direction: column;
}


/* 三角形展开/折叠图标 */
.solid-triangle {
    width: 0;
    height: 0;
    border-left: 6px solid #000;
    border-top: 4px solid transparent;
    border-bottom: 4px solid transparent;
    margin-right: 8px;
    transition: transform 0.2s;
}

.solid-triangle.is-open {
    transform: rotate(90deg);
    border-left-color: #409eff;
}

.sub-menu {
    background: transparent;
    border: none;
    margin-left: 0 !important;
    /* 强制去掉左侧缩进 */

}

.sub-sub-menu {
    margin-left: 0px;
    border-left: 1px solid #ebeef5;
    border-left: none;
    /* 去掉左侧边框线 */
}



/* 井数据项样式 */
.well-data-item {
    display: flex;
    align-items: center;
    padding: 8px 16px;
    cursor: pointer;
    transition: all 0.3s;


}

.well-data-item:hover {
    background: #f5f7fa;
}

/* 复选框样式 */
.checkbox {
    width: 14px;
    height: 14px;
    border: 1px solid #dcdfe6;
    border-radius: 3px;
    cursor: pointer;
    transition: all 0.2s;
}

.checkbox.checked {
    background: #409eff;
    border-color: #409eff;
    position: relative;
}

.checkbox.checked::after {
    content: '';
    position: absolute;
    left: 4px;
    top: 1px;
    width: 4px;
    height: 8px;
    border: solid white;
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
}

.file-name {
    margin-left: 8px;
    font-size: 12px;
    color: #606266;
}

.empty-message {
    padding: 15px;
    text-align: center;
    color: #909399;
    font-size: 14px;
}

.loading-spinner {
    margin-left: 8px;
    font-size: 12px;
}

/* 文件夹详情样式 */
.content-header {
    margin-bottom: 20px;
    padding-bottom: 10px;
    border-bottom: 1px solid #eee;
}

.folder-details {
    padding: 15px;
    background: white;
    border-radius: 6px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}
</style>
