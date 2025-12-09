<template>
  <view class="container">
    <view class="header">
      <text class="title">PDA 扫码 Demo</text>
    </view>

    <!-- PDA 扫码组件 -->
    <pda-scan
      ref="pdaScanRef"
      :scanAction="scanAction"
      :resultKey="resultKey"
      :debounce="debounce"
      :maxResults="maxResults"
      :autoStart="autoStart"
      @success="onScanSuccess"
      @error="onScanError"
      @start="onScanStart"
      @stop="onScanStop"
      @pause="onScanPause"
      @resume="onScanResume"
    />

    <!-- 配置区域 -->
    <view class="config-section">
      <view class="section-title">配置参数</view>
      <view class="config-item">
        <text class="label">广播动作:</text>
        <input
          class="input"
          v-model="scanAction"
          placeholder="android.intent.ACTION_DECODE_DATA"
        />
      </view>
      <view class="config-item">
        <text class="label">数据标签:</text>
        <input class="input" v-model="resultKey" placeholder="barcode_string" />
      </view>
      <view class="config-item">
        <text class="label">防抖时间(ms):</text>
        <input
          class="input"
          type="number"
          v-model.number="debounce"
          placeholder="1000"
        />
      </view>
      <view class="config-item">
        <text class="label">自动启动:</text>
        <switch :checked="autoStart" @change="onAutoStartChange" />
      </view>
    </view>

    <!-- 控制按钮 -->
    <view class="control-section">
      <view class="section-title">控制操作</view>
      <view class="button-group">
        <button
          class="btn btn-primary"
          @click="handleStart"
          :disabled="isRunning"
        >
          启动扫描
        </button>
        <button
          class="btn btn-secondary"
          @click="handleStop"
          :disabled="!isRunning"
        >
          停止扫描
        </button>
        <button
          class="btn btn-secondary"
          @click="handlePause"
          :disabled="!isRunning || isPaused"
        >
          暂停
        </button>
        <button
          class="btn btn-secondary"
          @click="handleResume"
          :disabled="!isRunning || !isPaused"
        >
          恢复
        </button>
      </view>
    </view>

    <!-- 状态显示 -->
    <view class="status-section">
      <view class="section-title">运行状态</view>
      <view class="status-item">
        <text class="status-label">状态:</text>
        <text
          class="status-value"
          :class="{ 'status-success': isRunning, 'status-error': errorMsg }"
        >
          {{ statusText }}
        </text>
      </view>
      <view class="status-item" v-if="errorMsg">
        <text class="status-label">错误:</text>
        <text class="status-error">{{ errorMsg }}</text>
      </view>
    </view>

    <!-- 扫码结果 -->
    <view class="result-section">
      <view class="section-title">
        扫码结果
        <button class="btn-clear" @click="clearResults">清空</button>
      </view>
      <view v-if="scanResults.length === 0" class="empty-result">
        <text>暂无扫码结果</text>
      </view>
      <view v-else class="result-list">
        <view
          v-for="(result, index) in scanResults"
          :key="index"
          class="result-item"
        >
          <view class="result-header">
            <text class="result-index">#{{ index + 1 }}</text>
            <text class="result-time">{{ formatTime(result.time) }}</text>
          </view>
          <view class="result-code">
            <text class="code-label">条码:</text>
            <text class="code-value" selectable>{{ result.code }}</text>
          </view>
          <view
            v-if="result.list && result.list.length > 0"
            class="result-details"
          >
            <text class="details-label">扫描记录:</text>
            <text class="details-value">{{ JSON.stringify(result.list) }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from "vue";
import PdaScan from "@/uni_modules/pda-scan/components/pda-scan/pda-scan.vue";

// 组件引用
const pdaScanRef = ref(null);

// 配置参数
const scanAction = ref("android.intent.ACTION_DECODE_DATA");
const resultKey = ref("barcode_string");
const debounce = ref(1000);
const maxResults = ref(10);
const autoStart = ref(true);

// 状态管理
const isRunning = ref(false);
const isPaused = ref(false);
const errorMsg = ref("");
const scanResults = ref([]);

// 计算状态文本
const statusText = computed(() => {
  if (errorMsg.value) return "错误";
  if (isRunning.value) {
    return isPaused.value ? "已暂停" : "运行中";
  }
  return "已停止";
});

// 扫码成功回调
function onScanSuccess(code, list) {
  console.log("扫码成功:", code, list);
  scanResults.value.unshift({
    code: code || "",
    list: list || [],
    time: Date.now(),
  });
  // 限制最多显示 50 条记录
  if (scanResults.value.length > 50) {
    scanResults.value = scanResults.value.slice(0, 50);
  }
}

// 扫码错误回调
function onScanError(err) {
  console.error("扫码错误:", err);
  errorMsg.value = err || "未知错误";
  setTimeout(() => {
    errorMsg.value = "";
  }, 5000);
}

// 扫描启动回调
function onScanStart() {
  console.log("扫描已启动");
  isRunning.value = true;
  isPaused.value = false;
  errorMsg.value = "";
}

// 扫描停止回调
function onScanStop() {
  console.log("扫描已停止");
  isRunning.value = false;
  isPaused.value = false;
}

// 扫描暂停回调
function onScanPause() {
  console.log("扫描已暂停");
  isPaused.value = true;
}

// 扫描恢复回调
function onScanResume() {
  console.log("扫描已恢复");
  isPaused.value = false;
}

// 控制方法
function handleStart() {
  console.log("启动扫描");
  if (pdaScanRef.value) {
    pdaScanRef.value.onStart();
    isRunning.value = true;
    isPaused.value = false;
    errorMsg.value = "";
  }
}

function handleStop() {
  if (pdaScanRef.value) {
    pdaScanRef.value.onStop();
    isRunning.value = false;
    isPaused.value = false;
  }
}

function handlePause() {
  if (pdaScanRef.value) {
    pdaScanRef.value.onPause();
    isPaused.value = true;
  }
}

function handleResume() {
  if (pdaScanRef.value) {
    pdaScanRef.value.onResume();
    isPaused.value = false;
  }
}

function handleDestroy() {
  if (pdaScanRef.value) {
    pdaScanRef.value.destroy();
  }
}

// 自动启动开关变化
function onAutoStartChange(e) {
  autoStart.value = e.detail.value;
}

// 清空结果
function clearResults() {
  scanResults.value = [];
}

// 格式化时间
function formatTime(timestamp) {
  const date = new Date(timestamp);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}
</script>

<style scoped>
.container {
  padding: 20rpx;
  background-color: #f5f5f5;
  min-height: 100vh;
}

.header {
  background-color: #007aff;
  color: #fff;
  padding: 30rpx;
  border-radius: 10rpx;
  margin-bottom: 20rpx;
  text-align: center;
}

.title {
  font-size: 36rpx;
  font-weight: bold;
}

.config-section,
.control-section,
.status-section,
.result-section {
  background-color: #fff;
  border-radius: 10rpx;
  padding: 20rpx;
  margin-bottom: 20rpx;
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 20rpx;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.config-item {
  display: flex;
  align-items: center;
  margin-bottom: 20rpx;
}

.label {
  width: 200rpx;
  font-size: 28rpx;
  color: #666;
}

.input {
  flex: 1;
  border: 1px solid #ddd;
  border-radius: 5rpx;
  padding: 10rpx 15rpx;
  font-size: 28rpx;
}

.button-group {
  display: flex;
  flex-wrap: wrap;
  gap: 15rpx;
}

.btn {
  flex: 1;
  min-width: 150rpx;
  padding: 20rpx;
  border-radius: 8rpx;
  font-size: 28rpx;
  border: none;
}

.btn-primary {
  background-color: #007aff;
  color: #fff;
}

.btn-secondary {
  background-color: #34c759;
  color: #fff;
}

.btn:disabled {
  background-color: #ccc;
  color: #999;
}

.status-item {
  display: flex;
  align-items: center;
  margin-bottom: 15rpx;
}

.status-label {
  width: 120rpx;
  font-size: 28rpx;
  color: #666;
}

.status-value {
  flex: 1;
  font-size: 28rpx;
  color: #666;
}

.status-success {
  color: #34c759;
}

.status-error {
  color: #ff3b30;
}

.empty-result {
  text-align: center;
  padding: 60rpx 0;
  color: #999;
  font-size: 28rpx;
}

.result-list {
  max-height: 800rpx;
  overflow-y: auto;
}

.result-item {
  border: 1px solid #eee;
  border-radius: 8rpx;
  padding: 20rpx;
  margin-bottom: 15rpx;
  background-color: #fafafa;
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10rpx;
}

.result-index {
  font-size: 26rpx;
  color: #007aff;
  font-weight: bold;
}

.result-time {
  font-size: 24rpx;
  color: #999;
}

.result-code {
  display: flex;
  align-items: center;
  margin-bottom: 10rpx;
}

.code-label {
  width: 100rpx;
  font-size: 28rpx;
  color: #666;
}

.code-value {
  flex: 1;
  font-size: 28rpx;
  color: #333;
  font-weight: bold;
  word-break: break-all;
}

.result-details {
  margin-top: 10rpx;
  padding-top: 10rpx;
  border-top: 1px solid #eee;
}

.details-label {
  font-size: 24rpx;
  color: #999;
}

.details-value {
  font-size: 24rpx;
  color: #666;
  word-break: break-all;
}

.btn-clear {
  font-size: 24rpx;
  color: #ff3b30;
  background: none;
  border: none;
  padding: 0;
}
</style>
