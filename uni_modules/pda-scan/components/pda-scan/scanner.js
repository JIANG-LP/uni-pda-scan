class ScannerManager {
  constructor() {
    this.main = null;
    this.receiver = null;
    this.filter = null;
    this.callbacks = {
      onSuccess: [],
      onError: [],
    };
    this.isScanning = false;
    this.isPaused = false;
    this.scanResults = [];
    this.maxResults = 10;

    this.config = {
      scanAction: "android.intent.ACTION_DECODE_DATA",
      resultKey: "barcode_string",
    };

    this.lastScanTime = 0;
    this.scanDebounceTime = 1000;
  }

  init() {
    try {
      this.main = plus.android.runtimeMainActivity();
      const IntentFilter = plus.android.importClass(
        "android.content.IntentFilter"
      );

      this.filter = new IntentFilter();
      this.filter.addAction(this.config.scanAction); //广播动作
      this.receiver = plus.android.implements(
        "io.dcloud.feature.internal.reflect.BroadcastReceiver",
        {
          onReceive: (context, intent) => {
            plus.android.importClass(intent);
            const code = intent.getStringExtra(this.config.resultKey); //广播标签
            console.log(code);
            
            if (this.isPaused) return;
            if (code) {
              const cleanCode = code.replace(/\n/g, "");
              
              if (this._isDuplicateScan(cleanCode)) {
                return;
              }

              this._recordScan(cleanCode);

              this._handleSuccess(cleanCode);
            } else {
              this._handleError("未扫描到有效数据");
            }
          },
        }
      );
      return true;
    } catch (error) {
      console.log(error);
      this._handleError("扫描初始化失败: " + error.message);
      return false;
    }
  }

  setConfig(options = {}) {
    const { scanAction, resultKey } = options;
    if (scanAction) {
      this.config.scanAction = scanAction;
    }
    if (resultKey) {
      this.config.resultKey = resultKey;
    }
    if (this.filter) {
      this._applyFilterActions();
    }
  }

  getConfig() {
    return { ...this.config };
  }

  _isDuplicateScan(code) {
    const now = Date.now();
    if (now - this.lastScanTime < this.scanDebounceTime) {
      return true;
    }
    return false;
  }

  _recordScan(code) {
    this.lastScanTime = Date.now();
  }

  resetScanRecord() {
    this.lastScanTime = 0;
  }

  setScanDebounceTime(time) {
    this.scanDebounceTime = time;
  }

  start() {
    if (this.main && this.receiver && this.filter && !this.isScanning) {
      try {
        this.main.registerReceiver(this.receiver, this.filter);
        this.isScanning = true;
        return true;
      } catch (error) {
        console.log(error);
        this._handleError("启动扫描失败: " + error.message);
        return false;
      }
    }
    return false;
  }

  stop() {
    this.resetScanRecord();
    if (this.main && this.receiver && this.isScanning) {
      try {
        this.main.unregisterReceiver(this.receiver);
        this.isScanning = false;
        this.isPaused = false;
        return true;
      } catch (error) {
        this._handleError("停止扫描失败: " + error.message);
        return false;
      }
    }
    return false;
  }

  pause() {
    this.isPaused = true;
  }

  resume() {
    this.isPaused = false;
  }

  onSuccess(callback) {
    if (typeof callback === "function") {
      this.callbacks.onSuccess.push(callback);
    }
  }

  onError(callback) {
    if (typeof callback === "function") {
      this.callbacks.onError.push(callback);
    }
  }

  removeCallback(type, callback) {
    if (this.callbacks[type]) {
      const index = this.callbacks[type].indexOf(callback);
      if (index > -1) {
        this.callbacks[type].splice(index, 1);
      }
    }
  }

  clearResults() {
    this.scanResults = [];
  }

  getResults() {
    return [...this.scanResults];
  }

  setMaxResults(max) {
    this.maxResults = max;
  }

  _handleSuccess(code) {
    this.scanResults.unshift(code);
    if (this.scanResults.length > this.maxResults) {
      this.scanResults.pop();
    }

    this.callbacks.onSuccess.forEach((callback) => {
      try {
        callback(code, this.getResults());
      } catch (e) {
        console.error("Scanner success callback error:", e);
      }
    });
  }

  _handleError(error) {
    this.callbacks.onError.forEach((callback) => {
      try {
        callback(error);
      } catch (e) {
        console.error("Scanner error callback error:", e);
      }
    });
  }

  destroy() {
    this.stop();
    this.callbacks.onSuccess = [];
    this.callbacks.onError = [];
    this.scanResults = [];
    this.resetScanRecord();
    this.isPaused = false;
  }
}

const scannerManager = new ScannerManager();

export default scannerManager;
