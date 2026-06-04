import MKAEInterface from '../sdk/MKAEInterface';
import MKAEInterfaceConfig from '../sdk/MKAEInterfaceConfig';
import MKAECentralManager from '../sdk/MKAECentralManager';
import {parseFilterAdvNameList} from '../sdk/MKAESDKDataAdopter';
import {BluetoothFixMechanism, LoRaWanModem} from '../sdk/MKAESDKDefines';
import {
  type BleFixState,
  SAVE_VALIDATION_MSG_BLE,
  validateBleFix,
} from './bleFixModel';
import {
  type GpsFixState,
  type OutdoorFixState,
  SAVE_VALIDATION_MSG_GPS,
  SAVE_VALIDATION_MSG_OUTDOOR,
  validateGpsFix,
  validateOutdoorFix,
} from './gpsFixModel';
import {
  type FilterByListState,
  SAVE_VALIDATION_MSG_FILTER,
  formatHexList,
  validateAdvNameList,
  validateMacList,
} from './filterByListModel';
import {
  type ConnectionSettingsState,
  DEFAULT_CONNECTION_SETTINGS,
  SAVE_VALIDATION_MSG,
  exchangeRegionFromDevice,
  deviceModemToUiModel,
  uiRegionToLoRaWanRegion,
  showCHSection,
  showDutySection,
  showJoinSection,
  uiModemToDeviceModem,
  validateConnectionSettings,
} from './connectionSettingsModel';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

type ConfigFn = (suc?: () => void, failed?: (e: Error) => void) => void;

/** 全局串行 BLE 队列，避免多 Tab / 并发导致应答错位、超时 */
let bleReadChain: Promise<unknown> = Promise.resolve();

function enqueueBleRead<T>(fn: () => Promise<T>): Promise<T> {
  const run = () => bleReadChain.then(fn, fn);
  const result = run();
  bleReadChain = result.catch(() => undefined);
  return result;
}

export function readPromise(fn: ReadFn): Promise<Record<string, unknown>> {
  return enqueueBleRead(
    () =>
      new Promise((resolve, reject) => {
        fn(
          data => {
            const payload = data as {result?: Record<string, unknown>} | undefined;
            if (payload?.result != null) {
              resolve(payload.result);
              return;
            }
            reject(new Error('Request data error'));
          },
          err => reject(err),
        );
      }),
  );
}

export function configPromise(fn: ConfigFn): Promise<void> {
  return enqueueBleRead(
    () =>
      new Promise((resolve, reject) => {
        fn(
          () => resolve(),
          err => reject(err),
        );
      }),
  );
}

/** 等待全局 BLE Promise 队列空闲（例如 LoRa App 页 0540 读完后，再进 Message Type） */
export async function waitForBleIdle(): Promise<void> {
  await bleReadChain;
}

export async function waitForBleReady(timeoutMs = 5000): Promise<boolean> {
  const central = MKAECentralManager.shared();
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (central.isReadyToCommunicate()) {
      return true;
    }
    await new Promise<void>(r => setTimeout(r, 80));
  }
  return central.isReadyToCommunicate();
}

