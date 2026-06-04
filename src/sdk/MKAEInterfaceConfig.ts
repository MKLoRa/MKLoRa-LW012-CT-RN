/**
 * MKAEInterface+MKAEConfig — full write/config API (aligned with iOS SDK)
 */

import {TaskOperationID} from './TaskOperationID';
import {fetchHexValue, hexStringFromSignedNumber} from '../utils/BleHexUtils';
import {
  BluetoothFixMechanism,
  DeviceMode,
  LoRaWanModem,
  FilterByOther,
  LoRaWanRegion,
  PositioningStrategy,
  TxPower,
} from './MKAESDKDefines';
import type {IndicatorSettings} from './MKAESDKDataAdopter';
import {
  type BLEFilterRawData,
  type FailedBlock,
  type SucBlock,
  type TimeSegmentedModePeriod,
  type TimingModeTimePoint,
  buildAsciiContentCommand,
  buildAsciiNameCommand,
  buildFilterMacListCommand,
  buildFilterOtherConditionsCommand,
  buildFilterTagOrTofListCommand,
  buildHexFieldCommand,
  buildVariableHexCommand,
  configBool,
  configData,
  configPayloadMessageType,
  fetchBluetoothFixMechanismString,
  fetchDeviceModeValue,
  fetchPositioningStrategyCommand,
  fetchTimingModeReportingTimePoint,
  fetchTxPower,
  fetchimeSegmentedModeTimePeriodSetting,
  lorawanRegionString,
  paramsError,
  parseIndicatorSettingsCommand,
  parseOtherRelationshipToCmd,
  passwordToHex,
  sendChunkedAdvNameList,
} from './MKAEConfigSupport';


