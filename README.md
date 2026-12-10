# MKLoRaWANAE (LW012-CT) — React Native App

React Native cross-platform configuration app (iOS + Android) for the **LW012-CT** device. The BLE SDK and page structure are ported from the native iOS module `MKLoRaWAN-AE`.

| Item | Value |
| --- | --- |
| Product | LW012-CT |
| Protocol | LW012 protocol V1.0.5 |
| RN project | `MKLoRaWANAE` |
| SDK prefix | `MKAE` (`mk_ae_*`) |
| Scan service UUID | `AA17` |
| Command characteristic | `AA02` |
| Native reference | `/Users/aa/Desktop/MKLoRaApp/Modules/MKLoRaWAN-AE` |

## Design instructions

The BLE layer mirrors the native SDK and lives in `src/sdk/`:

- `MKAECentralManager` — global manager: Bluetooth state, scanning, connection, the serial task queue and notification callbacks.
- `MKAEInterface` — read commands and data parsing after the device is connected.
- `MKAEInterfaceConfig` — configuration (write) commands.
- `MKAETaskAdopter` — frame parsing and task-ID mapping.
- `MKAESDKDefines` — protocol constants and enums.
- `MKAEConnectModel` — connection/session state.

## Scanning Stage

In this stage `MKAECentralManager` scans and parses the advertisement data of LW012-CT devices.

```ts
import MKAECentralManager from './src/sdk/MKAECentralManager';

const manager = MKAECentralManager.shared();
manager.delegate = {
  mk_ae_receiveDevice: device => {
    console.log(device.deviceName, device.macAddress, device.rssi, device.voltage);
  },
};
await manager.startScan();
// Stop when the device list is ready.
manager.stopScan();
```

## Connection Stage

The advertisement data includes whether the device requires a password (`needPassword`). Pass an 8-character password when required; otherwise connect without a password.

```ts
await manager.connectPeripheral(device.id);              // no password
await manager.connectPeripheral(device.id, '12345678');  // password required
```

```ts
await manager.disconnect();
```

# Get Started

### Development environment

- Node.js >= 22 and npm.
- iOS: Xcode + CocoaPods; run `cd ios && pod install` before building.
- Android: Android Studio (SDK 36), JDK 17+ and USB debugging enabled on the phone.

### Install and run

```bash
cd /Users/aa/Desktop/RN/LoRa/MKLoRaWANAE
npm install
npm start
```

In another terminal:

```bash
npm run ios      # iOS
# or
npm run android  # Android
```

On Android, if Metro cannot connect, run `npm run android:reverse` and build again. Grant Bluetooth and location / nearby-devices permissions on first launch.

## Start Developing

### Get the shared instance of the manager

```ts
const manager = MKAECentralManager.shared();
```

### 1. Scan for devices

```ts
manager.delegate = {
  mk_ae_receiveDevice: device => {
    // device: ScannedDeviceModel
  },
};
await manager.startScan();
manager.stopScan();
```

### 2. Connect to a device

```ts
try {
  const device = await manager.connectPeripheral(deviceId, password);
  // connected
} catch (error) {
  // connection failed
}
```

### 3. Monitor the connection state

```ts
const status = manager.connectStatus;        // CentralConnectStatus
const bluetooth = manager.centralStatus();   // CentralManagerStatus
```

```ts
manager.setTabBarDisconnectListener({
  onDisconnectType: type => {
    // mk_ae_deviceDisconnectTypeNotification
  },
  onConnectStateChanged: () => {
    // mk_ae_peripheralConnectStateChangedNotification
  },
  onCentralStateChanged: () => {
    // mk_ae_centralManagerStateChangedNotification
  },
});
```

The raw notification names are exported as well:

```ts
import {NOTIFICATIONS} from './src/sdk/MKAECentralManager';
// NOTIFICATIONS.connectStateChanged / centralStateChanged / deviceDisconnectType
```

### 4. Read and configure the device

After the device is connected, use the helpers in `MKAEInterface` (reads) and `MKAEInterfaceConfig` (configuration). They are thin wrappers around the manager's serial task queue:

```ts
manager.addTaskWithTaskID(
  operationID,
  commandHex,
  response => {
    // response.result contains the parsed data
  },
  error => {
    // handle the error
  },
);
```

Read and config helpers follow the native block pattern: `helper(sucBlock, failedBlock)`.

### 5. Monitor device logs

```ts
manager.logDelegate = {
  mk_ae_receiveLog: log => {
    console.log(log);
  },
};
manager.notifyLogData(true);
```

## SDK code generation

Regenerate the TypeScript protocol layer from the native SDK after updating the native module:

```bash
python3 scripts/generate_operation_id.py
python3 scripts/generate_task_adopter.py
python3 scripts/generate_interface.py
node scripts/buildMKAEInterfaceConfig.mjs
```

## Project notes

- Independent from `MKLoRaWAN-AD` and `MKLoRaWAN-CT`; similar features are reference only.
- RN shell, BLE SDK and scanning/connection are implemented; the tab configuration pages are in progress. OTA/DFU and local data sync are pending.
- Main screens: Scan, LoRa, Position, General, Device settings, Device info, Update (OTA) and About.

# Change log

* 20261210 Rewrite the README in English;
