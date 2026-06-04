import {ScannedDeviceModel} from '../sdk/MKAESDKDefines';

export interface ScanListItem extends ScannedDeviceModel {
  scanTime: string;
  lastScanDate: number;
}