export const mkaeRead = {
  lorawanModem: () => readPromise(MKAEInterface.read_lorawan_modem as ReadFn),
  lorawanRegion: () => readPromise(MKAEInterface.read_lorawan_region as ReadFn),
  lorawanNetworkStatus: () =>
    readPromise(MKAEInterface.read_lorawan_network_status as ReadFn),
  offlineFixStatus: () =>
    readPromise(MKAEInterface.read_offline_fix_status as ReadFn),
  gpsLimitUploadStatus: () =>
    readPromise(MKAEInterface.read_gps_limit_upload_status as ReadFn),
  beaconVoltageReportInBleFix: () =>
    readPromise(MKAEInterface.read_beacon_voltage_report_in_ble_fix as ReadFn),
  heartbeatInterval: () =>
    readPromise(MKAEInterface.read_heartbeat_interval as ReadFn),
  hallPowerOffStatus: () =>
    readPromise(MKAEInterface.read_hall_power_off_status as ReadFn),
  shutdownPayloadStatus: () =>
    readPromise(MKAEInterface.read_shutdown_payload_status as ReadFn),
  timeZone: () => readPromise(MKAEInterface.read_time_zone as ReadFn),
  lowPowerPayloadStatus: () =>
    readPromise(MKAEInterface.read_low_power_payload_status as ReadFn),
  lowPowerPrompt: () =>
    readPromise(MKAEInterface.read_low_power_condition1_voltage_threshold as ReadFn),
  lowPowerPayloadInterval: () =>
    readPromise(MKAEInterface.read_low_power_payload_interval as ReadFn),
  lorawanDevTimeSyncInterval: () =>
    readPromise(MKAEInterface.read_lorawan_time_sync_interval as ReadFn),
  lorawanNetworkCheckInterval: () =>
    readPromise(MKAEInterface.read_lorawan_network_check_interval as ReadFn),
  manDownPayloadData: () =>
    readPromise(MKAEInterface.read_man_down_detection_payload_data as ReadFn),
  tamperAlarmPayloadData: () =>
    readPromise(MKAEInterface.read_tamper_alarm_payload_data as ReadFn),
  heartbeatPayloadData: () =>
    readPromise(MKAEInterface.read_heartbeat_payload_data as ReadFn),
  positioningPayloadData: () =>
    readPromise(MKAEInterface.read_positioning_payload_data as ReadFn),
  lowPowerPayloadData: () =>
    readPromise(MKAEInterface.read_low_power_payload_data as ReadFn),
  shockPayloadData: () =>
    readPromise(MKAEInterface.read_shock_payload_data as ReadFn),
  eventPayloadData: () =>
    readPromise(MKAEInterface.read_event_payload_data as ReadFn),
  gpsLimitPayloadData: () =>
    readPromise(MKAEInterface.read_gps_limit_payload_data as ReadFn),
  lorawanDEVEUI: () => readPromise(MKAEInterface.read_lorawan_deveui as ReadFn),
  lorawanAPPEUI: () => readPromise(MKAEInterface.read_lorawan_appeui as ReadFn),
  lorawanAPPKEY: () => readPromise(MKAEInterface.read_lorawan_appkey as ReadFn),
  lorawanDEVADDR: () =>
    readPromise(MKAEInterface.read_lorawan_devaddr as ReadFn),
  lorawanAPPSKEY: () =>
    readPromise(MKAEInterface.read_lorawan_appskey as ReadFn),
  lorawanNWKSKEY: () =>
    readPromise(MKAEInterface.read_lorawan_nwkskey as ReadFn),
  lorawanCH: () => readPromise(MKAEInterface.read_lorawan_ch as ReadFn),
  lorawanDR: () => readPromise(MKAEInterface.read_lorawan_dr as ReadFn),
  lorawanUplinkStrategy: () =>
    readPromise(MKAEInterface.read_lorawan_uplink_strategy as ReadFn),
  lorawanDutyCycleStatus: () =>
    readPromise(MKAEInterface.read_lorawan_duty_cycle_status as ReadFn),
  lorawanADRACKLimit: () =>
    readPromise(MKAEInterface.read_lorawan_adrack_limit as ReadFn),
  lorawanADRACKDelay: () =>
    readPromise(MKAEInterface.read_lorawan_adrack_delay as ReadFn),
  blePositioningTimeout: () =>
    readPromise(MKAEInterface.read_ble_positioning_timeout as ReadFn),
  blePositioningNumberOfMac: () =>
    readPromise(MKAEInterface.read_ble_positioning_number_of_mac as ReadFn),
  bluetoothFixMechanism: () =>
    readPromise(MKAEInterface.read_bluetooth_fix_mechanism as ReadFn),
  rssiFilterValue: () =>
    readPromise(MKAEInterface.read_rssi_filter_value as ReadFn),
  filterRelationship: () =>
    readPromise(MKAEInterface.read_filter_relationship as ReadFn),
  gpsFixPositioningTimeout: () =>
    readPromise(MKAEInterface.read_gps_fix_positioning_timeout as ReadFn),
  gpsFixPDOP: () => readPromise(MKAEInterface.read_gps_fix_pdop as ReadFn),
  outdoorBLEReportInterval: () =>
    readPromise(MKAEInterface.read_outdoor_ble_report_interval as ReadFn),
  outdoorGPSReportInterval: () =>
    readPromise(MKAEInterface.read_outdoor_gps_report_interval as ReadFn),
  filterByMacPreciseMatch: () =>
    readPromise(MKAEInterface.read_filter_by_mac_precise_match as ReadFn),
  filterByMacReverseFilter: () =>
    readPromise(MKAEInterface.read_filter_by_mac_reverse_filter as ReadFn),
  filterMACAddressList: () =>
    readPromise(MKAEInterface.read_filter_mac_address_list as ReadFn),
  filterByAdvNamePreciseMatch: () =>
    readPromise(MKAEInterface.read_filter_by_adv_name_precise_match as ReadFn),
  filterByAdvNameReverseFilter: () =>
    readPromise(MKAEInterface.read_filter_by_adv_name_reverse_filter as ReadFn),
};

