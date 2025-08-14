import { createRouter, createWebHistory } from 'vue-router'

//导入组件
import LoginVue from '@/views/Login.vue'
import LayoutVue from '@/views/Layout.vue'
import PredictionVue from '@/views/data/Prediction.vue'
import ModelVue from '@/views/modelPredict/Model.vue'
import PhysicalDriveVue from '@/views/data/modelChoose/PhysicalDrive.vue'
import GraphVue from '@/views/data/modelChoose/Graph.vue'
import DataDriveVue from '@/views/data/modelChoose/DataDrive.vue'
import ChartVue from '@/views/data/modelChoose/Chart/Chart.vue'
import DataDriveSelectVue from '@/views/data/modelChoose/DataDriveSelect.vue'


const routes = [
    { path: '/', redirect: '/data/query' },
    { path: '/login', component: LoginVue },   // 登录页面
    {
        path: '/data/query',
        component: LayoutVue,   // 主页面
        children: [
            {
                path: '/data/query',
                component: PredictionVue,
                name: 'Prediction',  // 参数预测
                children: [
                    {
                        path: 'physical-drive/:tabId?',
                        component: PhysicalDriveVue,   // 物理驱动模型
                        name: 'PhysicalDrive',
                        props: true
                    },
                    {
                        path: 'graph/:tabId?',
                        component: GraphVue,       // 图表显示
                        name: 'Graph',
                        rops: true
                    },
                    {
                        path: 'data-drive/:tabId?',
                        component: DataDriveVue,
                        name: 'DataDrive',
                        props: true,
                    },

                    {
                        path: 'data-drive-select/:tabId?',
                        component: DataDriveSelectVue,
                        name: 'DataDriveSelect',
                        props: true,
                        meta: { title: '特征优化选择' }
                    },

                    {
                        path: 'data-drive-parameter/:tabId?',
                        name: 'DataDriveParameterConfig',
                        component: () => import('@/views/data/modelChoose/DataDriveParameterConfig.vue'),
                        props: true,
                        meta: { title: '参数配置' }
                    },

                    {
                        path: 'data-drive-results/:tabId?',
                        name: 'DataDriveResults',
                        component: () => import('@/views/data/modelChoose/DataDriveResults.vue'),
                        props: true,
                        meta: { title: '训练结果' }
                    },

                    {
                        path: 'chart/:tabId?',
                        name: 'Chart',
                        component: ChartVue,   // 粘度换算图
                        props: route => ({
                            tabId: route.params.tabId,
                            well: route.query.well,
                            model: route.query.model,

                            salinityMin: route.query.salinityMin,
                            salinityMax: route.query.salinityMax,
                            tempMin: route.query.tempMin,
                            tempMax: route.query.tempMax,
                            salinityInterval: route.query.salinityInterval,
                            tempInterval: route.query.tempInterval

                        }),
                        meta: { keepAlive: true }  // 缓存配置

                    },

                    {
                        path: '/data/import-txt',
                        name: 'TxtImport',
                        component: () => import('@/views/data/Import/TxtImport.vue'),
                        meta: { title: 'TXT数据导入' }
                    },

                    {
                        path: 'relative-permeability/:tabId?',
                        name: 'RelativePermeability',
                        component: () => import('@/views/data/modelChoose/Chart/RelativePermeabilityChart.vue'),
                        props: route => ({
                            tabId: route.params.tabId,
                            well: route.query.well,
                            model: route.query.model
                        }),
                        meta: { keepAlive: true }
                    },
                    {
                        path: 'predict/:tabId?',
                        name: 'DataDrivePredict',
                        component: () => import('@/views/data/modelChoose/DataDrivePredict.vue'),
                        props: route => ({
                            tabId: route.params.tabId,
                            well: route.query.well
                        }),
                        meta: { title: '数据驱动模型预测' }
                    },
                    {
                        path: 'predict-model-recommend/:tabId?',
                        name: 'DataPredictModelRecommend',
                        component: () => import('@/views/data/modelChoose/DataPredictModelRecommend.vue'),
                        props: route => ({
                            tabId: route.params.tabId,
                            well: route.query.well
                        }),
                        meta: { title: '预测模型推荐' }
                    },
                    {
                        path: 'predict-analytics/:tabId?',
                        name: 'DataDrivePredictAnalytics',
                        component: () => import('@/views/data/modelChoose/DataDrivePredictAnalytics.vue'),  // 组件路径
                        props: route => ({
                            tabId: route.params.tabId,
                            well: route.query.well
                        }),
                        meta: { title: '模型预测分析' }
                    }

                ]
            },
            { path: '/data/query/model', component: ModelVue },
        ]
    },
]

const router = createRouter({
    history: createWebHistory(),
    routes
})

export default router
