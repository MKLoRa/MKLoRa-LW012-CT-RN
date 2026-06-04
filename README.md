# MKLoRaWANAE (React Native)

LW012-CT 设备的 React Native 版本，由 iOS 工程 `MKLoRaWAN-AE` 迁移。

- **路径**: `/Users/aa/Desktop/RN/LoRa/MKLoRaWANAE`
- **协议**: LW012-CT（见 `LW012协议_v1.0.5.md`）
- **平台**: iOS + Android
- **与 MKLoRaWAN-AD / MKLoRaWAN-CT 无关** — 独立工程，功能相近处仅作参考

## 工程结构

```
src/
  sdk/                 # 对齐 iOS SDK 层（MKAE*）
    MKAECentralManager.ts
    MKAEInterface.ts
    MKAETaskAdopter.ts
    MKAESDKDataAdopter.ts
    TaskOperationID.ts
  screens/
  navigation/
  store/
scripts/
  generate_operation_id.py
  generate_task_adopter.py
  generate_interface.py
  buildMKAEInterfaceConfig.mjs
```

## 运行

```bash
cd /Users/aa/Desktop/RN/LoRa/MKLoRaWANAE
npm install
npm start
# 另开终端
npm run ios
# 或
npm run android
```

## SDK 代码生成（更新原生后）

```bash
python3 scripts/generate_operation_id.py
python3 scripts/generate_task_adopter.py
python3 scripts/generate_interface.py
node scripts/buildMKAEInterfaceConfig.mjs
```

原生参考：`/Users/aa/Desktop/MKLoRaApp/Modules/MKLoRaWAN-AE`

图片资源从 `MKLoRaWAN-AE/Assets` 同步到 `assets/images/`（`ae_*` 前缀）。

## 阶段说明

| 阶段 | 状态 |
|------|------|
| 1. RN 工程壳 + BLE SDK + 扫描/连接 | 当前 |
| 2. 各 Tab 配置页业务逻辑 | 进行中 |
| 3. OTA / DFU | 待适配 AE 原生 |
| 4. 本地存储同步 / 数据库 | 待做 |