export const mkaeConfig = {
  offlineFix: (isOn: boolean) =>
    configPromise((s, f) => MKAEInterfaceConfig.configOfflineFix(isOn, s, f)),
  gpsLimitUploadStatus: (isOn: boolean) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configGpsLimitUploadStatus(isOn, s, f),
    ),
  beaconVoltageReportInBleFixStatus: (isOn: boolean) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configBeaconVoltageReportInBleFixStatus(isOn, s, f),
    ),
  heartbeatInterval: (interval: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configHeartbeatInterval(interval, s, f),
    ),
  timeZone: (timeZone: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configTimeZone(timeZone, s, f),
    ),
  lowPowerPayloadStatus: (isOn: boolean) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configLowPowerPayloadStatus(isOn, s, f),
    ),
  lowPowerPayloadInterval: (interval: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configLowPowerPayloadInterval(interval, s, f),
    ),
  factoryReset: () =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.factoryResetWithSucBlock(s, f),
    ),
  lorawanDevTimeSyncInterval: (interval: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configTimeSyncInterval(interval, s, f),
    ),
  lorawanNetworkCheckInterval: (interval: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configLorawanNetworkCheckInterval(interval, s, f),
    ),
  shockPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configShockPayloadWithMessageType(type, times, s, f),
    ),
  manDownPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configManDownDetectionPayloadWithMessageType(
        type,
        times,
        s,
        f,
      ),
    ),
  eventPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configEventPayloadWithMessageType(type, times, s, f),
    ),
  tamperAlarmPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configTamperAlarmPayloadWithMessageType(
        type,
        times,
        s,
        f,
      ),
    ),
  heartbeatPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configHeartbeatPayloadWithMessageType(
        type,
        times,
        s,
        f,
      ),
    ),
  lowPowerPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configLowPowerPayloadWithMessageType(
        type,
        times,
        s,
        f,
      ),
    ),
  positioningPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configPositioningPayloadWithMessageType(
        type,
        times,
        s,
        f,
      ),
    ),
  gpsLimitPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configGPSLimitPayloadWithMessageType(
        type,
        times,
        s,
        f,
      ),
    ),
  modem: (modem: LoRaWanModem) =>
    configPromise((s, f) => MKAEInterfaceConfig.configModem(modem, s, f)),
  region: (uiIndex: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configRegion(
        uiRegionToLoRaWanRegion(uiIndex),
        s,
        f,
      ),
    ),
  blePositioningTimeout: (timeout: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configBlePositioningTimeout(timeout, s, f),
    ),
  blePositioningNumberOfMac: (number: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configBlePositioningNumberOfMac(number, s, f),
    ),
  bluetoothFixMechanism: (priority: BluetoothFixMechanism) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configBluetoothFixMechanism(priority, s, f),
    ),
  rssiFilterValue: (rssi: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configRssiFilterValue(rssi, s, f),
    ),
  filterRelationship: (relationship: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configFilterRelationship(relationship, s, f),
    ),
  gpsFixPositioningTimeout: (timeout: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configGPSFixPositioningTimeout(timeout, s, f),
    ),
  gpsFixPDOP: (pdop: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configGPSFixPDOP(pdop, s, f),
    ),
  outdoorBLEReportInterval: (interval: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configOutdoorBLEReportInterval(interval, s, f),
    ),
  outdoorGPSReportInterval: (interval: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configOutdoorGPSReportInterval(interval, s, f),
    ),
  filterByMacPreciseMatch: (isOn: boolean) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configFilterByMacPreciseMatch(isOn, s, f),
    ),
  filterByMacReverseFilter: (isOn: boolean) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configFilterByMacReverseFilter(isOn, s, f),
    ),
  filterMACAddressList: (macList: string[]) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configFilterMACAddressList(macList, s, f),
    ),
  filterByAdvNamePreciseMatch: (isOn: boolean) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configFilterByAdvNamePreciseMatch(isOn, s, f),
    ),
  filterByAdvNameReverseFilter: (isOn: boolean) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configFilterByAdvNameReverseFilter(isOn, s, f),
    ),
  filterAdvNameList: (nameList: string[]) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configFilterAdvNameList(nameList, s, f),
    ),
  devEUI: (v: string) =>
    configPromise((s, f) => MKAEInterfaceConfig.configDEVEUI(v, s, f)),
  appEUI: (v: string) =>
    configPromise((s, f) => MKAEInterfaceConfig.configAPPEUI(v, s, f)),
  appKey: (v: string) =>
    configPromise((s, f) => MKAEInterfaceConfig.configAPPKEY(v, s, f)),
  devAddr: (v: string) =>
    configPromise((s, f) => MKAEInterfaceConfig.configDEVADDR(v, s, f)),
  appSkey: (v: string) =>
    configPromise((s, f) => MKAEInterfaceConfig.configAPPSKEY(v, s, f)),
  nwkSkey: (v: string) =>
    configPromise((s, f) => MKAEInterfaceConfig.configNWKSKEY(v, s, f)),
  ch: (chl: number, chh: number) =>
    configPromise((s, f) => MKAEInterfaceConfig.configCHL(chl, chh, s, f)),
  dr: (dr: number) =>
    configPromise((s, f) => MKAEInterfaceConfig.configDR(dr, s, f)),
  uplinkStrategy: (
    isOn: boolean,
    transmissions: number,
    drl: number,
    drh: number,
  ) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configUplinkStrategy(
        isOn,
        transmissions,
        drl,
        drh,
        s,
        f,
      ),
    ),
  dutyCycle: (isOn: boolean) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configDutyCycleStatus(isOn, s, f),
    ),
  adrAckLimit: (v: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configLorawanADRACKLimit(v, s, f),
    ),
  adrAckDelay: (v: number) =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configLorawanADRACKDelay(v, s, f),
    ),
  restartDevice: () =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.restartDeviceWithSucBlock(s, f),
    ),
};

