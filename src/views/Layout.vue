<script setup>
import {
  Management,
  Promotion,
  UserFilled,
  User,
  Crop,
  EditPen,
  SwitchButton,
  CaretBottom,
  Bell,
  QuestionFilled,
  User as UserIcon  // 修改user区域，添加图标导入部分
} from '@element-plus/icons-vue'

// import { useStore } from '@/stores/store'
// import { userInfoService } from '@/api/user.js'
// import useUserInfoStore from '@/stores/userInfo.js'
// import { useTokenStore } from '@/stores/token.js'
// const tokenStore = useTokenStore();
// const userInfoStore = useUserInfoStore();
// //调用函数,获取用户详细信息
// const getUserInfo = async () => {
//   //调用接口
//   let result = await userInfoService();
//   //数据存储到pinia中
//   userInfoStore.setInfo(result.data);
// }

// getUserInfo();
// //条目被点击后,调用的函数
// // import { useRouter } from 'vue-router'
// const router = useRouter();
// import { ElMessage, ElMessageBox } from 'element-plus'
// const handleCommand = (command) => {
//   //判断指令
//   if (command === 'logout') {
//     //退出登录
//     ElMessageBox.confirm(
//       '您确认要退出吗?',
//       '温馨提示',
//       {
//         confirmButtonText: '确认',
//         cancelButtonText: '取消',
//         type: 'warning',
//       }
//     )
//       .then(async () => {
//         //退出登录
//         //1.清空pinia中存储的token以及个人信息
//         tokenStore.removeToken()
//         userInfoStore.removeInfo()

//         //2.跳转到登录页面
//         router.push('/login')
//         ElMessage({
//           type: 'success',
//           message: '退出登录成功',
//         })

//       })
//       .catch(() => {
//         ElMessage({
//           type: 'info',
//           message: '用户取消了退出登录',
//         })
//       })
//   } else {
//     //路由
//     router.push('/user/' + command)
//   }
// }
</script>

<template>
  <div class="layout">
    <el-container>
      <!-- 头部 -->
      <el-header class="header">
        <div class="header-top">
          <div class="logo">

          </div>
          <div class="title">
            <p1 class="main-title">气井产能智能预测系统</p1>
          </div>
          <el-menu :default-active="activeIndex" class="el-menu-demo" mode="horizontal" @select="handleSelect"
            :router="true">

            <!-- <el-menu-item index="/">首页</el-menu-item> -->
            <el-menu-item index="/data/query">地层参数预测</el-menu-item>
            <el-menu-item index="/data/query/model">产能预测</el-menu-item>
            <el-menu-item index="/chart/visual">关键指标预测</el-menu-item>
            <el-menu-item index="/user/info">用户管理</el-menu-item>
          </el-menu>
          <div class="user">
            <div class="icon-group">
              <el-icon :size="20" color="#fff" class="hover-icon">
                <Bell />
              </el-icon>
              <el-icon :size="20" color="#fff" class="hover-icon">
                <QuestionFilled />
              </el-icon>
              <el-icon :size="20" color="#fff" class="hover-icon">
                <User />
              </el-icon>
            </div>
          </div>
        </div>
      </el-header>
      <!-- 页面头部下主体内容 -->
      <el-container>
        <router-view></router-view>
      </el-container>
    </el-container>
  </div>
</template>


<style scoped>
.layout {
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background-color: #f6f7f9;
}

.header {
  padding: 0;
  height: 60px;
  background-color: #ffffff;
  border: 2px solid #ebeef5;
}

.layout .header .header-top {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  /* 垂直居中 */
  background-color: #37465d;
  width: 100%;
  /*  确保占满父容器宽度*/
  min-width: 1200px;
  /* 根据实际内容设置最小宽度 */
}

/* logo的样式 */
.logo {
  height: 50px;
  width: 50px;
  margin-left: 20px;
  background: url('@/assets/logo.jpg') no-repeat center/contain;
  background-color: #fff;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.title {
  display: flex;
  justify-content: left;
  flex-shrink: 0;
  max-width: 300px;
  white-space: nowrap;
}

.title .main-title {
  color: #ffffff;
  font-size: 24px;
  font-weight: 600;
  line-height: 60px;
  letter-spacing: 1px;
  font-family: 'Microsoft YaHei', sans-serif;
  text-shadow: 1px 1px 3px rgba(0, 0, 0, 0.2);
  margin-left: 15px;
}

/* 标题文字样式 */
.layout .header .header-top .main-title {
  margin-left: 30px;
  color: #ffffff;
  font-size: 24px;
  /* 加大字号 */
  font-weight: 600;
  /* 中等加粗（比 bold 更精细） */
  line-height: 60px;
  /* 垂直居中 */
  letter-spacing: 1px;
  /* 增加字间距提升可读性 */
  font-family: 'Microsoft YaHei', sans-serif;
  /* 推荐使用无衬线字体 */
  text-shadow: 1px 1px 3px rgba(0, 0, 0, 0.2);
  /* 文字阴影增强立体感 */
}

/* 头部导航栏样式 */
.el-menu-demo {
  margin-left: 60px;
  background-color: transparent;
  /* 设置背景色为透明 */
  border-bottom: none;
  /* 去掉底部边框 */
  flex-wrap: nowrap;
  /* 不换行 */
  flex-grow: 1;
  /* 占据剩余空间 */
  min-width: 600px;
  /* 根据菜单项总宽度调整 */
  overflow: visible;
  /* 避免隐藏溢出内容 */
}

.el-menu-demo .el-menu-item {
  flex-shrink: 0 !important;
  /* 覆盖 Element UI 默认样式 */
  color: #fff;
  padding: 0 20px !important;
}

.el-menu-demo .el-menu-item.is-active {
  position: relative;
  background-color: transparent !important;
  color: #afc0da;
}


.el-menu-demo .el-menu-item.is-active::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: calc(100% - 20px);
  height: calc(100% - 10px);
  background-color: #3d6083;
  border-radius: 4px;
  z-index: -1;
  /* 确保文字在背景上层 */
}

/* 保持悬停效果 */
.el-menu-demo .el-menu-item:hover,
.el-menu-demo .el-menu-item.is-active:hover {
  background-color: #3d6083 !important;
  color: #afc0da !important;
}

/* 隐藏折叠菜单按钮 */
.el-menu--collapse {
  display: none !important;
}

.user {
  height: 60px;
  min-width: 200px;
  margin-right: 20px;
  margin-left: auto;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  background-color: transparent;
}

.icon-group {
  display: flex;
  gap: 25px;
  padding-right: 30px;
}

.hover-icon {
  cursor: pointer;
  transition: all 0.3s;
}

.hover-icon:hover {
  color: #afc0da !important;
  transform: scale(1.15);
}
</style>