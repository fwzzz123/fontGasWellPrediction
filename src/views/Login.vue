<script setup>
import { User, Lock } from '@element-plus/icons-vue'
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'
// import { userRegisterService, userLoginService } from '@/api/user'
// import { useTokenStore } from '@/stores/token'

// 默认登录表单
const isRegister = ref(false)

// 注册表单数据模型
const registerData = ref({
  username: '',
  password: '',
  rePassword: ''
})

const switchForm = (isReg) => {
  isRegister.value = isReg
  registerData.value = {
    username: '',
    password: '',
    rePassword: ''
  }
}

// 注册表单验证函数
// 检查两次输入的密码是否一致
const checkRePassword = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请再次输入密码'))
  } else if (value !== registerData.value.password) {
    callback(new Error('两次输入密码不一致'))
  } else {
    callback()
  }
}

// 表单验证规则
const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 5, max: 16, message: '长度5-16位字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 5, max: 16, message: '长度5-16位字符', trigger: 'blur' }
  ],
  rePassword: [
    { validator: checkRePassword, trigger: 'blur' }
  ]
}

// 注册函数
const register = async () => {
  try {
    const res = await userRegisterService(registerData.value)
    ElMessage.success(res.msg || '注册成功')
    switchForm(false)
  } catch (err) {
    console.error('注册失败:', err)
  }
}


// //  登录函数
// const router = useRouter()
// const tokenStore = useTokenStore()
// const login = async () => {
//   try {
//     const res = await userLoginService(registerData.value)
//     ElMessage.success(res.msg || '登录成功')
//     tokenStore.setToken(res.data)
//     router.push('/data/query')  // 登录成功后跳转到地层参数预测页面
//   } catch (err) {
//     console.error('登录失败:', err)
//   }
// }
</script>

<template>
  <div class="login-container">
    <div class="system-title">
      <h1>气井产能智能预测系统</h1>
    </div>

    <div class="form-container">
      <!-- 注册表单 -->
      <div class="form-wrapper" :class="{ 'register-form': isRegister }">
        <el-form v-if="isRegister" ref="form" :model="registerData" :rules="rules" size="large" autocomplete="off">
          <el-form-item>
            <h1>用户注册</h1>
          </el-form-item>
          <el-form-item prop="username">
            <el-input v-model="registerData.username" :prefix-icon="User" placeholder="请输入用户名" />
          </el-form-item>
          <el-form-item prop="password">
            <el-input v-model="registerData.password" :prefix-icon="Lock" type="password" placeholder="请输入密码" />
          </el-form-item>
          <el-form-item prop="rePassword">
            <el-input v-model="registerData.rePassword" :prefix-icon="Lock" type="password" placeholder="请确认密码" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" class="button" @click="register">
              立即注册
            </el-button>
          </el-form-item>
          <el-form-item class="flex">
            <el-link type="info" :underline="false" @click="switchForm(false)">
              ← 返回登录
            </el-link>
          </el-form-item>
        </el-form>

        <!-- 登录表单 -->
        <el-form v-else ref="form" :model="registerData" :rules="rules" size="large" autocomplete="off">
          <el-form-item>
            <h1>用户登录</h1>
          </el-form-item>
          <el-form-item prop="username">
            <el-input v-model="registerData.username" :prefix-icon="User" placeholder="请输入用户名" />
          </el-form-item>
          <el-form-item prop="password">
            <el-input v-model="registerData.password" :prefix-icon="Lock" type="password" placeholder="请输入密码" />
          </el-form-item>
          <el-form-item class="flex">
            <div class="flex">
              <el-checkbox>记住密码</el-checkbox>
              <el-link type="primary" :underline="false">
                忘记密码?
              </el-link>
            </div>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" class="button" @click="login">
              立即登录
            </el-button>
          </el-form-item>
          <el-form-item class="flex">
            <el-link type="info" :underline="false" @click="switchForm(true)">
              注册新账号 →
            </el-link>
          </el-form-item>
        </el-form>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.login-container {
  height: 100vh;
  width: 100vw;
  display: flex;
  position: relative;
  background:
    linear-gradient(rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.1)),
    url('@/assets/loginBg.jpg') no-repeat center/cover fixed;

  .system-title {
    position: absolute;
    left: 5%;
    top: 20%;
    transform: translateY(-50%);
    color: #d9ff00d3;
    text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);

    h1 {
      font-size: 70px;
      white-space: nowrap;
      line-height: 1.3;
      margin: 0;
    }
  }

  .form-container {
    position: absolute;
    right: 15%;
    top: 50%;
    transform: translateY(-50%);
    width: 400px;

    .form-wrapper {
      width: 100%;
      padding: 40px;
      background: rgba(255, 255, 255, 0.65);
      border-radius: 8px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);

      .el-form {
        h1 {
          font-size: 24px;
          text-align: center;
          margin-bottom: 30px;
          color: #333;
        }

        .button {
          width: 100%;
          height: 48px;
          font-size: 16px;
          margin-top: 20px;
        }

        .flex {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 20px;
        }
      }
    }
  }
}

@media (max-width: 1200px) {
  .login-container {
    .system-title {
      left: 10%;

      h1 {
        font-size: 2rem;
      }
    }

    .form-container {
      right: 10%;
    }
  }
}

@media (max-width: 768px) {
  .login-container {
    background-position: 65% center;

    .system-title {
      left: 50%;
      top: 20%;
      transform: translateX(-50%);
      width: 100%;
      text-align: center;

      h1 {
        font-size: 1.8rem;
      }
    }

    .form-container {
      right: 50%;
      top: 55%;
      transform: translate(50%, -50%);
      width: 90%;
      max-width: 400px;

      .form-wrapper {
        padding: 30px;
      }
    }
  }
}
</style>