function strField(res: Record<string, unknown>, key: string): string {
  const v = res[key];
  return v != null ? String(v) : '';
}

function numField(res: Record<string, unknown>, key: string): number {
  return Number(res[key] ?? 0);
}

function boolField(res: Record<string, unknown>, key: string): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  return Number(v) === 1;
}

async function readStep(
  msg: string,
  read: () => Promise<Record<string, unknown>>,
): Promise<Record<string, unknown>> {
  try {
    return await read();
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(detail === 'Operation failed' ? msg : `${msg}: ${detail}`);
  }
}

/** 对齐 MKAELoRaSettingModel readDataWithSucBlock */
export async function readConnectionSettings(): Promise<ConnectionSettingsState> {
  await waitForBleIdle();
  const base: ConnectionSettingsState = {...DEFAULT_CONNECTION_SETTINGS};

  const modemRes = await readStep('Read Modem Error', mkaeRead.lorawanModem);
  base.modem = deviceModemToUiModel(numField(modemRes, 'modem') || 1);

  const regionRes = await readStep('Read Region Error', mkaeRead.lorawanRegion);
  const deviceRegionKey = numField(regionRes, 'region');
  base.deviceRegionKey = deviceRegionKey;
  base.region = exchangeRegionFromDevice(deviceRegionKey);

  base.devEUI = strField(
    await readStep('Read DevEUI Error', mkaeRead.lorawanDEVEUI),
    'devEUI',
  );
  base.appEUI = strField(
    await readStep('Read AppEUI Error', mkaeRead.lorawanAPPEUI),
    'appEUI',
  );
  base.appKey = strField(
    await readStep('Read AppKey Error', mkaeRead.lorawanAPPKEY),
    'appKey',
  );
  base.devAddr = strField(
    await readStep('Read DevAddr Error', mkaeRead.lorawanDEVADDR),
    'devAddr',
  );
  base.appSKey = strField(
    await readStep('Read AppSKEY Error', mkaeRead.lorawanAPPSKEY),
    'appSkey',
  );
  base.nwkSKey = strField(
    await readStep('Read NWKSKEY Error', mkaeRead.lorawanNWKSKEY),
    'nwkSkey',
  );

  if (!base.needAdvanceSetting) {
    return base;
  }

  if (showCHSection(base.region)) {
    const ch = await readStep('Read CH Error', mkaeRead.lorawanCH);
    base.CHL = numField(ch, 'CHL');
    base.CHH = numField(ch, 'CHH');
  }
  if (showDutySection(base.region)) {
    const duty = await readStep(
      'Read Duty Cycle Error',
      mkaeRead.lorawanDutyCycleStatus,
    );
    base.dutyIsOn = boolField(duty, 'isOn');
  }
  if (showJoinSection(base.region)) {
    const dr = await readStep('Read Dr For Join Error', mkaeRead.lorawanDR);
    base.join = numField(dr, 'DR');
  }
  const uplink = await readStep(
    'Read Uplink  Strategy Error',
    mkaeRead.lorawanUplinkStrategy,
  );
  base.adrIsOn = boolField(uplink, 'isOn');
  base.DRL = numField(uplink, 'DRL');
  base.DRH = numField(uplink, 'DRH');

  const limit = await readStep(
    'Read ADR ACK LIMIT Error',
    mkaeRead.lorawanADRACKLimit,
  );
  base.ackLimit = strField(limit, 'value') || '1';
  const delay = await readStep(
    'Read ADR ACK DELAY Error',
    mkaeRead.lorawanADRACKDelay,
  );
  base.ackDelay = strField(delay, 'value') || '1';

  return base;
}

