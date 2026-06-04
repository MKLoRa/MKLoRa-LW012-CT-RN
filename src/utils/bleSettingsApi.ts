import MKAEInterface from '../sdk/MKAEInterface';
import MKAEInterfaceConfig from '../sdk/MKAEInterfaceConfig';
import {
  apiErrorMessage,
  configPromise,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './mkaeApi';
import {
  type BleSettingsState,
  SAVE_VALIDATION_MSG_BLE_SETTINGS,
  txPowerFromLabel,
  validateBleSettings,
} from './bleSettingsModel';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

async function readStep(
  msg: string,
  fn: () => Promise<Record<string, unknown>>,
): Promise<Record<string, unknown>> {
  try {
    return await fn();
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(detail === 'Operation failed' ? msg : `${msg}: ${detail}`);
  }
}

function strField(res: Record<string, unknown>, key: string): string {
  const v = res[key];
  return v != null ? String(v) : '';
}

function boolField(res: Record<string, unknown>, key: string): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  return v === true || v === 'true' || v === '01' || v === 1;
}

/** 对齐 MKAEBleSettingsModel readDataWithSucBlock 顺序 */
export async function readBleSettings(): Promise<BleSettingsState> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }

  const nameRes = await readStep('Read Device Name Error', () =>
    readPromise(MKAEInterface.read_device_name as ReadFn),
  );
  const timeoutRes = await readStep('Read Broadcast Timeout Error', () =>
    readPromise(MKAEInterface.read_broadcast_timeout as ReadFn),
  );
  const needRes = await readStep('Read Need Password Error', () =>
    readPromise(MKAEInterface.read_connectation_need_password as ReadFn),
  );
  const txRes = await readStep('Read Tx Power Error', () =>
    readPromise(MKAEInterface.read_tx_power as ReadFn),
  );
  const intervalRes = await readStep('Read Adv Interval Error', () =>
    readPromise(MKAEInterface.read_adv_interval as ReadFn),
  );
  const beaconRes = await readStep('Read Beacon Mode Error', () =>
    readPromise(MKAEInterface.read_beacon_status as ReadFn),
  );

  return {
    advName: strField(nameRes, 'deviceName'),
    interval: strField(intervalRes, 'interval'),
    timeout: strField(timeoutRes, 'timeout'),
    needPassword: boolField(needRes, 'need'),
    beaconMode: boolField(beaconRes, 'isOn'),
    txPower: txPowerFromLabel(strField(txRes, 'txPower')),
  };
}

/** 对齐 MKAEBleSettingsModel configDataWithSucBlock 顺序 */
export async function configBleSettings(state: BleSettingsState): Promise<void> {
  if (!validateBleSettings(state)) {
    throw new Error(SAVE_VALIDATION_MSG_BLE_SETTINGS);
  }
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }

  const interval = parseInt(state.interval, 10);
  const timeout = parseInt(state.timeout, 10);

  await readStep('Config Device Name Error', () =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configDeviceName(state.advName, s, f),
    ).then(() => ({})),
  );
  await readStep('Config Broadcast Timeout Error', () =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configBroadcastTimeout(timeout, s, f),
    ).then(() => ({})),
  );
  await readStep('Config Need Password Error', () =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configNeedPassword(state.needPassword, s, f),
    ).then(() => ({})),
  );
  await readStep('Config Tx Power Error', () =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configTxPower(state.txPower, s, f),
    ).then(() => ({})),
  );
  await readStep('Config Adv Interval Error', () =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configAdvInterval(interval, s, f),
    ).then(() => ({})),
  );
  await readStep('Config Beacon Mode Error', () =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configBeaconStatus(state.beaconMode, s, f),
    ).then(() => ({})),
  );
}

export async function configBlePassword(password: string): Promise<void> {
  if (password.length !== 8) {
    throw new Error(
      'The password should be 8 characters.Please try again.',
    );
  }
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
  await readStep('Config Password Error', () =>
    configPromise((s, f) =>
      MKAEInterfaceConfig.configPassword(password, s, f),
    ).then(() => ({})),
  );
}