export const MKAEInterfaceConfig = {
  configDeviceTime(timestamp: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigDeviceTimeOperation, `ed01002004${fetchHexValue(timestamp, 4)}`, suc, failed);
  },
  configTimeZone(timeZone: number, suc?: SucBlock, failed?: FailedBlock) {
    if (timeZone < -24 || timeZone > 28) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigTimeZoneOperation, `ed01002101${hexStringFromSignedNumber(timeZone)}`, suc, failed);
  },
  configHeartbeatInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 300 || interval > 86400) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigHeartbeatIntervalOperation, `ed01002204${fetchHexValue(interval, 4)}`, suc, failed);
  },
  configIndicatorSettings(settings: IndicatorSettings, suc?: SucBlock, failed?: FailedBlock) {
    const v = parseIndicatorSettingsCommand(settings);
    if (!v) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigIndicatorSettingsOperation, `ed01002301${v}`, suc, failed);
  },
  configPassword(password: string, suc?: SucBlock, failed?: FailedBlock) {
    if (password.length !== 8) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigPasswordOperation, `ed01020108${passwordToHex(password)}`, suc, failed);
  },
  configDeviceName(deviceName: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildAsciiNameCommand('ed010206', deviceName);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigDeviceNameOperation, cmd, suc, failed);
  },
  configWorkMode(deviceMode: DeviceMode, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigWorkModeOperation, `ed01030001${fetchDeviceModeValue(deviceMode)}`, suc, failed);
  },
  configStandbyModePositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigStandbyModePositioningStrategyOperation, `ed01031001${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configPeriodicModePositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigPeriodicModePositioningStrategyOperation, `ed01032001${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configPeriodicModeReportInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 30 || interval > 86400) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigPeriodicModeReportIntervalOperation, `ed01032104${fetchHexValue(interval, 4)}`, suc, failed);
  },
  configTimingModePositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigTimingModePositioningStrategyOperation, `ed01033001${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configTimingModeReportingTimePoint(dataList: TimingModeTimePoint[], suc?: SucBlock, failed?: FailedBlock) {
    const d = fetchTimingModeReportingTimePoint(dataList);
    if (!d) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigTimingModeReportingTimePointOperation, `ed010331${d}`, suc, failed);
  },
  configMotionModePosStrategyOnStart(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigMotionModePosStrategyOnStartOperation, `ed01034201${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configMotionModePosStrategyInTrip(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigMotionModePosStrategyInTripOperation, `ed01035201${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configMotionModePosStrategyOnEnd(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigMotionModePosStrategyOnEndOperation, `ed01036201${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configMotionModeReportIntervalInTrip(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 10 || interval > 86400) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigMotionModeReportIntervalInTripOperation, `ed01035304${fetchHexValue(interval, 4)}`, suc, failed);
  },
  configMotionModeReportIntervalOnEnd(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 10 || interval > 300) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigMotionModeReportIntervalOnEndOperation, `ed01036302${fetchHexValue(interval, 2)}`, suc, failed);
  },
  configPosStrategyOnStationary(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigPosStrategyOnStationaryOperation, `ed01037101${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configReportIntervalOnStationary(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 14400) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigReportIntervalOnStationaryOperation, `ed01037202${fetchHexValue(interval, 2)}`, suc, failed);
  },
  configTimeSegmentedModeStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigTimeSegmentedModeStrategyOperation, `ed01038001${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configTimeSegmentedModeTimePeriodSetting(dataList: TimeSegmentedModePeriod[], suc?: SucBlock, failed?: FailedBlock) {
    const d = fetchimeSegmentedModeTimePeriodSetting(dataList);
    if (!d) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigTimeSegmentedModeTimePeriodSettingOperation, `ed010381${d}`, suc, failed);
  },
  configRssiFilterValue(rssi: number, suc?: SucBlock, failed?: FailedBlock) {
    if (rssi < -127 || rssi > 0) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigRssiFilterValueOperation, `ed01040101${hexStringFromSignedNumber(rssi)}`, suc, failed);
  },
  configFilterMACAddressList(macList: string[], suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildFilterMacListCommand(macList);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigFilterMACAddressListOperation, cmd, suc, failed);
  },
  configFilterAdvNameList(nameList: string[], suc?: SucBlock, failed?: FailedBlock) {
    sendChunkedAdvNameList(nameList, suc, failed);
  },
  configFilterByBeaconUUID(uuid: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildVariableHexCommand('ed010423', uuid, 16);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigFilterByBeaconUUIDOperation, cmd, suc, failed);
  },
  configFilterByUIDNamespaceID(namespaceID: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildVariableHexCommand('ed010429', namespaceID, 10);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigFilterByUIDNamespaceIDOperation, cmd, suc, failed);
  },
  configFilterByUIDInstanceID(instanceID: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildVariableHexCommand('ed01042a', instanceID, 6);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigFilterByUIDInstanceIDOperation, cmd, suc, failed);
  },
  configFilterByURLContent(content: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildAsciiContentCommand('ed010431', content, 100);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigFilterByURLContentOperation, cmd, suc, failed);
  },
  configFilterByBXPBeaconUUID(uuid: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildVariableHexCommand('ed010443', uuid, 16);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigFilterByBXPBeaconUUIDOperation, cmd, suc, failed);
  },
  configFilterBXPTagIDList(tagIDList: string[], suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildFilterTagOrTofListCommand('ed010473', tagIDList, 12);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigFilterBXPTagIDListOperation, cmd, suc, failed);
  },
  configFilterBXPTofList(codeList: string[], suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildFilterTagOrTofListCommand('ed010479', codeList, 4);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigFilterBXPTofListOperation, cmd, suc, failed);
  },
  configFilterByOtherRelationship(relationship: FilterByOther, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigFilterByOtherRelationshipOperation, `ed0104f901${parseOtherRelationshipToCmd(relationship)}`, suc, failed);
  },
  configFilterByOtherConditions(conditions: BLEFilterRawData[], suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildFilterOtherConditionsCommand(conditions);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigFilterByOtherConditionsOperation, cmd, suc, failed);
  },
  configRegion(region: LoRaWanRegion, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigRegionOperation, `ed01050101${lorawanRegionString(region)}`, suc, failed);
  },
  configModem(modem: LoRaWanModem, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigModemOperation, modem === LoRaWanModem.ABP ? 'ed0105020101' : 'ed0105020102', suc, failed);
  },
  configDEVEUI(devEUI: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed01050308', devEUI, 16);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigDEVEUIOperation, cmd, suc, failed);
  },
  configAPPEUI(appEUI: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed01050408', appEUI, 16);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigAPPEUIOperation, cmd, suc, failed);
  },
  configAPPKEY(appKey: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed01050510', appKey, 32);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigAPPKEYOperation, cmd, suc, failed);
  },
  configDEVADDR(devAddr: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed01050604', devAddr, 8);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigDEVADDROperation, cmd, suc, failed);
  },
  configAPPSKEY(appSkey: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed01050710', appSkey, 32);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigAPPSKEYOperation, cmd, suc, failed);
  },
  configNWKSKEY(nwkSkey: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed01050810', nwkSkey, 32);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigNWKSKEYOperation, cmd, suc, failed);
  },
  configCHL(chlValue: number, chhValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (chlValue < 0 || chlValue > 95 || chhValue < chlValue || chhValue > 95) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigCHValueOperation, `ed01052002${fetchHexValue(chlValue, 1)}${fetchHexValue(chhValue, 1)}`, suc, failed);
  },
  configUplinkStrategy(isOn: boolean, transmissions: number, drl: number, drh: number, suc?: SucBlock, failed?: FailedBlock) {
    if (!isOn && (drl < 0 || drl > 6 || drh < drl || drh > 6 || transmissions < 1 || transmissions > 2)) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigUplinkStrategyOperation, `ed01052204${isOn ? '01' : '00'}${fetchHexValue(transmissions, 1)}${fetchHexValue(drl, 1)}${fetchHexValue(drh, 1)}`, suc, failed);
  },
  configTxPower(txPower: TxPower, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigTxPowerOperation, `ed01020501${fetchTxPower(txPower)}`, suc, failed);
  },
  configDeviceInfoPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_ae_taskConfigDeviceInfoPayloadOperation, 'ed01055002', type, times, suc, failed);
  },
  configHeartbeatPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_ae_taskConfigHeartbeatPayloadOperation, 'ed01055102', type, times, suc, failed);
  },
  configLowPowerPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_ae_taskConfigLowPowerPayloadOperation, 'ed01055202', type, times, suc, failed);
  },
  configEventPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_ae_taskConfigEventPayloadWithMessageTypeOperation, 'ed01055402', type, times, suc, failed);
  },
  configPositioningPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_ae_taskConfigPositioningPayloadOperation, 'ed01055502', type, times, suc, failed);
  },
  configShockPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_ae_taskConfigShockPayloadOperation, 'ed01055702', type, times, suc, failed);
  },
  configManDownDetectionPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_ae_taskConfigManDownDetectionPayloadOperation, 'ed01055802', type, times, suc, failed);
  },
  configGPSLimitPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_ae_taskConfigGPSLimitPayloadOperation, 'ed01055b02', type, times, suc, failed);
  },
  configTamperAlarmPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_ae_taskConfigTamperAlarmPayloadOperation, 'ed01055902', type, times, suc, failed);
  },
  configManDownDetectionStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigManDownDetectionStatusOperation, `ed01062001${isOn ? '01' : '00'}`, suc, failed);
  },
  configBluetoothFixMechanism(priority: BluetoothFixMechanism, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigBluetoothFixMechanismOperation, `ed01082001${fetchBluetoothFixMechanismString(priority)}`, suc, failed);
  },
  configFilterByBXPButtonAlarmStatus(singlePress: boolean, doublePress: boolean, longPress: boolean, abnormalInactivity: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigFilterByBXPButtonAlarmStatusOperation, `ed01046904${singlePress ? '01' : '00'}${doublePress ? '01' : '00'}${longPress ? '01' : '00'}${abnormalInactivity ? '01' : '00'}`, suc, failed);
  },
  configFilterByBeaconMajorWithMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigFilterByBeaconMajorOperation, `ed01042104${fetchHexValue(minValue, 2)}${fetchHexValue(maxValue, 2)}`, suc, failed);
  },
  configFilterByBeaconMinorWithMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigFilterByBeaconMinorOperation, `ed01042204${fetchHexValue(minValue, 2)}${fetchHexValue(maxValue, 2)}`, suc, failed);
  },
  configFilterByBXPBeaconMajorWithMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigFilterByBXPBeaconMajorOperation, `ed01044104${fetchHexValue(minValue, 2)}${fetchHexValue(maxValue, 2)}`, suc, failed);
  },
  configFilterByBXPBeaconMinorWithMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigFilterByBXPBeaconMinorOperation, `ed01044204${fetchHexValue(minValue, 2)}${fetchHexValue(maxValue, 2)}`, suc, failed);
  },
  configFilterByPirMajorMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigFilterByPirMajorOperation, `ed01048504${fetchHexValue(minValue, 2)}${fetchHexValue(maxValue, 2)}`, suc, failed);
  },
  configFilterByPirMinorMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigFilterByPirMinorOperation, `ed01048604${fetchHexValue(minValue, 2)}${fetchHexValue(maxValue, 2)}`, suc, failed);
  },
  configFilterByTLMVersion(version: number, suc?: SucBlock, failed?: FailedBlock) {
    let versionString = '00';
    if (version === 1) { versionString = '01'; }
    else if (version === 2) { versionString = '02'; }
    configData(TaskOperationID.mk_ae_taskConfigFilterByTLMVersionOperation, `ed01043901${versionString}`, suc, failed);
  },
  configThreeAxisMotionParameters(threshold: number, duration: number, suc?: SucBlock, failed?: FailedBlock) {
    if (threshold < 10 || threshold > 250 || duration < 1 || duration > 50) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigThreeAxisMotionParametersOperation, `ed01002902${fetchHexValue(threshold, 1)}${fetchHexValue(duration, 1)}`, suc, failed);
  },
  configThreeAxisWakeupConditions(threshold: number, duration: number, suc?: SucBlock, failed?: FailedBlock) {
    if (threshold < 1 || threshold > 20 || duration < 1 || duration > 10) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ae_taskConfigThreeAxisWakeupConditionsOperation, `ed01002802${fetchHexValue(threshold, 1)}${fetchHexValue(duration, 1)}`, suc, failed);
  },
  powerOffWithSucBlock(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskPowerOffOperation, 'ed01000000', suc, failed);
  },
  restartDeviceWithSucBlock(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskRestartDeviceOperation, 'ed01000100', suc, failed);
  },
  factoryResetWithSucBlock(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskFactoryResetOperation, 'ed01000200', suc, failed);
  },
  configHallPowerOffStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigHallPowerOffStatusOperation, isOn, 'ed0100250101', 'ed0100250100', suc, failed);
  },
  configShutdownPayloadStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigShutdownPayloadStatusOperation, isOn, 'ed0100260101', 'ed0100260100', suc, failed);
  },
  batteryResetWithSucBlock(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskBatteryResetOperation, 'ed01010000', suc, failed);
  },
  configLowPowerPayloadStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigLowPowerPayloadStatusOperation, isOn, 'ed0101060101', 'ed0101060100', suc, failed);
  },
  configLowPowerPayloadInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigLowPowerPayloadIntervalOperation, `ed01010701${fetchHexValue(interval, 1)}`, suc, failed);
  },
  configLowPowerCondition1VoltageThreshold(threshold: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigLowPowerCondition1VoltageThresholdOperation, `ed01010a01${fetchHexValue(threshold, 1)}`, suc, failed);
  },
  configLowPowerCondition1MinSampleInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigLowPowerCondition1MinSampleIntervalOperation, `ed01010b02${fetchHexValue(interval, 2)}`, suc, failed);
  },
  configLowPowerCondition1SampleTimes(times: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigLowPowerCondition1SampleTimesOperation, `ed01010c01${fetchHexValue(times, 1)}`, suc, failed);
  },
  configLowPowerCondition2VoltageThreshold(threshold: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigLowPowerCondition2VoltageThresholdOperation, `ed01010d01${fetchHexValue(threshold, 1)}`, suc, failed);
  },
  configLowPowerCondition2MinSampleInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigLowPowerCondition2MinSampleIntervalOperation, `ed01010e02${fetchHexValue(interval, 2)}`, suc, failed);
  },
  configLowPowerCondition2SampleTimes(times: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigLowPowerCondition2SampleTimesOperation, `ed01010f01${fetchHexValue(times, 1)}`, suc, failed);
  },
  configNeedPassword(need: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigNeedPasswordOperation, need, 'ed0102000101', 'ed0102000100', suc, failed);
  },
  configBroadcastTimeout(timeout: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigBroadcastTimeoutOperation, `ed01020201${fetchHexValue(timeout, 1)}`, suc, failed);
  },
  configBeaconStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigBeaconStatusOperation, isOn, 'ed0102030101', 'ed0102030100', suc, failed);
  },
  configAdvInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigAdvIntervalOperation, `ed01020401${fetchHexValue(interval, 1)}`, suc, failed);
  },
  configMotionModeEventsNotifyEventOnStart(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigMotionModeEventsNotifyEventOnStartOperation, isOn, 'ed0103400101', 'ed0103400100', suc, failed);
  },
  configMotionModeEventsFixOnStart(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigMotionModeEventsFixOnStartOperation, isOn, 'ed0103410101', 'ed0103410100', suc, failed);
  },
  configMotionModeNumberOfFixOnStart(number: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigMotionModeNumberOfFixOnStartOperation, `ed01034301${fetchHexValue(number, 1)}`, suc, failed);
  },
  configMotionModeEventsNotifyEventInTrip(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigMotionModeEventsNotifyEventInTripOperation, isOn, 'ed0103500101', 'ed0103500100', suc, failed);
  },
  configMotionModeEventsFixInTrip(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigMotionModeEventsFixInTripOperation, isOn, 'ed0103510101', 'ed0103510100', suc, failed);
  },
  configMotionModeEventsNotifyEventOnEnd(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigMotionModeEventsNotifyEventOnEndOperation, isOn, 'ed0103600101', 'ed0103600100', suc, failed);
  },
  configMotionModeEventsFixOnEnd(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigMotionModeEventsFixOnEndOperation, isOn, 'ed0103610101', 'ed0103610100', suc, failed);
  },
  configMotionModeNumberOfFixOnEnd(number: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigMotionModeNumberOfFixOnEndOperation, `ed01036401${fetchHexValue(number, 1)}`, suc, failed);
  },
  configMotionModeTripEndTimeout(time: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigMotionModeTripEndTimeoutOperation, `ed01036501${fetchHexValue(time, 1)}`, suc, failed);
  },
  configMotionModeEventsFixOnStationaryState(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigMotionModeEventsFixOnStationaryStateOperation, isOn, 'ed0103700101', 'ed0103700100', suc, failed);
  },
  configFilterRelationship(relationship: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigFilterRelationshipOperation, `ed01040201${fetchHexValue(relationship, 1)}`, suc, failed);
  },
  configFilterByMacPreciseMatch(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigFilterByMacPreciseMatchOperation, isOn, 'ed0104100101', 'ed0104100100', suc, failed);
  },
  configFilterByMacReverseFilter(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigFilterByMacReverseFilterOperation, isOn, 'ed0104110101', 'ed0104110100', suc, failed);
  },
  configFilterByAdvNamePreciseMatch(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigFilterByAdvNamePreciseMatchOperation, isOn, 'ed0104180101', 'ed0104180100', suc, failed);
  },
  configFilterByAdvNameReverseFilter(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigFilterByAdvNameReverseFilterOperation, isOn, 'ed0104190101', 'ed0104190100', suc, failed);
  },
  configFilterByBeaconStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigFilterByBeaconStatusOperation, isOn, 'ed0104200101', 'ed0104200100', suc, failed);
  },
  configFilterByUIDStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigFilterByUIDStatusOperation, isOn, 'ed0104280101', 'ed0104280100', suc, failed);
  },
  configFilterByURLStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigFilterByURLStatusOperation, isOn, 'ed0104300101', 'ed0104300100', suc, failed);
  },
  configFilterByTLMStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigFilterByTLMStatusOperation, isOn, 'ed0104380101', 'ed0104380100', suc, failed);
  },
  configFilterByBXPBeaconStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigFilterByBXPBeaconStatusOperation, isOn, 'ed0104400101', 'ed0104400100', suc, failed);
  },
  configBXPAccFilterStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigBXPAccFilterStatusOperation, isOn, 'ed0104500101', 'ed0104500100', suc, failed);
  },
  configBXPTHFilterStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigBXPTHFilterStatusOperation, isOn, 'ed0104580101', 'ed0104580100', suc, failed);
  },
  configFilterByBXPDeviceInfoStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigFilterByBXPDeviceInfoStatusOperation, isOn, 'ed0104600101', 'ed0104600100', suc, failed);
  },
  configFilterByBXPButtonStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigFilterByBXPButtonStatusOperation, isOn, 'ed0104680101', 'ed0104680100', suc, failed);
  },
  configFilterByBXPTagIDStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigFilterByBXPTagIDStatusOperation, isOn, 'ed0104700101', 'ed0104700100', suc, failed);
  },
  configPreciseMatchTagIDStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigPreciseMatchTagIDStatusOperation, isOn, 'ed0104710101', 'ed0104710100', suc, failed);
  },
  configReverseFilterTagIDStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigReverseFilterTagIDStatusOperation, isOn, 'ed0104720101', 'ed0104720100', suc, failed);
  },
  configFilterByTofStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigFilterByTofStatusOperation, isOn, 'ed0104780101', 'ed0104780100', suc, failed);
  },
  configFilterByPirStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigFilterByPirStatusOperation, isOn, 'ed0104800101', 'ed0104800100', suc, failed);
  },
  configFilterByPirDetectionStatus(status: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigFilterByPirDetectionStatusOperation, `ed01048101${fetchHexValue(status, 1)}`, suc, failed);
  },
  configFilterByPirSensorSensitivity(sensitivity: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigFilterByPirSensorSensitivityOperation, `ed01048201${fetchHexValue(sensitivity, 1)}`, suc, failed);
  },
  configFilterByPirDoorStatus(status: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigFilterByPirDoorStatusOperation, `ed01048301${fetchHexValue(status, 1)}`, suc, failed);
  },
  configFilterByPirDelayResponseStatus(status: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigFilterByPirDelayResponseStatusOperation, `ed01048401${fetchHexValue(status, 1)}`, suc, failed);
  },
  configFilterByOtherStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigFilterByOtherStatusOperation, isOn, 'ed0104f80101', 'ed0104f80100', suc, failed);
  },
  configLorawanADRACKLimit(value: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigLorawanADRACKLimitOperation, `ed01050a01${fetchHexValue(value, 1)}`, suc, failed);
  },
  configLorawanADRACKDelay(value: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigLorawanADRACKDelayOperation, `ed01050b01${fetchHexValue(value, 1)}`, suc, failed);
  },
  configDR(drValue: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigDRValueOperation, `ed01052101${fetchHexValue(drValue, 1)}`, suc, failed);
  },
  configDutyCycleStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigDutyCycleStatusOperation, isOn, 'ed0105230101', 'ed0105230100', suc, failed);
  },
  configTimeSyncInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigTimeSyncIntervalOperation, `ed01054001${fetchHexValue(interval, 1)}`, suc, failed);
  },
  configLorawanNetworkCheckInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigNetworkCheckIntervalOperation, `ed01054101${fetchHexValue(interval, 1)}`, suc, failed);
  },
  configDownlinkPositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigDownlinkPositioningStrategyyOperation, `ed01060001${fetchPositioningStrategyCommand(strategy)}`, suc, failed);
  },
  configShockDetectionStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigShockDetectionStatusOperation, isOn, 'ed0106100101', 'ed0106100100', suc, failed);
  },
  configShockThresholds(threshold: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigShockThresholdsOperation, `ed01061101${fetchHexValue(threshold, 1)}`, suc, failed);
  },
  configShockDetectionReportInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigShockDetectionReportIntervalOperation, `ed01061201${fetchHexValue(interval, 1)}`, suc, failed);
  },
  configShockTimeout(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigShockTimeoutOperation, `ed01061301${fetchHexValue(interval, 1)}`, suc, failed);
  },
  configIdleDetectionTimeout(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigIdleDetectionTimeoutOperation, `ed01062102${fetchHexValue(interval, 2)}`, suc, failed);
  },
  configIdleStutasResetWithSucBlock(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigIdleStutasResetOperation, 'ed01062200', suc, failed);
  },
  configTamperAlarmStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigTamperAlarmStatusOperation, isOn, 'ed0106300101', 'ed0106300100', suc, failed);
  },
  configTamperAlarmThresholds(threshold: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigTamperAlarmThresholdsOperation, `ed01063101${fetchHexValue(threshold, 1)}`, suc, failed);
  },
  configTamperAlarmReportInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigTamperAlarmReportIntervalOperation, `ed01063202${fetchHexValue(interval, 2)}`, suc, failed);
  },
  configOfflineFix(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigOfflineFixOperation, isOn, 'ed0108000101', 'ed0108000100', suc, failed);
  },
  configGpsLimitUploadStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigGpsLimitUploadStatusOperation, isOn, 'ed0108010101', 'ed0108010100', suc, failed);
  },
  configOutdoorBLEReportInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigOutdoorBLEReportIntervalOperation, `ed01080801${fetchHexValue(interval, 1)}`, suc, failed);
  },
  configOutdoorGPSReportInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigOutdoorGPSReportIntervalOperation, `ed01080902${fetchHexValue(interval, 2)}`, suc, failed);
  },
  configBlePositioningTimeout(timeout: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigBlePositioningTimeoutOperation, `ed01082101${fetchHexValue(timeout, 1)}`, suc, failed);
  },
  configBlePositioningNumberOfMac(number: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigBlePositioningNumberOfMacOperation, `ed01082201${fetchHexValue(number, 1)}`, suc, failed);
  },
  configBeaconVoltageReportInBleFixStatus(isOn: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.mk_ae_taskConfigBeaconVoltageReportInBleFixStatusOperation, isOn, 'ed0108230101', 'ed0108230100', suc, failed);
  },
  configGPSFixPositioningTimeout(timeout: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigGPSFixPositioningTimeoutOperation, `ed01083002${fetchHexValue(timeout, 2)}`, suc, failed);
  },
  configGPSFixPDOP(pdop: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskConfigGPSFixPDOPOperation, `ed01083101${fetchHexValue(pdop, 1)}`, suc, failed);
  },
  readNumberOfDaysStoredData(days: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskReadNumberOfDaysStoredDataOperation, `ed01090002${fetchHexValue(days, 2)}`, suc, failed);
  },
  clearAllDatasWithSucBlock(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ae_taskClearAllDatasOperation, 'ed01090100', suc, failed);
  },
  pauseSendLocalData(pause: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configData(
      TaskOperationID.mk_ae_taskPauseSendLocalDataOperation,
      pause ? 'ed0109020100' : 'ed0109020101',
      suc,
      failed,
    );
  },

};

export default MKAEInterfaceConfig;
export {passwordToHex} from './MKAEConfigSupport';