/** 对齐 MKAELoRaSettingModel configDataWithSucBlock */
export async function configConnectionSettings(
  state: ConnectionSettingsState,
): Promise<void> {
  if (!validateConnectionSettings(state)) {
    throw new Error(SAVE_VALIDATION_MSG);
  }

  const bleStepDelay = () =>
    new Promise<void>(r => setTimeout(r, 120));

  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg
          ? msg
          : `${msg}: ${detail}`,
      );
    }
  };

  await run('Config Modem Error', () =>
    mkaeConfig.modem(uiModemToDeviceModem(state.modem)),
  );
  await run('Config Region Error', () => mkaeConfig.region(state.region));
  await run('Config DevEUI Error', () => mkaeConfig.devEUI(state.devEUI));
  await run('Config AppEUI Error', () => mkaeConfig.appEUI(state.appEUI));

  if (state.modem === 1) {
    await run('Config DevAddr Error', () => mkaeConfig.devAddr(state.devAddr));
    await run('Config AppSKEY Error', () => mkaeConfig.appSkey(state.appSKey));
    await run('Config NWKSKEY Error', () => mkaeConfig.nwkSkey(state.nwkSKey));
  } else {
    await run('Config AppKey Error', () => mkaeConfig.appKey(state.appKey));
  }

  if (!state.needAdvanceSetting) {
    await run('Connect network error', () => mkaeConfig.restartDevice());
    return;
  }

  if (showCHSection(state.region)) {
    await run('Config CH Error', () =>
      mkaeConfig.ch(state.CHL, state.CHH),
    );
  }
  if (showDutySection(state.region)) {
    await run('Config Duty Cycle Error', () =>
      mkaeConfig.dutyCycle(state.dutyIsOn),
    );
  }
  if (showJoinSection(state.region)) {
    await run('Config DR For Join Error', () => mkaeConfig.dr(state.join));
  }
  await run('Config Uplink  Strategy Error', () =>
    mkaeConfig.uplinkStrategy(state.adrIsOn, 1, state.DRL, state.DRH),
  );
  await run('Config ADR ACK LIMIT Error', () =>
    mkaeConfig.adrAckLimit(Number(state.ackLimit)),
  );
  await run('Config ADR ACK DELAY Error', () =>
    mkaeConfig.adrAckDelay(Number(state.ackDelay)),
  );
  await run('Connect network error', () => mkaeConfig.restartDevice());
}

