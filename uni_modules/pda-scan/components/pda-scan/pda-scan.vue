<template>
  <view></view>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from "vue";
import scannerManager from "./scanner";

const props = defineProps({
  autoStart: { type: Boolean, default: true },
  debounce: { type: Number, default: 1000 },
  scanAction: { type: String, default: "android.intent.ACTION_DECODE_DATA" },
  resultKey: { type: String, default: "barcode_string" },
  maxResults: { type: Number, default: 10 },
});
const results = ref([]);
const error = ref("");
const config = reactive({ scanAction: "", resultKey: "" });

const emit = defineEmits([
  "init",
  "start",
  "pause",
  "resume",
  "stop",
  "success",
  "error",
  "destroy",
]);
function applyConfig() {
  scannerManager.setConfig({
    scanAction: props.scanAction,
    resultKey: props.resultKey,
  });
  scannerManager.setScanDebounceTime(props.debounce);
  scannerManager.setMaxResults(props.maxResults);
  const cfg = scannerManager.getConfig() || {};
  config.scanAction = cfg.scanAction || "";
  config.resultKey = cfg.resultKey || "";
}

function onInit() {
  error.value = "";
  applyConfig();
  const ok = scannerManager.init();
  if (!ok) {
    error.value = "初始化失败，请检查设备广播配置";
  } else {
    scannerManager.onSuccess(handleSuccess);
    scannerManager.onError(handleError);
  }
  emit("init", ok);
  return ok;
}

function onStart() {
  error.value = "";
  if (!onInit()) {
    error.value = "初始化失败，请检查设备广播配置";
    return false;
  }
  const ok = scannerManager.start();
  if (!ok) error.value = "扫描启动失败，检查是否已初始化";
  emit("start");
  return ok;
}

function onPause() {
  scannerManager.pause();
  emit("pause");
}

function onResume() {
  scannerManager.resume();
  emit("resume");
}

function onStop() {
  scannerManager.stop();
  emit("stop");
}

function handleSuccess(code, list) {
  error.value = "";
  results.value = Array.isArray(list) ? [...list] : [];
  emit("success", code, list);
}

function destroy() {
  scannerManager.destroy();
  emit("destroy");
}

function handleError(err) {
  error.value = err;
  emit("error", err);
}

onMounted(() => {
  if (props.autoStart) {
    onStart();
  }
});

onUnmounted(() => {
  console.log("onUnmounted");
  // scannerManager.destroy();
});

// 暴露方法供父组件调用
defineExpose({
  onStart,
  onStop,
  onPause,
  onResume,
  destroy,
});
</script>