/** 对齐 MKAEBleFixDataModel readDataWithSucBlock */
export async function readBleFixSettings(): Promise<BleFixState> {
  await waitForBleIdle();
  const timeoutRes = await readStep('Read Timeout Error', mkaeRead.blePositioningTimeout);
  const numberRes = await readStep(
    'Read Number Error',
    mkaeRead.blePositioningNumberOfMac,
  );
  const priorityRes = await readStep(
    'Read Ble Priority Error',
    mkaeRead.bluetoothFixMechanism,
  );
  const rssiRes = await readStep('Read Filter Rssi Error', mkaeRead.rssiFilterValue);
  const relRes = await readStep(
    'Read Filter Relationship Error',
    mkaeRead.filterRelationship,
  );
  return {
    timeout: strField(timeoutRes, 'timeout') || '1',
    number: strField(numberRes, 'number') || '1',
    priority: numField(priorityRes, 'priority'),
    rssi: numField(rssiRes, 'rssi'),
    relationship: numField(relRes, 'relationship'),
  };
}

/** 对齐 MKAEBleFixDataModel configDataWithSucBlock */
export async function configBleFixSettings(state: BleFixState): Promise<void> {
  if (!validateBleFix(state)) {
    throw new Error(SAVE_VALIDATION_MSG_BLE);
  }
  const bleStepDelay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Timeout Error', () =>
    mkaeConfig.blePositioningTimeout(parseInt(state.timeout, 10)),
  );
  await run('Config Number Error', () =>
    mkaeConfig.blePositioningNumberOfMac(parseInt(state.number, 10)),
  );
  await run('Config Ble Priority Error', () =>
    mkaeConfig.bluetoothFixMechanism(state.priority as BluetoothFixMechanism),
  );
  await run('Config Filter Rssi Error', () =>
    mkaeConfig.rssiFilterValue(state.rssi),
  );
  await run('Config Filter Relationship Error', () =>
    mkaeConfig.filterRelationship(state.relationship),
  );
}

/** 对齐 MKCTLCGpsFixModel */
export async function readGpsFixSettings(): Promise<GpsFixState> {
  await waitForBleIdle();
  const timeoutRes = await readStep(
    'Read Positioning Timeout Error',
    mkaeRead.gpsFixPositioningTimeout,
  );
  const pdopRes = await readStep('Read PDOP Error', mkaeRead.gpsFixPDOP);
  return {
    timeout: strField(timeoutRes, 'timeout') || '30',
    pdop: strField(pdopRes, 'pdop') || '25',
  };
}

export async function configGpsFixSettings(state: GpsFixState): Promise<void> {
  if (!validateGpsFix(state)) {
    throw new Error(SAVE_VALIDATION_MSG_GPS);
  }
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Positioning Timeout Error', () =>
    mkaeConfig.gpsFixPositioningTimeout(parseInt(state.timeout, 10)),
  );
  await run('Config PDOP Error', () =>
    mkaeConfig.gpsFixPDOP(parseInt(state.pdop, 10)),
  );
}

/** 对齐 MKCTOutdoorFixModel */
export async function readOutdoorFixSettings(): Promise<OutdoorFixState> {
  await waitForBleIdle();
  const bleRes = await readStep(
    'Read Outdoor BLE Report Interval Error',
    mkaeRead.outdoorBLEReportInterval,
  );
  const gpsRes = await readStep(
    'Read Outdoor GPS Report Interval Error',
    mkaeRead.outdoorGPSReportInterval,
  );
  return {
    bleInterval: strField(bleRes, 'interval') || '1',
    gpsInterval: strField(gpsRes, 'interval') || '1',
  };
}

export async function configOutdoorFixSettings(
  state: OutdoorFixState,
): Promise<void> {
  if (!validateOutdoorFix(state)) {
    throw new Error(SAVE_VALIDATION_MSG_OUTDOOR);
  }
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Outdoor BLE Report Interval Error', () =>
    mkaeConfig.outdoorBLEReportInterval(parseInt(state.bleInterval, 10)),
  );
  await run('Config Outdoor GPS Report Interval Error', () =>
    mkaeConfig.outdoorGPSReportInterval(parseInt(state.gpsInterval, 10)),
  );
}

function readAdvNameListPromise(): Promise<string[]> {
  return enqueueBleRead(
    () =>
      new Promise((resolve, reject) => {
        MKAEInterface.read_filter_adv_name_list(
          data => {
            const payload = data as {result?: unknown};
            const r = payload?.result;
            if (Array.isArray(r)) {
              resolve(parseFilterAdvNameList(r as Uint8Array[]));
              return;
            }
            if (
              r &&
              typeof r === 'object' &&
              Array.isArray((r as {nameList?: string[]}).nameList)
            ) {
              resolve((r as {nameList: string[]}).nameList);
              return;
            }
            reject(new Error('Request data error'));
          },
          err => reject(err),
        );
      }),
  );
}

/** 对齐 MKCTFilterByMacModel */
export async function readFilterByMacSettings(): Promise<FilterByListState> {
  await waitForBleIdle();
  const matchRes = await readStep(
    'Read Filter Precise Match Error',
    mkaeRead.filterByMacPreciseMatch,
  );
  const filterRes = await readStep(
    'Read Reverse Filter Error',
    mkaeRead.filterByMacReverseFilter,
  );
  const listRes = await readStep('Read Mac List Error', mkaeRead.filterMACAddressList);
  return {
    match: boolField(matchRes, 'isOn'),
    filter: boolField(filterRes, 'isOn'),
    items: formatHexList(listRes.macList),
  };
}

export async function configFilterByMacSettings(
  state: FilterByListState,
): Promise<void> {
  const macList = state.items.map(s => s.trim()).filter(Boolean);
  if (!validateMacList(macList)) {
    throw new Error(SAVE_VALIDATION_MSG_FILTER);
  }
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Filter Precise Match Error', () =>
    mkaeConfig.filterByMacPreciseMatch(state.match),
  );
  await run('Config Reverse Filter Error', () =>
    mkaeConfig.filterByMacReverseFilter(state.filter),
  );
  await run('Config Mac List Error', () =>
    mkaeConfig.filterMACAddressList(macList),
  );
}

/** 对齐 MKCTFilterByAdvNameModel */
export async function readFilterByAdvNameSettings(): Promise<FilterByListState> {
  await waitForBleIdle();
  const matchRes = await readStep(
    'Read Filter Precise Match Error',
    mkaeRead.filterByAdvNamePreciseMatch,
  );
  const filterRes = await readStep(
    'Read Reverse Filter Error',
    mkaeRead.filterByAdvNameReverseFilter,
  );
  let nameList: string[] = [];
  try {
    nameList = await readAdvNameListPromise();
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(
      detail === 'Operation failed'
        ? 'Read Adv Name List Error'
        : `Read Adv Name List Error: ${detail}`,
    );
  }
  return {
    match: boolField(matchRes, 'isOn'),
    filter: boolField(filterRes, 'isOn'),
    items: nameList,
  };
}

export async function configFilterByAdvNameSettings(
  state: FilterByListState,
): Promise<void> {
  const nameList = state.items.map(s => s.trim()).filter(Boolean);
  if (!validateAdvNameList(nameList)) {
    throw new Error(SAVE_VALIDATION_MSG_FILTER);
  }
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Filter Precise Match Error', () =>
    mkaeConfig.filterByAdvNamePreciseMatch(state.match),
  );
  await run('Config Reverse Filter Error', () =>
    mkaeConfig.filterByAdvNameReverseFilter(state.filter),
  );
  await run('Config Adv Name List Error', () =>
    mkaeConfig.filterAdvNameList(nameList),
  );
}

export type {ConnectionSettingsState};
export type {BleFixState} from './bleFixModel';
export type {GpsFixState, OutdoorFixState} from './gpsFixModel';
export type {FilterByListState} from './filterByListModel';

export type MessageTypePayloadState = {
  heartbeat: {type: number; maxTimes: number};
  lowPower: {type: number; maxTimes: number};
  position: {type: number; maxTimes: number};
  shock: {type: number; maxTimes: number};
  manDown: {type: number; maxTimes: number};
  event: {type: number; maxTimes: number};
  tamperAlarm: {type: number; maxTimes: number};
  gpsLimit: {type: number; maxTimes: number};
};

/** 对齐 MKAEMessageTypeModel readDataWithSucBlock */
export async function readMessageTypeSettings(): Promise<MessageTypePayloadState> {
  await waitForBleIdle();
  const steps: Array<[string, () => Promise<Record<string, unknown>>]> = [
    ['Read Heartbeat Payload Error', mkaeRead.heartbeatPayloadData],
    ['Read Low-Power Payload Error', mkaeRead.lowPowerPayloadData],
    ['Read Positioning Payload Error', mkaeRead.positioningPayloadData],
    ['Read Shock Payload Error', mkaeRead.shockPayloadData],
    ['Read Man Down Payload Error', mkaeRead.manDownPayloadData],
    ['Read Event Payload Error', mkaeRead.eventPayloadData],
    ['Read Tampe Alarm Payload Error', mkaeRead.tamperAlarmPayloadData],
    ['Read GPS Payload Error', mkaeRead.gpsLimitPayloadData],
  ];
  const results: Array<{type: number; maxTimes: number}> = [];
  for (const [msg, read] of steps) {
    try {
      results.push(parsePayloadReadResult(await read()));
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(detail === 'Operation failed' ? msg : `${msg}: ${detail}`);
    }
  }
  const [
    heartbeat,
    lowPower,
    position,
    shock,
    manDown,
    event,
    tamperAlarm,
    gpsLimit,
  ] = results;
  return {heartbeat, lowPower, position, shock, manDown, event, tamperAlarm, gpsLimit};
}

/** 对齐 MKAEMessageTypeModel configDataWithSucBlock */
export async function configMessageTypeSettings(
  state: MessageTypePayloadState,
): Promise<void> {
  await waitForBleIdle();
  const bleStepDelay = () => new Promise<void>(r => setTimeout(r, 120));
  const steps: Array<
    [string, (type: number, times: number) => Promise<void>, {type: number; maxTimes: number}]
  > = [
    ['Config Heartbeat Payload Error', mkaeConfig.heartbeatPayload, state.heartbeat],
    ['Config Low-Power Payload Error', mkaeConfig.lowPowerPayload, state.lowPower],
    ['Config Positioning Payload Error', mkaeConfig.positioningPayload, state.position],
    ['Config Shock Payload Error', mkaeConfig.shockPayload, state.shock],
    ['Config Man Down Payload Error', mkaeConfig.manDownPayload, state.manDown],
    ['Config Event Payload Error', mkaeConfig.eventPayload, state.event],
    ['Config Tampe Alarm Payload Error', mkaeConfig.tamperAlarmPayload, state.tamperAlarm],
    ['Config GPS Payload Error', mkaeConfig.gpsLimitPayload, state.gpsLimit],
  ];
  for (const [msg, config, payload] of steps) {
    try {
      await config(payload.type, payload.maxTimes + 1);
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  }
}

/** 解析 payload 读结果：retransmissionTimes 为 1~4，UI 下标为 times-1 */
export function parsePayloadReadResult(
  res: Record<string, unknown>,
): {type: number; maxTimes: number} {
  const type = Number(res.type ?? 0);
  const retrans = Number(res.retransmissionTimes ?? 1);
  return {type, maxTimes: Math.max(0, Math.min(3, retrans - 1))};
}

export function apiErrorMessage(e: unknown): string {
  if (e instanceof Error) {
    return e.message || 'Operation failed';
  }
  return 'Operation failed';
}
