/**
 * MKAETaskAdopter — TypeScript port of MKAETaskAdopter.m
 */

import {
  hexStringFromData,
  getDecimalWithHex,
  getDecimalStringWithHex,
  signedHexTurnString,
} from '../utils/BleHexUtils';
import {TaskOperationID} from './TaskOperationID';
import {
  fetchIndicatorSettings,
  fetchTxPowerValueString,
  parseFilterMacList,
  parseTimingModeReportingTimePoint,
  parseTimeSegmentedModeTimePeriodSetting,
  parseOtherRelationship,
  parseOtherFilterConditionList,
} from './MKAESDKDataAdopter';
import {utf8Decode} from '../utils/base64';

export const mk_ae_totalNumKey = 'mk_ae_totalNumKey';
export const mk_ae_totalIndexKey = 'mk_ae_totalIndexKey';
export const mk_ae_contentKey = 'mk_ae_contentKey';

export type TaskParseResult =
  | {operationID: TaskOperationID; result: Record<string, unknown>}
  | {};

function normalizeUuid(uuid: string): string {
  return uuid.replace(/-/g, '').toUpperCase();
}

function hexSubstring(hex: string, start: number, length: number): string {
  return hex.substring(start, start + length);
}

function utf8StringFromData(data: Uint8Array, start: number): string {
  try {
    return utf8Decode(data, start);
  } catch {
    return '';
  }
}

function isValidStr(value: string | null | undefined): boolean {
  return typeof value === 'string' && value !== '';
}

function isValidArray(value: unknown): value is unknown[] {
  return Array.isArray(value) && value.length > 0;
}

const HEX_BINARY_MAP: Record<string, string> = {
  '0': '0000', '1': '0001', '2': '0010', '3': '0011', '4': '0100', '5': '0101',
  '6': '0110', '7': '0111', '8': '1000', '9': '1001', A: '1010', a: '1010',
  B: '1011', b: '1011', C: '1100', c: '1100', D: '1101', d: '1101',
  E: '1110', e: '1110', F: '1111', f: '1111',
};

function binaryByHex(hex: string): string {
  if (!isValidStr(hex) || !/^[0-9A-Fa-f]+$/.test(hex)) {
    return '';
  }
  let normalized = hex;
  if (normalized.length % 2 !== 0) {
    normalized = '0'.repeat(2 - (normalized.length % 2)) + normalized;
  }
  let binaryString = '';
  for (let i = 0; i < normalized.length; i++) {
    binaryString += HEX_BINARY_MAP[normalized[i]] ?? '';
  }
  return binaryString;
}

function dataParserGetDataSuccess(
  returnData: Record<string, unknown> | null | undefined,
  operationID: TaskOperationID,
): TaskParseResult {
  if (!returnData) {
    return {};
  }
  return {operationID, result: returnData};
}

function parseCustomData(readData: Uint8Array): TaskParseResult {
  const readString = hexStringFromData(readData);
  const headerString = readString.substring(0, 2);
  if (headerString === 'ee') {
    return parsePacketData(readData);
  }
  if (headerString !== 'ed') {
    return {};
  }
  const dataLen = getDecimalWithHex(readString, 8, 2);
  const frameLen = dataLen + 5;
  // 对齐 iOS parseCustomData：帧长必须匹配；仅允许尾部多余字节时截断
  if (readData.length < frameLen) {
    return {};
  }
  const frame =
    readData.length === frameLen
      ? readData
      : readData.subarray(0, frameLen);
  const frameHex = frame === readData ? readString : hexStringFromData(frame);
  const flag = frameHex.substring(2, 4);
  const cmd = frameHex.substring(4, 8);
  const content = frameHex.substring(10, 10 + dataLen * 2);
  if (flag === '00') {
    return parseCustomReadData(content, cmd, frame);
  }
  if (flag === '01') {
    return parseCustomConfigData(content, cmd);
  }
  return {};
}

function parsePacketData(readData: Uint8Array): TaskParseResult {
  const readString = hexStringFromData(readData);
  const flag = readString.substring(2, 4);
  const cmd = readString.substring(4, 8);
  if (flag === '00') {
    const totalNum = getDecimalStringWithHex(readString, 8, 2);
    const index = getDecimalStringWithHex(readString, 10, 2);
    const len = getDecimalWithHex(readString, 12, 2);
    if (Number(index) >= Number(totalNum)) {
      return {};
    }
    let operationID = TaskOperationID.mk_ae_defaultTaskOperationID;
    const subData = readData.subarray(7, 7 + len);
    const resultDic: Record<string, unknown> = {
      [mk_ae_totalNumKey]: totalNum,
      [mk_ae_totalIndexKey]: index,
      [mk_ae_contentKey]: subData,
    };
    if (cmd === '041a') {
      operationID = TaskOperationID.mk_ae_taskReadFilterAdvNameListOperation;
    }
    return dataParserGetDataSuccess(resultDic, operationID);
  }
  if (flag === '01') {
    // 对齐 iOS parsePacketData flag 01：ee 分包配置（帧头 ee，非 ed）
    const header = readString.substring(0, 2);
    if (header === 'ee') {
      const content =
        readString.length >= 12 ? readString.substring(10, 12) : '';
      const success =
        content === '01' ||
        (content.length >= 2 && content.slice(-2) === '01');
      let operationID = TaskOperationID.mk_ae_defaultTaskOperationID;
      if (cmd === '041a') {
        operationID = TaskOperationID.mk_ae_taskConfigFilterAdvNameListOperation;
      }
      return dataParserGetDataSuccess({success}, operationID);
    }
    const content =
      readString.length >= 12 ? readString.substring(10, 12) : '';
    return parseCustomConfigData(content, cmd);
  }
  return {};
}

function parseCustomReadData(
  content: string,
  cmd: string,
  data: Uint8Array,
): TaskParseResult {
  let operationID = TaskOperationID.mk_ae_defaultTaskOperationID;
  let result: Record<string, unknown> = {};

  if (cmd === '0015') {
          //读取MAC地址
          const macAddress = `${hexSubstring(content, 0, 2)}:${hexSubstring(content, 2, 2)}:${hexSubstring(content, 4, 2)}:${hexSubstring(content, 6, 2)}:${hexSubstring(content, 8, 2)}:${hexSubstring(content, 10, 2)}`;
          result = {macAddress:macAddress.toUpperCase()};
          operationID = TaskOperationID.mk_ae_taskReadMacAddressOperation;
      }else if (cmd === '0021') {
          //读取时区
          result = {
              timeZone:signedHexTurnString(content),
          };
          operationID = TaskOperationID.mk_ae_taskReadTimeZoneOperation;
      }else if (cmd === '0022') {
          //读取设备心跳间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadHeartbeatIntervalOperation;
      }else if (cmd === '0023') {
          //读取指示灯功能
          const indicatorSettings = fetchIndicatorSettings(content);
          result = {
              indicatorSettings:indicatorSettings,
          };
          operationID = TaskOperationID.mk_ae_taskReadIndicatorSettingsOperation;
      }else if (cmd === '0025') {
          //读取霍尔关机功能
          const isOn = content === '01';
          result = {
              isOn:isOn,
          };
          operationID = TaskOperationID.mk_ae_taskReadHallPowerOffStatusOperation;
      }else if (cmd === '0026') {
          //读取关机信息上报
          const isOn = content === '01';
          result = {
              isOn:isOn,
          };
          operationID = TaskOperationID.mk_ae_taskReadShutdownPayloadStatusOperation;
      }else if (cmd === '0027') {
          //读取蜂鸣器声效选择
          result = {
              buzzer:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadBuzzerSoundTypeOperation;
      }else if (cmd === '0028') {
          //读取三轴唤醒条件
          const threshold = getDecimalStringWithHex(content, 0, 2);
          const duration = getDecimalStringWithHex(content, 2, 2);
          result = {
              threshold:threshold,
              duration:duration,
          };
          operationID = TaskOperationID.mk_ae_taskReadThreeAxisWakeupConditionsOperation;
      }else if (cmd === '0029') {
          //读取运动检测判断
          const threshold = getDecimalStringWithHex(content, 0, 2);
          const duration = getDecimalStringWithHex(content, 2, 2);
          result = {
              threshold:threshold,
              duration:duration,
          };
          operationID = TaskOperationID.mk_ae_taskReadThreeAxisMotionParametersOperation;
      }else if (cmd === '0040') {
          //读取电池电压
          result = {
              voltage:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadBatteryVoltageOperation;
      }else if (cmd === '0041') {
          //读取产测状态
          const status = getDecimalStringWithHex(content, 0, content.length);
          result = {
              status:status,
          };
          operationID = TaskOperationID.mk_ae_taskReadPCBAStatusOperation;
      }else if (cmd === '0042') {
          //读取自检故障原因
  //        const status = getDecimalStringWithHex(content, 0, content.length);
          result = {
              status:content,
          };
          operationID = TaskOperationID.mk_ae_taskReadSelftestStatusOperation;
      }else if (cmd === '0043') {
          //读取温度
          const temperature = `${signedHexTurnString(content)}`;
          result = {
              temperature:temperature,
          };
          operationID = TaskOperationID.mk_ae_taskReadTemperatureOperation;
      }else if (cmd === '0044') {
          //读取光照
          const intensity = getDecimalStringWithHex(content, 0, content.length);
          result = {
              intensity:intensity,
          };
          operationID = TaskOperationID.mk_ae_taskReadLightIlluminationIntensityOperation;
      }else if (cmd === '0101' || cmd === '0102' || cmd === '0103') {
          const workTimes = getDecimalStringWithHex(content, 0, 8);
          const advCount = getDecimalStringWithHex(content, 8, 8);
          const axisWakeupTimes = getDecimalStringWithHex(content, 16, 8);
          const blePostionTimes = getDecimalStringWithHex(content, 24, 8);
          const gpsPostionTimes = getDecimalStringWithHex(content, 32, 8);
          const loraSendCount = getDecimalStringWithHex(content, 40, 8);
          const loraPowerConsumption = getDecimalStringWithHex(content, 48, 8);
          const batteryPower = getDecimalStringWithHex(content, 56, 8);
          const motionStaticUploadReportTime = getDecimalStringWithHex(content, 64, 8);
          const motionMoveUploadReportTime = getDecimalStringWithHex(content, 72, 8);

          result = {
              workTimes:workTimes,
              advCount:advCount,
              axisWakeupTimes:axisWakeupTimes,
              blePostionTimes:blePostionTimes,
              gpsPostionTimes:gpsPostionTimes,
              loraSendCount:loraSendCount,
              loraPowerConsumption:loraPowerConsumption,
              batteryPower:batteryPower,
              motionStaticUploadReportTime:motionStaticUploadReportTime,
              motionMoveUploadReportTime:motionMoveUploadReportTime
          };
          if (cmd === '0101') {
              operationID = TaskOperationID.mk_ae_taskReadBatteryInformationOperation;
          } else if (cmd === '0102') {
              operationID = TaskOperationID.mk_ae_taskReadLastCycleBatteryInformationOperation;
          } else {
              operationID = TaskOperationID.mk_ae_taskReadAllCycleBatteryInformationOperation;
          }
      }else if (cmd === '0104') {
          //读取低电百分比
          result = {
              prompt:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadLowPowerPromptOperation;
      }else if (cmd === '0106') {
          //读取低电触发心跳开关状态
          const isOn = content === '01';
          result = {
              isOn:isOn,
          };
          operationID = TaskOperationID.mk_ae_taskReadLowPowerPayloadStatusOperation;
      }else if (cmd === '0107') {
          //读取低电状态下低电信息包上报间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadLowPowerPayloadIntervalOperation;
      }else if (cmd === '010a') {
          result = {
              threshold:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadLowPowerCondition1VoltageThresholdOperation;
      }else if (cmd === '010b') {
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadLowPowerCondition1MinSampleIntervalOperation;
      }else if (cmd === '010c') {
          result = {
              times:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadLowPowerCondition1SampleTimesOperation;
      }else if (cmd === '010d') {
          result = {
              threshold:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadLowPowerCondition2VoltageThresholdOperation;
      }else if (cmd === '010e') {
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadLowPowerCondition2MinSampleIntervalOperation;
      }else if (cmd === '010f') {
          result = {
              times:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadLowPowerCondition2SampleTimesOperation;
      }else if (cmd === '0108') {
          //读取充电自动开机功能
          const isOn = content === '01';
          result = {
              isOn:isOn,
          };
          operationID = TaskOperationID.mk_ae_taskReadAutoPowerOnAfterChargingOperation;
      }else if (cmd === '0200') {
          //读取密码开关
          const need = content === '01';
          result = {
              need:need
          };
          operationID = TaskOperationID.mk_ae_taskReadConnectationNeedPasswordOperation;
      }else if (cmd === '0201') {
          //读取密码
          const password = utf8StringFromData(data, 4);
          result = {
              password: isValidStr(password) ? password : '',
          };
          operationID = TaskOperationID.mk_ae_taskReadPasswordOperation;
      }else if (cmd === '0202') {
          //读取广播超时时长
          result = {
              timeout:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadBroadcastTimeoutOperation;
      }else if (cmd === '0203') {
          //读取Beacon模式开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadBeaconStatusOperation;
      }else if (cmd === '0204') {
          //读取广播间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadAdvIntervalOperation;
      }else if (cmd === '0205') {
          //读取设备Tx Power
          const txPower = fetchTxPowerValueString(content);
          result = {txPower:txPower};
          operationID = TaskOperationID.mk_ae_taskReadTxPowerOperation;
      }else if (cmd === '0206') {
          //读取设备广播名称
          const deviceName = utf8StringFromData(data, 5);
          result = {
              deviceName: isValidStr(deviceName) ? deviceName : '',
          };
          operationID = TaskOperationID.mk_ae_taskReadDeviceNameOperation;
      }else if (cmd === '0300') {
          //读取工作模式
          const mode = getDecimalStringWithHex(content, 0, content.length);
          result = {
              mode:mode,
          };
          operationID = TaskOperationID.mk_ae_taskReadWorkModeOperation;
      }else if (cmd === '0310') {
          //读取待机模式定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_ae_taskReadStandbyModePositioningStrategyOperation;
      }else if (cmd === '0320') {
          //读取定期模式定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_ae_taskReadPeriodicModePositioningStrategyOperation;
      }else if (cmd === '0321') {
          //读取定期模式上报间隔
          const interval = getDecimalStringWithHex(content, 0, content.length);
          result = {
              interval:interval,
          };
          operationID = TaskOperationID.mk_ae_taskReadPeriodicModeReportIntervalOperation;
      }else if (cmd === '0330') {
          //读取定时模式定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_ae_taskReadTimingModePositioningStrategyOperation;
      }else if (cmd === '0331') {
          //读取定时模式时间点
          const list = parseTimingModeReportingTimePoint(content);

          result = {
              pointList:list,
          };
          operationID = TaskOperationID.mk_ae_taskReadTimingModeReportingTimePointOperation;
      }else if (cmd === '0340') {
          //读取运动模式-运动开始事件信息开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadMotionModeEventsNotifyEventOnStartOperation;
      }else if (cmd === '0341') {
          //读取运动模式-运动开始定位开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadMotionModeEventsFixOnStartOperation;
      }else if (cmd === '0342') {
          //读取运动开始定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_ae_taskReadMotionModePosStrategyOnStartOperation;
      }else if (cmd === '0343') {
          //读取运动开始定位上报次数
          const number = getDecimalStringWithHex(content, 0, content.length);
          result = {
              number:number,
          };
          operationID = TaskOperationID.mk_ae_taskReadMotionModeNumberOfFixOnStartOperation;
      }else if (cmd === '0350') {
          //读取运动模式-运动中事件信息开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadMotionModeEventsNotifyEventInTripOperation;
      }else if (cmd === '0351') {
          //读取运动模式-运动中定位开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadMotionModeEventsFixInTripOperation;
      }else if (cmd === '0352') {
          //读取运动中定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_ae_taskReadMotionModePosStrategyInTripOperation;
      }else if (cmd === '0353') {
          //读取运动中定位间隔
          const interval = getDecimalStringWithHex(content, 0, content.length);
          result = {
              interval:interval,
          };
          operationID = TaskOperationID.mk_ae_taskReadMotionModeReportIntervalInTripOperation;
      }else if (cmd === '0360') {
          //读取运动模式-运动结束事件信息开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadMotionModeEventsNotifyEventOnEndOperation;
      }else if (cmd === '0361') {
          //读取运动模式-运动结束定位开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadMotionModeEventsFixOnEndOperation;
      }else if (cmd === '0362') {
          //读取运动结束定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_ae_taskReadMotionModePosStrategyOnEndOperation;
      }else if (cmd === '0363') {
          //读取运动结束定位间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadMotionModeReportIntervalOnEndOperation;
      }else if (cmd === '0364') {
          //读取运动结束定位次数
          const number = getDecimalStringWithHex(content, 0, content.length);
          result = {
              number:number,
          };
          operationID = TaskOperationID.mk_ae_taskReadMotionModeNumberOfFixOnEndOperation;
      }else if (cmd === '0365') {
          //读取运动结束判断时间
          const time = getDecimalStringWithHex(content, 0, content.length);
          result = {
              time:time,
          };
          operationID = TaskOperationID.mk_ae_taskReadMotionModeTripEndTimeoutOperation;
      }else if (cmd === '0370') {
          //读取运动模式-静止定位开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadMotionModeEventsFixOnStationaryStateOperation;
      }else if (cmd === '0371') {
          //读取运动静止状态定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_ae_taskReadPosStrategyOnStationaryOperation;
      }else if (cmd === '0372') {
          //读取运动禁止状态上报间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadReportIntervalOnStationaryOperation;
      }else if (cmd === '0380') {
          //读取定时+定期模式-定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_ae_taskReadTimeSegmentedModeStrategyOperation;
      }else if (cmd === '0381') {
          //读取定时+定期模式-定时时间段
          const list = parseTimeSegmentedModeTimePeriodSetting(content);

          result = {
              timeList:list,
          };
          operationID = TaskOperationID.mk_ae_taskReadTimeSegmentedModeTimePeriodSettingOperation;
      }else if (cmd === '0401') {
          //读取RSSI过滤规则
          result = {
              rssi: String(parseInt(signedHexTurnString(content), 10) || 0),
          };
          operationID = TaskOperationID.mk_ae_taskReadRssiFilterValueOperation;
      }else if (cmd === '0402') {
          //读取广播内容过滤逻辑
          result = {
              relationship:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterRelationshipOperation;
      }else if (cmd === '0403') {
          //读取过滤设备类型开关
          const other = hexSubstring(content, 0, 2) === '01';
          const iBeacon = hexSubstring(content, 2, 2) === '01';
          const uid = hexSubstring(content, 4, 2) === '01';
          const urlFlag = hexSubstring(content, 6, 2) === '01';
          const tlm = hexSubstring(content, 8, 2) === '01';
          const bxp_acc = hexSubstring(content, 10, 2) === '01';
          const bxp_th = hexSubstring(content, 12, 2) === '01';
          const bxp_ts = hexSubstring(content, 14, 2) === '01';
          const bxp_deviceInfo = hexSubstring(content, 16, 2) === '01';
          const bxp_button = hexSubstring(content, 18, 2) === '01';
          const bxp_pir = hexSubstring(content, 20, 2) === '01';
          const bxp_tof = hexSubstring(content, 22, 2) === '01';
          const bxp_beacon = hexSubstring(content, 24, 2) === '01';

          result = {
              other:other,
              iBeacon:iBeacon,
              uid:uid,
              url: urlFlag,
              tlm:tlm,
              bxp_acc:bxp_acc,
              bxp_th:bxp_th,
              bxp_ts:bxp_ts,
              bxp_deviceInfo:bxp_deviceInfo,
              bxp_button:bxp_button,
              bxp_pir:bxp_pir,
              bxp_tof:bxp_tof,
              bxp_beacon:bxp_beacon,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterTypeStatusOperation;
      }else if (cmd === '0410') {
          //读取精准过滤MAC开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByMacPreciseMatchOperation;
      }else if (cmd === '0411') {
          //读取反向过滤MAC开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByMacReverseFilterOperation;
      }else if (cmd === '0412') {
          //读取MAC过滤列表
          const macList = parseFilterMacList(content);
          result = {
              macList:(isValidArray(macList) ? macList : []),
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterMACAddressListOperation;
      }else if (cmd === '0418') {
          //读取精准过滤Adv Name开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByAdvNamePreciseMatchOperation;
      }else if (cmd === '0419') {
          //读取反向过滤Adv Name开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByAdvNameReverseFilterOperation;
      }else if (cmd === '0420') {
          //读取iBeacon类型过滤开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByBeaconStatusOperation;
      }else if (cmd === '0421') {
          //读取iBeacon类型过滤的Major范围
          const minValue = getDecimalStringWithHex(content, 0, 4);
          const maxValue = getDecimalStringWithHex(content, 4, 4);
          result = {
              maxValue:maxValue,
              minValue:minValue,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByBeaconMajorRangeOperation;
      }else if (cmd === '0422') {
          //读取iBeacon类型过滤的Minor范围
          const minValue = getDecimalStringWithHex(content, 0, 4);
          const maxValue = getDecimalStringWithHex(content, 4, 4);
          result = {
              maxValue:maxValue,
              minValue:minValue,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByBeaconMinorRangeOperation;
      }else if (cmd === '0423') {
          //读取iBeacon类型过滤的UUID
          result = {
              uuid:content,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByBeaconUUIDOperation;
      }else if (cmd === '0428') {
          //读取UID类型过滤开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByUIDStatusOperation;
      }else if (cmd === '0429') {
          //读取UID类型过滤的Namespace ID
          result = {
              namespaceID:content,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByUIDNamespaceIDOperation;
      }else if (cmd === '042a') {
          //读取UID类型过滤的Instance ID
          result = {
              instanceID:content,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByUIDInstanceIDOperation;
      }else if (cmd === '0430') {
          //读取URL类型过滤开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByURLStatusOperation;
      }else if (cmd === '0431') {
          //读取URL类型过滤内容
          let url = '';
          if (content.length > 0) {
            url = utf8StringFromData(data, 5);
          }
          const urlText = isValidStr(url) ? url : '';
          result = {
              url: urlText,
              content: urlText,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByURLContentOperation;
      }else if (cmd === '0438') {
          //读取TLM类型过滤开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByTLMStatusOperation;
      }else if (cmd === '0439') {
          //读取TLM过滤数据类型
          const version = getDecimalStringWithHex(content, 0, content.length);
          result = {
              version:version
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByTLMVersionOperation;
      }else if (cmd === '0440') {
          //读取BXP-iBeacon类型过滤开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByBXPBeaconStatusOperation;
      }else if (cmd === '0441') {
          //读取BXP-iBeacon类型过滤的Major范围
          const minValue = getDecimalStringWithHex(content, 0, 4);
          const maxValue = getDecimalStringWithHex(content, 4, 4);
          result = {
              maxValue:maxValue,
              minValue:minValue,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByBXPBeaconMajorRangeOperation;
      }else if (cmd === '0442') {
          //读取BXP-iBeacon类型过滤的Minor范围
          const minValue = getDecimalStringWithHex(content, 0, 4);
          const maxValue = getDecimalStringWithHex(content, 4, 4);
          result = {
              maxValue:maxValue,
              minValue:minValue,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByBXPBeaconMinorRangeOperation;
      }else if (cmd === '0443') {
          //读取BXP-iBeacon类型过滤的UUID
          result = {
              uuid:content,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByBXPBeaconUUIDOperation;
      }else if (cmd === '0450') {
          //读取BeaconX Pro-ACC设备过滤开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadBXPAccFilterStatusOperation;
      }else if (cmd === '0458') {
          //读取BeaconX Pro-T&H设备过滤开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadBXPTHFilterStatusOperation;
      }else if (cmd === '0460') {
          //读取BXP-DeviceInfo类型过滤开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadBXPDeviceInfoFilterStatusOperation;
      }else if (cmd === '0468') {
          //读取BXP-Button过滤条件开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadBXPButtonFilterStatusOperation;
      }else if (cmd === '0469') {
          //读取BXP-Button报警过滤开关

          const singlePresse = hexSubstring(content, 0, 2) === '01';
          const doublePresse = hexSubstring(content, 2, 2) === '01';
          const longPresse = hexSubstring(content, 4, 2) === '01';
          const abnormal = hexSubstring(content, 6, 2) === '01';
          result = {
              singlePresse:singlePresse,
              doublePresse:doublePresse,
              longPresse:longPresse,
              abnormal:abnormal,
          };
          operationID = TaskOperationID.mk_ae_taskReadBXPButtonAlarmFilterStatusOperation;
      }else if (cmd === '0470') {
          //读取BXP-T&S TagID类型开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByBXPTagIDStatusOperation;
      }else if (cmd === '0471') {
          //读取BXP-T&S TagID类型精准过滤tagID开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadPreciseMatchTagIDStatusOperation;
      }else if (cmd === '0472') {
          //读取读取BXP-T&S TagID类型反向过滤tagID开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadReverseFilterTagIDStatusOperation;
      }else if (cmd === '0473') {
          //读取BXP-T&S TagID过滤规则
          const tagIDList = parseFilterMacList(content);
          result = {
              tagIDList:(isValidArray(tagIDList) ? tagIDList : []),
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterBXPTagIDListOperation;
      }else if (cmd === '0478') {
          //读取BXP-TOF设备过滤开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterBXPTofStatusOperation;
      }else if (cmd === '0479') {
          //读取BXP-TOF设备过滤MFG code
          const codeList = parseFilterMacList(content);
          result = {
              codeList:(isValidArray(codeList) ? codeList : []),
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterBXPTofMfgCodeListOperation;
      }else if (cmd === '0480') {
          //读取PIR过滤开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByPirStatusOperation;
      }else if (cmd === '0481') {
          //读取PIR设备过滤sensor_detection_status
          const status = getDecimalStringWithHex(content, 0, content.length);
          result = {
              status:status,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByPirDetectionStatusOperation;
      }else if (cmd === '0482') {
          //读取PIR设备过滤sensor_sensitivity
          const sensitivity = getDecimalStringWithHex(content, 0, content.length);
          result = {
              sensitivity:sensitivity,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByPirSensorSensitivityOperation;
      }else if (cmd === '0483') {
          //读取PIR设备过滤door_status
          const status = getDecimalStringWithHex(content, 0, content.length);
          result = {
              status:status,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByPirDoorStatusOperation;
      }else if (cmd === '0484') {
          //读取PIR设备过滤delay_response_status
          const status = getDecimalStringWithHex(content, 0, content.length);
          result = {
              status:status,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByPirDelayResponseStatusOperation;
      }else if (cmd === '0485') {
          //读取PIR设备Major过滤范围
          const minValue = getDecimalStringWithHex(content, 0, 4);
          const maxValue = getDecimalStringWithHex(content, 4, 4);
          result = {
              maxValue:maxValue,
              minValue:minValue,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByPirMajorRangeOperation;
      }else if (cmd === '0486') {
          //读取PIR设备Minor过滤范围
          const minValue = getDecimalStringWithHex(content, 0, 4);
          const maxValue = getDecimalStringWithHex(content, 4, 4);
          result = {
              maxValue:maxValue,
              minValue:minValue,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByPirMinorRangeOperation;
      }else if (cmd === '04f8') {
          //读取Other过滤条件开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByOtherStatusOperation;
      }else if (cmd === '04f9') {
          //读取Other过滤条件的逻辑关系
          const relationship = parseOtherRelationship(content);
          result = {
              relationship:relationship,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByOtherRelationshipOperation;
      }else if (cmd === '04fa') {
          //读取Other的过滤条件列表
          const conditionList = parseOtherFilterConditionList(content);
          result = {
              conditionList:conditionList,
          };
          operationID = TaskOperationID.mk_ae_taskReadFilterByOtherConditionsOperation;
      }else if (cmd === '0500') {
          //读取LoRaWAN网络状态
          result = {
              status:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadLorawanNetworkStatusOperation;
      }else if (cmd === '0501') {
          //读取LoRaWAN频段
          result = {
              region:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadLorawanRegionOperation;
      }else if (cmd === '0502') {
          //读取LoRaWAN入网类型
          result = {
              modem:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadLorawanModemOperation;
      }else if (cmd === '0503') {
          //读取LoRaWAN DEVEUI
          result = {
              devEUI:content,
          };
          operationID = TaskOperationID.mk_ae_taskReadLorawanDEVEUIOperation;
      }else if (cmd === '0504') {
          //读取LoRaWAN APPEUI
          result = {
              appEUI:content
          };
          operationID = TaskOperationID.mk_ae_taskReadLorawanAPPEUIOperation;
      }else if (cmd === '0505') {
          //读取LoRaWAN APPKEY
          result = {
              appKey:content
          };
          operationID = TaskOperationID.mk_ae_taskReadLorawanAPPKEYOperation;
      }else if (cmd === '0506') {
          //读取LoRaWAN DEVADDR
          result = {
              devAddr:content
          };
          operationID = TaskOperationID.mk_ae_taskReadLorawanDEVADDROperation;
      }else if (cmd === '0507') {
          //读取LoRaWAN APPSKEY
          result = {
              appSkey:content
          };
          operationID = TaskOperationID.mk_ae_taskReadLorawanAPPSKEYOperation;
      }else if (cmd === '0508') {
          //读取LoRaWAN nwkSkey
          result = {
              nwkSkey:content
          };
          operationID = TaskOperationID.mk_ae_taskReadLorawanNWKSKEYOperation;
      }else if (cmd === '050a') {
          //读取ADR_ACK_LIMIT
          result = {
              value:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadLorawanADRACKLimitOperation;
      }else if (cmd === '050b') {
          //读取ADR_ACK_DELAY
          result = {
              value:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadLorawanADRACKDelayOperation;
      }else if (cmd === '0520') {
          //读取LoRaWAN CH
          result = {
              CHL:getDecimalStringWithHex(content, 0, 2),
              CHH:getDecimalStringWithHex(content, 2, 2)
          };
          operationID = TaskOperationID.mk_ae_taskReadLorawanCHOperation;
      }else if (cmd === '0521') {
          //读取LoRaWAN DR
          result = {
              DR:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadLorawanDROperation;
      }else if (cmd === '0522') {
          //读取LoRaWAN 数据发送策略
          const isOn = hexSubstring(content, 0, 2) === '01';
          const transmissions = getDecimalStringWithHex(content, 2, 2);
          const DRL = getDecimalStringWithHex(content, 4, 2);
          const DRH = getDecimalStringWithHex(content, 6, 2);
          result = {
              isOn:isOn,
              transmissions:transmissions,
              DRL:DRL,
              DRH:DRH,
          };
          operationID = TaskOperationID.mk_ae_taskReadLorawanUplinkStrategyOperation;
      }else if (cmd === '0523') {
          //读取LoRaWAN duty cycle
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadLorawanDutyCycleStatusOperation;
      }else if (cmd === '0540') {
          //读取LoRaWAN devtime指令同步间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadLorawanDevTimeSyncIntervalOperation;
      }else if (cmd === '0541') {
          //读取LoRaWAN LinkCheckReq指令间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadLorawanNetworkCheckIntervalOperation;
      }else if (cmd === '0550') {
          //读取设备信息包上行配置
          result = {
              type:getDecimalStringWithHex(content, 0, 2),
              retransmissionTimes:getDecimalStringWithHex(content, 2, 2),
          };
          operationID = TaskOperationID.mk_ae_taskReadDeviceInfoPayloadDataOperation;
      }else if (cmd === '0551') {
          //读取心跳数据包上行配置
          result = {
              type:getDecimalStringWithHex(content, 0, 2),
              retransmissionTimes:getDecimalStringWithHex(content, 2, 2),
          };
          operationID = TaskOperationID.mk_ae_taskReadHeartbeatPayloadDataOperation;
      }else if (cmd === '0552') {
          //读取低电包上行配置
          result = {
              type:getDecimalStringWithHex(content, 0, 2),
              retransmissionTimes:getDecimalStringWithHex(content, 2, 2),
          };
          operationID = TaskOperationID.mk_ae_taskReadLowPowerPayloadDataOperation;
      }else if (cmd === '0554') {
          //读取事件信息包上行配置
          result = {
              type:getDecimalStringWithHex(content, 0, 2),
              retransmissionTimes:getDecimalStringWithHex(content, 2, 2),
          };
          operationID = TaskOperationID.mk_ae_taskReadEventPayloadDataOperation;
      }else if (cmd === '0555') {
          //读取定位包上行配置
          result = {
              type:getDecimalStringWithHex(content, 0, 2),
              retransmissionTimes:getDecimalStringWithHex(content, 2, 2),
          };
          operationID = TaskOperationID.mk_ae_taskReadPositioningPayloadDataOperation;
      }else if (cmd === '0557') {
          //读取震动检测包上行配置
          result = {
              type:getDecimalStringWithHex(content, 0, 2),
              retransmissionTimes:getDecimalStringWithHex(content, 2, 2),
          };
          operationID = TaskOperationID.mk_ae_taskReadShockPayloadDataOperation;
      }else if (cmd === '0558') {
          //读取闲置检测包上行配置
          result = {
              type:getDecimalStringWithHex(content, 0, 2),
              retransmissionTimes:getDecimalStringWithHex(content, 2, 2),
          };
          operationID = TaskOperationID.mk_ae_taskReadManDownDetectionPayloadDataOperation;
      }else if (cmd === '0559') {
          //读取防拆报警检测包上行配置
          result = {
              type:getDecimalStringWithHex(content, 0, 2),
              retransmissionTimes:getDecimalStringWithHex(content, 2, 2),
          };
          operationID = TaskOperationID.mk_ae_taskReadTamperAlarmPayloadDataOperation;
      }else if (cmd === '055b') {
          //读取GPS极限定位包上行配置
          result = {
              type:getDecimalStringWithHex(content, 0, 2),
              retransmissionTimes:getDecimalStringWithHex(content, 2, 2),
          };
          operationID = TaskOperationID.mk_ae_taskReadGPSLimitPayloadDataOperation;
      }else if (cmd === '0600') {
          //读取下行请求定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_ae_taskReadDownlinkPositioningStrategyOperation;
      }else if (cmd === '0610') {
          //读取震动检测开关状态
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadShockDetectionStatusOperation;
      }else if (cmd === '0611') {
          //读取震动检测阈值
          const threshold = getDecimalStringWithHex(content, 0, content.length);
          result = {
              threshold:threshold,
          };
          operationID = TaskOperationID.mk_ae_taskReadShockThresholdsOperation;
      }else if (cmd === '0612') {
          //读取震动上发间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadShockDetectionReportIntervalOperation;
      }else if (cmd === '0613') {
          //读取震动次数判断间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadShockTimeoutOperation;
      }else if (cmd === '0620') {
          //读取闲置功能使能
          const isOn = content === '01';
          result = {
              isOn:isOn,
          };
          operationID = TaskOperationID.mk_ae_taskReadManDownDetectionOperation;
      }else if (cmd === '0621') {
          //读取闲置超时时间
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadIdleDetectionTimeoutOperation;
      }else if (cmd === '0630') {
          //读取防拆报警开关
          const isOn = content === '01';
          result = {
              isOn:isOn,
          };
          operationID = TaskOperationID.mk_ae_taskReadTamperAlarmStatusOperation;
      }else if (cmd === '0631') {
          //读取防拆报警阈值
          result = {
              threshold:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadTamperAlarmThresholdsOperation;
      }else if (cmd === '0632') {
          //读取防拆报警上传间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadTamperAlarmReportIntervalOperation;
      }else if (cmd === '0640') {
          //读取光照监测开关
          const binary = binaryByHex(content);
          const isOn = binary.charAt(7) === '1';
          const alarmSwicth = binary.charAt(6) === '1';
          result = {
              isOn:isOn,
              alarmSwicth:alarmSwicth
          };
          operationID = TaskOperationID.mk_ae_taskReadLightMonitorNotifyStatusOperation;
      }else if (cmd === '0641') {
          //读取光照数据采样间隔
          const interval = getDecimalStringWithHex(content, 0, content.length);
          result = {
              interval:interval,
          };
          operationID = TaskOperationID.mk_ae_taskReadLightDataSampleRateIntervalOperation;
      }else if (cmd === '0642') {
          //读取光照阈值
          const threshold = getDecimalStringWithHex(content, 0, content.length);
          result = {
              threshold:threshold,
          };
          operationID = TaskOperationID.mk_ae_taskReadLightThresholdOperation;
      }else if (cmd === '0650') {
          //读取温度监测开关
          const binary = binaryByHex(content);
          const isOn = binary.charAt(7) === '1';
          const alarmSwicth = binary.charAt(6) === '1';
          result = {
              isOn:isOn,
              alarmSwicth:alarmSwicth
          };
          operationID = TaskOperationID.mk_ae_taskReadTemperatureMonitorNotifyStatusOperation;
      }else if (cmd === '0651') {
          //读取温度数据采样间隔
          const interval = getDecimalStringWithHex(content, 0, content.length);
          result = {
              interval:interval,
          };
          operationID = TaskOperationID.mk_ae_taskReadTemperatureDataSampleRateIntervalOperation;
      }else if (cmd === '0652') {
          //读取温度阈值
          const min = `${signedHexTurnString(hexSubstring(content, 0, 2))}`;
          const max = `${signedHexTurnString(hexSubstring(content, 2, 2))}`;
          result = {
              min:min,
              max:max
          };
          operationID = TaskOperationID.mk_ae_taskReadTemperatureThresholdOperation;
      }else if (cmd === '0660') {
          //读取报警类型选择
          result = {
              type:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadAlarmTypeOperation;
      }else if (cmd === '0661') {
          //读取退出报警按键时长
          result = {
              time:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadExitAlarmTypeTimeOperation;
      }else if (cmd === '0662') {
          //读取Alert报警触发按键模式
          result = {
              mode:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadAlertAlarmTriggerModeOperation;
      }else if (cmd === '0663') {
          //读取Alert报警定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_ae_taskReadAlertAlarmPositioningStrategyOperation;
      }else if (cmd === '0664') {
          //读取Alert报警事件通知
          const binary = binaryByHex(content);
          const start = binary.charAt(7) === '1';
          const end = binary.charAt(6) === '1';
          result = {
              start:start,
              end:end
          };
          operationID = TaskOperationID.mk_ae_taskReadAlertAlarmNotifyStatusOperation;
      }else if (cmd === '0665') {
          //读取SOS报警触发按键模式
          result = {
              mode:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadSosAlarmTriggerModeOperation;
      }else if (cmd === '0666') {
          //读取SOS报警定位策略
          const strategy = getDecimalStringWithHex(content, 0, content.length);
          result = {
              strategy:strategy,
          };
          operationID = TaskOperationID.mk_ae_taskReadSosAlarmPositioningStrategyOperation;
      }else if (cmd === '0667') {
          //读取SOS报警数据上报时间间隔
          const interval = getDecimalStringWithHex(content, 0, content.length);
          result = {
              interval:interval,
          };
          operationID = TaskOperationID.mk_ae_taskReadSosAlarmReportIntervalOperation;
      }else if (cmd === '0668') {
          //读取SOS报警事件通知
          const binary = binaryByHex(content);
          const start = binary.charAt(7) === '1';
          const end = binary.charAt(6) === '1';
          result = {
              start:start,
              end:end
          };
          operationID = TaskOperationID.mk_ae_taskReadSosAlarmNotifyStatusOperation;
      }else if (cmd === '0800') {
          //读取离线定位功能开关状态
          const isOn = content === '01';
          result = {
              isOn:isOn,
          };
          operationID = TaskOperationID.mk_ae_taskReadOfflineFixStatusOperation;
      }else if (cmd === '0801') {
          //读取GPS极限上传开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadGpsLimitUploadStatusOperation;
      }else if (cmd === '0808') {
          //读取室外蓝牙定位上报间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadOutdoorBLEReportIntervalOperation;
      }else if (cmd === '0809') {
          //读取室外GPS定位上报间隔
          result = {
              interval:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadOutdoorGPSReportIntervalOperation;
      }else if (cmd === '0820') {
          //读取蓝牙定位机制
          result = {
              priority:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadBluetoothFixMechanismOperation;
      }else if (cmd === '0821') {
          //读取蓝牙定位超时时间
          result = {
              timeout:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadBlePositioningTimeoutOperation;
      }else if (cmd === '0822') {
          //读取蓝牙定位MAC数量
          result = {
              number:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadBlePositioningNumberOfMacOperation;
      }else if (cmd === '0823') {
          //读取蓝牙beacon电压上报开关
          const isOn = content === '01';
          result = {
              isOn:isOn
          };
          operationID = TaskOperationID.mk_ae_taskReadBeaconVoltageReportInBleFixOperation;
      }else if (cmd === '0830') {
          //读取GPS定位超时时间
          result = {
              timeout:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadGPSFixPositioningTimeoutOperation;
      }else if (cmd === '0831') {
          //读取GPS定位PDOP
          result = {
              pdop:getDecimalStringWithHex(content, 0, content.length),
          };
          operationID = TaskOperationID.mk_ae_taskReadGPSFixPDOPOperation;
      }

  return dataParserGetDataSuccess(result, operationID);
}

function parseCustomConfigData(content: string, cmd: string): TaskParseResult {
  let operationID = TaskOperationID.mk_ae_defaultTaskOperationID;
  const success =
    content === '01' ||
    (content.length >= 2 && content.slice(-2) === '01');

  if (cmd === '0000') {
          //关机
          operationID = TaskOperationID.mk_ae_taskPowerOffOperation;
      }else if (cmd === '0001') {
          //配置LoRaWAN 入网
          operationID = TaskOperationID.mk_ae_taskRestartDeviceOperation;
      }else if (cmd === '0002') {
          //恢复出厂设置
          operationID = TaskOperationID.mk_ae_taskFactoryResetOperation;
      }else if (cmd === '0020') {
          //配置时间戳
          operationID = TaskOperationID.mk_ae_taskConfigDeviceTimeOperation;
      }else if (cmd === '0021') {
          //配置时区
          operationID = TaskOperationID.mk_ae_taskConfigTimeZoneOperation;
      }else if (cmd === '0022') {
          //配置设备心跳间隔
          operationID = TaskOperationID.mk_ae_taskConfigHeartbeatIntervalOperation;
      }else if (cmd === '0023') {
          //配置指示灯开关状态
          operationID = TaskOperationID.mk_ae_taskConfigIndicatorSettingsOperation;
      }else if (cmd === '0025') {
          //配置霍尔关机功能
          operationID = TaskOperationID.mk_ae_taskConfigHallPowerOffStatusOperation;
      }else if (cmd === '0026') {
          //配置关机信息上报状态
          operationID = TaskOperationID.mk_ae_taskConfigShutdownPayloadStatusOperation;
      }else if (cmd === '0027') {
          //配置蜂鸣器声效选择
          operationID = TaskOperationID.mk_ae_taskConfigBuzzerSoundTypeOperation;
      }else if (cmd === '0028') {
          //配置三轴唤醒条件
          operationID = TaskOperationID.mk_ae_taskConfigThreeAxisWakeupConditionsOperation;
      }else if (cmd === '0029') {
          //配置运动检测判断
          operationID = TaskOperationID.mk_ae_taskConfigThreeAxisMotionParametersOperation;
      }else if (cmd === '0100') {
          //清除电池电量数据
          operationID = TaskOperationID.mk_ae_taskBatteryResetOperation;
      }else if (cmd === '0104') {
          //配置低电百分比
          operationID = TaskOperationID.mk_ae_taskConfigLowPowerPromptOperation;
      }else if (cmd === '0106') {
          //配置低电触发心跳开关状态
          operationID = TaskOperationID.mk_ae_taskConfigLowPowerPayloadStatusOperation;
      }else if (cmd === '0107') {
          //配置低电状态下低电信息包上报间隔
          operationID = TaskOperationID.mk_ae_taskConfigLowPowerPayloadIntervalOperation;
      }else if (cmd === '010a') {
          operationID = TaskOperationID.mk_ae_taskConfigLowPowerCondition1VoltageThresholdOperation;
      }else if (cmd === '010b') {
          operationID = TaskOperationID.mk_ae_taskConfigLowPowerCondition1MinSampleIntervalOperation;
      }else if (cmd === '010c') {
          operationID = TaskOperationID.mk_ae_taskConfigLowPowerCondition1SampleTimesOperation;
      }else if (cmd === '010d') {
          operationID = TaskOperationID.mk_ae_taskConfigLowPowerCondition2VoltageThresholdOperation;
      }else if (cmd === '010e') {
          operationID = TaskOperationID.mk_ae_taskConfigLowPowerCondition2MinSampleIntervalOperation;
      }else if (cmd === '010f') {
          operationID = TaskOperationID.mk_ae_taskConfigLowPowerCondition2SampleTimesOperation;
      }else if (cmd === '0108') {
          //配置充电自动开机功能
          operationID = TaskOperationID.mk_ae_taskConfigAutoPowerOnAfterChargingOperation;
      }else if (cmd === '0200') {
          //配置是否需要连接密码
          operationID = TaskOperationID.mk_ae_taskConfigNeedPasswordOperation;
      }else if (cmd === '0201') {
          //配置连接密码
          operationID = TaskOperationID.mk_ae_taskConfigPasswordOperation;
      }else if (cmd === '0202') {
          //配置蓝牙广播超时时间
          operationID = TaskOperationID.mk_ae_taskConfigBroadcastTimeoutOperation;
      }else if (cmd === '0203') {
          //配置Beacon模式开关
          operationID = TaskOperationID.mk_ae_taskConfigBeaconStatusOperation;
      }else if (cmd === '0204') {
          //配置广播间隔
          operationID = TaskOperationID.mk_ae_taskConfigAdvIntervalOperation;
      }else if (cmd === '0205') {
          //配置蓝牙TX Power
          operationID = TaskOperationID.mk_ae_taskConfigTxPowerOperation;
      }else if (cmd === '0206') {
          //配置蓝牙广播名称
          operationID = TaskOperationID.mk_ae_taskConfigDeviceNameOperation;
      }else if (cmd === '0300') {
          //配置工作模式
          operationID = TaskOperationID.mk_ae_taskConfigWorkModeOperation;
      }else if (cmd === '0310') {
          //配置待机模式定位策略
          operationID = TaskOperationID.mk_ae_taskConfigStandbyModePositioningStrategyOperation;
      }else if (cmd === '0320') {
          //设置定期模式定位策略
          operationID = TaskOperationID.mk_ae_taskConfigPeriodicModePositioningStrategyOperation;
      }else if (cmd === '0321') {
          //设置定期模式上报间隔
          operationID = TaskOperationID.mk_ae_taskConfigPeriodicModeReportIntervalOperation;
      }else if (cmd === '0330') {
          //设置定时模式定位策略
          operationID = TaskOperationID.mk_ae_taskConfigTimingModePositioningStrategyOperation;
      }else if (cmd === '0331') {
          //设置定时模式时间点
          operationID = TaskOperationID.mk_ae_taskConfigTimingModeReportingTimePointOperation;
      }else if (cmd === '0340') {
          //配置运动模式-运动开始事件信息开关
          operationID = TaskOperationID.mk_ae_taskConfigMotionModeEventsNotifyEventOnStartOperation;
      }else if (cmd === '0341') {
          //配置运动模式-运动开始定位开关
          operationID = TaskOperationID.mk_ae_taskConfigMotionModeEventsFixOnStartOperation;
      }else if (cmd === '0342') {
          //设置运动开始定位策略
          operationID = TaskOperationID.mk_ae_taskConfigMotionModePosStrategyOnStartOperation;
      }else if (cmd === '0343') {
          //设置运动开始定位上报次数
          operationID = TaskOperationID.mk_ae_taskConfigMotionModeNumberOfFixOnStartOperation;
      }else if (cmd === '0350') {
          //配置运动模式-运动中事件信息开关
          operationID = TaskOperationID.mk_ae_taskConfigMotionModeEventsNotifyEventInTripOperation;
      }else if (cmd === '0351') {
          //配置运动模式-运动中定位开关
          operationID = TaskOperationID.mk_ae_taskConfigMotionModeEventsFixInTripOperation;
      }else if (cmd === '0352') {
          //设置运动中定位策略
          operationID = TaskOperationID.mk_ae_taskConfigMotionModePosStrategyInTripOperation;
      }else if (cmd === '0353') {
          //设置运动中定位间隔
          operationID = TaskOperationID.mk_ae_taskConfigMotionModeReportIntervalInTripOperation;
      }else if (cmd === '0360') {
          //配置运动模式-运动结束事件信息开关
          operationID = TaskOperationID.mk_ae_taskConfigMotionModeEventsNotifyEventOnEndOperation;
      }else if (cmd === '0361') {
          //配置运动模式-运动结束定位开关
          operationID = TaskOperationID.mk_ae_taskConfigMotionModeEventsFixOnEndOperation;
      }else if (cmd === '0362') {
          //设置运动结束定位策略
          operationID = TaskOperationID.mk_ae_taskConfigMotionModePosStrategyOnEndOperation;
      }else if (cmd === '0363') {
          //设置运动结束定位间隔
          operationID = TaskOperationID.mk_ae_taskConfigMotionModeReportIntervalOnEndOperation;
      }else if (cmd === '0364') {
          //设置运动结束定位次数
          operationID = TaskOperationID.mk_ae_taskConfigMotionModeNumberOfFixOnEndOperation;
      }else if (cmd === '0365') {
          //设置运动结束判断时间
          operationID = TaskOperationID.mk_ae_taskConfigMotionModeTripEndTimeoutOperation;
      }else if (cmd === '0370') {
          //配置运动模式-静止定位开关
          operationID = TaskOperationID.mk_ae_taskConfigMotionModeEventsFixOnStationaryStateOperation;
      }else if (cmd === '0371') {
          //配置运动静止状态定位策略
          operationID = TaskOperationID.mk_ae_taskConfigPosStrategyOnStationaryOperation;
      }else if (cmd === '0372') {
          //配置运动禁止状态上报间隔
          operationID = TaskOperationID.mk_ae_taskConfigReportIntervalOnStationaryOperation;
      }else if (cmd === '0380') {
          //配置定时+定期模式-定位策略
          operationID = TaskOperationID.mk_ae_taskConfigTimeSegmentedModeStrategyOperation;
      }else if (cmd === '0381') {
          //定时+定期模式-定时时间段
          operationID = TaskOperationID.mk_ae_taskConfigTimeSegmentedModeTimePeriodSettingOperation;
      }else if (cmd === '0401') {
          //配置rssi过滤规则
          operationID = TaskOperationID.mk_ae_taskConfigRssiFilterValueOperation;
      }else if (cmd === '0402') {
          //配置广播内容过滤逻辑
          operationID = TaskOperationID.mk_ae_taskConfigFilterRelationshipOperation;
      }else if (cmd === '0410') {
          //配置精准过滤MAC开关
          operationID = TaskOperationID.mk_ae_taskConfigFilterByMacPreciseMatchOperation;
      }else if (cmd === '0411') {
          //配置反向过滤MAC开关
          operationID = TaskOperationID.mk_ae_taskConfigFilterByMacReverseFilterOperation;
      }else if (cmd === '0412') {
          //配置MAC过滤规则
          operationID = TaskOperationID.mk_ae_taskConfigFilterMACAddressListOperation;
      }else if (cmd === '0418') {
          //配置精准过滤Adv Name开关
          operationID = TaskOperationID.mk_ae_taskConfigFilterByAdvNamePreciseMatchOperation;
      }else if (cmd === '0419') {
          //配置反向过滤Adv Name开关
          operationID = TaskOperationID.mk_ae_taskConfigFilterByAdvNameReverseFilterOperation;
      }else if (cmd === '0420') {
          //配置iBeacon类型过滤开关
          operationID = TaskOperationID.mk_ae_taskConfigFilterByBeaconStatusOperation;
      }else if (cmd === '0421') {
          //配置iBeacon类型过滤Major范围
          operationID = TaskOperationID.mk_ae_taskConfigFilterByBeaconMajorOperation;
      }else if (cmd === '0422') {
          //配置iBeacon类型过滤Minor范围
          operationID = TaskOperationID.mk_ae_taskConfigFilterByBeaconMinorOperation;
      }else if (cmd === '0423') {
          //配置iBeacon类型过滤UUID
          operationID = TaskOperationID.mk_ae_taskConfigFilterByBeaconUUIDOperation;
      }else if (cmd === '0428') {
          //配置UID类型过滤开关
          operationID = TaskOperationID.mk_ae_taskConfigFilterByUIDStatusOperation;
      }else if (cmd === '0429') {
          //配置UID类型过滤Namespace ID.
          operationID = TaskOperationID.mk_ae_taskConfigFilterByUIDNamespaceIDOperation;
      }else if (cmd === '042a') {
          //配置UID类型过滤Instace ID.
          operationID = TaskOperationID.mk_ae_taskConfigFilterByUIDInstanceIDOperation;
      }else if (cmd === '0430') {
          //配置URL类型过滤开关
          operationID = TaskOperationID.mk_ae_taskConfigFilterByURLStatusOperation;
      }else if (cmd === '0431') {
          //配置URL类型过滤的内容
          operationID = TaskOperationID.mk_ae_taskConfigFilterByURLContentOperation;
      }else if (cmd === '0438') {
          //配置TLM类型开关
          operationID = TaskOperationID.mk_ae_taskConfigFilterByTLMStatusOperation;
      }else if (cmd === '0439') {
          //配置TLM过滤数据类型
          operationID = TaskOperationID.mk_ae_taskConfigFilterByTLMVersionOperation;
      }else if (cmd === '0440') {
          //配置BXP-iBeacon类型过滤开关
          operationID = TaskOperationID.mk_ae_taskConfigFilterByBXPBeaconStatusOperation;
      }else if (cmd === '0441') {
          //配置BXP-iBeacon类型过滤Major范围
          operationID = TaskOperationID.mk_ae_taskConfigFilterByBXPBeaconMajorOperation;
      }else if (cmd === '0442') {
          //配置BXP-iBeacon类型过滤Minor范围
          operationID = TaskOperationID.mk_ae_taskConfigFilterByBXPBeaconMinorOperation;
      }else if (cmd === '0443') {
          //配置BXP-iBeacon类型过滤UUID
          operationID = TaskOperationID.mk_ae_taskConfigFilterByBXPBeaconUUIDOperation;
      }else if (cmd === '0450') {
          //配置BeaconX Pro-ACC设备过滤开关
          operationID = TaskOperationID.mk_ae_taskConfigBXPAccFilterStatusOperation;
      }else if (cmd === '0458') {
          //配置BeaconX Pro-TH设备过滤开关
          operationID = TaskOperationID.mk_ae_taskConfigBXPTHFilterStatusOperation;
      }else if (cmd === '0460') {
          //配置BXP-DeviceInfo过滤开关
          operationID = TaskOperationID.mk_ae_taskConfigFilterByBXPDeviceInfoStatusOperation;
      }else if (cmd === '0468') {
          //配置BXP-Button过滤开关
          operationID = TaskOperationID.mk_ae_taskConfigFilterByBXPButtonStatusOperation;
      }else if (cmd === '0469') {
          //配置BXP-Button类型过滤内容
          operationID = TaskOperationID.mk_ae_taskConfigFilterByBXPButtonAlarmStatusOperation;
      }else if (cmd === '0470') {
          //配置BXP-T&S TagID类型过滤开关
          operationID = TaskOperationID.mk_ae_taskConfigFilterByBXPTagIDStatusOperation;
      }else if (cmd === '0471') {
          //配置BXP-T&S TagID类型精准过滤Tag-ID开关
          operationID = TaskOperationID.mk_ae_taskConfigPreciseMatchTagIDStatusOperation;
      }else if (cmd === '0472') {
          //配置BXP-T&S TagID类型反向过滤Tag-ID开关
          operationID = TaskOperationID.mk_ae_taskConfigReverseFilterTagIDStatusOperation;
      }else if (cmd === '0473') {
          //配置BXP-T&S TagID过滤规则
          operationID = TaskOperationID.mk_ae_taskConfigFilterBXPTagIDListOperation;
      }else if (cmd === '0478') {
          //配置BXP-TOF设备过滤开关
          operationID = TaskOperationID.mk_ae_taskConfigFilterByTofStatusOperation;
      }else if (cmd === '0479') {
          //配置BXP-TOF设备过滤开关
          operationID = TaskOperationID.mk_ae_taskConfigFilterBXPTofListOperation;
      }else if (cmd === '0480') {
          //配置PIR设备过滤开关
          operationID = TaskOperationID.mk_ae_taskConfigFilterByPirStatusOperation;
      }else if (cmd === '0481') {
          //配置PIR设备过滤sensor_detection_status
          operationID = TaskOperationID.mk_ae_taskConfigFilterByPirDetectionStatusOperation;
      }else if (cmd === '0482') {
          //配置PIR设备过滤sensor_sensitivity
          operationID = TaskOperationID.mk_ae_taskConfigFilterByPirSensorSensitivityOperation;
      }else if (cmd === '0483') {
          //配置PIR设备过滤door_status
          operationID = TaskOperationID.mk_ae_taskConfigFilterByPirDoorStatusOperation;
      }else if (cmd === '0484') {
          //配置PIR设备过滤delay_response_status
          operationID = TaskOperationID.mk_ae_taskConfigFilterByPirDelayResponseStatusOperation;
      }else if (cmd === '0485') {
          //配置PIR设备Major过滤范围
          operationID = TaskOperationID.mk_ae_taskConfigFilterByPirMajorOperation;
      }else if (cmd === '0486') {
          //配置PIR设备Minor过滤范围
          operationID = TaskOperationID.mk_ae_taskConfigFilterByPirMinorOperation;
      }else if (cmd === '04f8') {
          //配置Other过滤关系开关
          operationID = TaskOperationID.mk_ae_taskConfigFilterByOtherStatusOperation;
      }else if (cmd === '04f9') {
          //配置Other过滤条件逻辑关系
          operationID = TaskOperationID.mk_ae_taskConfigFilterByOtherRelationshipOperation;
      }else if (cmd === '04fa') {
          //配置Other过滤条件列表
          operationID = TaskOperationID.mk_ae_taskConfigFilterByOtherConditionsOperation;
      }else if (cmd === '0501') {
          //配置LoRaWAN频段
          operationID = TaskOperationID.mk_ae_taskConfigRegionOperation;
      }else if (cmd === '0502') {
          //配置LoRaWAN入网类型
          operationID = TaskOperationID.mk_ae_taskConfigModemOperation;
      }else if (cmd === '0503') {
          //配置LoRaWAN DEVEUI
          operationID = TaskOperationID.mk_ae_taskConfigDEVEUIOperation;
      }else if (cmd === '0504') {
          //配置LoRaWAN APPEUI
          operationID = TaskOperationID.mk_ae_taskConfigAPPEUIOperation;
      }else if (cmd === '0505') {
          //配置LoRaWAN APPKEY
          operationID = TaskOperationID.mk_ae_taskConfigAPPKEYOperation;
      }else if (cmd === '0506') {
          //配置LoRaWAN DEVADDR
          operationID = TaskOperationID.mk_ae_taskConfigDEVADDROperation;
      }else if (cmd === '0507') {
          //配置LoRaWAN APPSKEY
          operationID = TaskOperationID.mk_ae_taskConfigAPPSKEYOperation;
      }else if (cmd === '0508') {
          //配置LoRaWAN nwkSkey
          operationID = TaskOperationID.mk_ae_taskConfigNWKSKEYOperation;
      }else if (cmd === '050a') {
          //配置ADR_ACK_LIMIT
          operationID = TaskOperationID.mk_ae_taskConfigLorawanADRACKLimitOperation;
      }else if (cmd === '050b') {
          //配置ADR_ACK_DELAY
          operationID = TaskOperationID.mk_ae_taskConfigLorawanADRACKDelayOperation;
      }else if (cmd === '0520') {
          //配置LoRaWAN CH
          operationID = TaskOperationID.mk_ae_taskConfigCHValueOperation;
      }else if (cmd === '0521') {
          //配置LoRaWAN DR
          operationID = TaskOperationID.mk_ae_taskConfigDRValueOperation;
      }else if (cmd === '0522') {
          //配置LoRaWAN 数据发送策略
          operationID = TaskOperationID.mk_ae_taskConfigUplinkStrategyOperation;
      }else if (cmd === '0523') {
          //配置LoRaWAN duty cycle
          operationID = TaskOperationID.mk_ae_taskConfigDutyCycleStatusOperation;
      }else if (cmd === '0540') {
          //配置LoRaWAN devtime指令同步间隔
          operationID = TaskOperationID.mk_ae_taskConfigTimeSyncIntervalOperation;
      }else if (cmd === '0541') {
          //配置LoRaWAN LinkCheckReq指令间隔
          operationID = TaskOperationID.mk_ae_taskConfigNetworkCheckIntervalOperation;
      }else if (cmd === '0550') {
          //配置设备信息包上行配置
          operationID = TaskOperationID.mk_ae_taskConfigDeviceInfoPayloadOperation;
      }else if (cmd === '0551') {
          //配置心跳包上行配置
          operationID = TaskOperationID.mk_ae_taskConfigHeartbeatPayloadOperation;
      }else if (cmd === '0552') {
          //配置低电包上行配置
          operationID = TaskOperationID.mk_ae_taskConfigLowPowerPayloadOperation;
      }else if (cmd === '0554') {
          //配置事件信息包上行配置
          operationID = TaskOperationID.mk_ae_taskConfigEventPayloadWithMessageTypeOperation;
      }else if (cmd === '0555') {
          //配置定位包上行配置
          operationID = TaskOperationID.mk_ae_taskConfigPositioningPayloadOperation;
      }else if (cmd === '0557') {
          //配置震动检测包上行配置
          operationID = TaskOperationID.mk_ae_taskConfigShockPayloadOperation;
      }else if (cmd === '0558') {
          //配置闲置检测包上行配置
          operationID = TaskOperationID.mk_ae_taskConfigManDownDetectionPayloadOperation;
      }else if (cmd === '0559') {
          //配置防拆报警检测包上行配置
          operationID = TaskOperationID.mk_ae_taskConfigTamperAlarmPayloadOperation;
      }else if (cmd === '055b') {
          //配置GPS极限定位包上行配置
          operationID = TaskOperationID.mk_ae_taskConfigGPSLimitPayloadOperation;
      }else if (cmd === '0600') {
          //配置下行请求定位策略
          operationID = TaskOperationID.mk_ae_taskConfigDownlinkPositioningStrategyyOperation;
      }else if (cmd === '0610') {
          //配置震动检测使能
          operationID = TaskOperationID.mk_ae_taskConfigShockDetectionStatusOperation;
      }else if (cmd === '0611') {
          //配置震动检测阈值
          operationID = TaskOperationID.mk_ae_taskConfigShockThresholdsOperation;
      }else if (cmd === '0612') {
          //配置震动上发间隔
          operationID = TaskOperationID.mk_ae_taskConfigShockDetectionReportIntervalOperation;
      }else if (cmd === '0613') {
          //配置震动次数判断间隔
          operationID = TaskOperationID.mk_ae_taskConfigShockTimeoutOperation;
      }else if (cmd === '0620') {
          //配置闲置功能使能
          operationID = TaskOperationID.mk_ae_taskConfigManDownDetectionStatusOperation;
      }else if (cmd === '0621') {
          //配置闲置超时时间
          operationID = TaskOperationID.mk_ae_taskConfigIdleDetectionTimeoutOperation;
      }else if (cmd === '0622') {
          //闲置状态清除
          operationID = TaskOperationID.mk_ae_taskConfigIdleStutasResetOperation;
      }else if (cmd === '0630') {
          //配置防拆报警开关
          operationID = TaskOperationID.mk_ae_taskConfigTamperAlarmStatusOperation;
      }else if (cmd === '0631') {
          //配置防拆报警阈值
          operationID = TaskOperationID.mk_ae_taskConfigTamperAlarmThresholdsOperation;
      }else if (cmd === '0632') {
          //配置防拆报警上报间隔
          operationID = TaskOperationID.mk_ae_taskConfigTamperAlarmReportIntervalOperation;
      }else if (cmd === '0640') {
          //配置光照监测开关
          operationID = TaskOperationID.mk_ae_taskConfigLightMonitorNotifyStatusOperation;
      }else if (cmd === '0641') {
          //配置光照数据采样间隔
          operationID = TaskOperationID.mk_ae_taskConfigLightDataSampleRateIntervalOperation;
      }else if (cmd === '0642') {
          //配置光照阈值
          operationID = TaskOperationID.mk_ae_taskConfigLightThresholdOperation;
      }else if (cmd === '0650') {
          //配置温度监测开关
          operationID = TaskOperationID.mk_ae_taskConfigTemperatureMonitorNotifyStatusOperation;
      }else if (cmd === '0651') {
          //配置温度数据采样间隔
          operationID = TaskOperationID.mk_ae_taskConfigTemperatureDataSampleRateIntervalOperation;
      }else if (cmd === '0652') {
          //配置温度阈值
          operationID = TaskOperationID.mk_ae_taskConfigTemperatureThresholdOperation;
      }else if (cmd === '0660') {
          //配置报警类型选择
          operationID = TaskOperationID.mk_ae_taskConfigAlarmTypeOperation;
      }else if (cmd === '0661') {
          //配置退出报警按键
          operationID = TaskOperationID.mk_ae_taskConfigExitAlarmTypeTimeOperation;
      }else if (cmd === '0662') {
          //配置Alert报警触发按键模式
          operationID = TaskOperationID.mk_ae_taskConfigAlertAlarmTriggerModeOperation;
      }else if (cmd === '0663') {
          //配置Alert报警定位策略
          operationID = TaskOperationID.mk_ae_taskConfigAlertAlarmPositioningStrategyOperation;
      }else if (cmd === '0664') {
          //配置Alert报警事件通知
          operationID = TaskOperationID.mk_ae_taskConfigAlertAlarmNotifyEventOperation;
      }else if (cmd === '0665') {
          //配置SOS报警触发按键模式
          operationID = TaskOperationID.mk_ae_taskConfigSosAlarmTriggerModeOperation;
      }else if (cmd === '0666') {
          //配置SOS报警定位策略
          operationID = TaskOperationID.mk_ae_taskConfigSosAlarmPositioningStrategyOperation;
      }else if (cmd === '0667') {
          //配置SOS报警定位数据上报间隔
          operationID = TaskOperationID.mk_ae_taskConfigSosAlarmReportIntervalOperation;
      }else if (cmd === '0668') {
          //配置SOS报警事件通知
          operationID = TaskOperationID.mk_ae_taskConfigSosAlarmNotifyEventOperation;
      }else if (cmd === '0800') {
          //配置离线定位功能开关
          operationID = TaskOperationID.mk_ae_taskConfigOfflineFixOperation;
      }else if (cmd === '0801') {
          //配置GPS极限上传开关
          operationID = TaskOperationID.mk_ae_taskConfigGpsLimitUploadStatusOperation;
      }else if (cmd === '0808') {
          //配置室外蓝牙定位上报间隔
          operationID = TaskOperationID.mk_ae_taskConfigOutdoorBLEReportIntervalOperation;
      }else if (cmd === '0809') {
          //配置室外GPS定位上报间隔
          operationID = TaskOperationID.mk_ae_taskConfigOutdoorGPSReportIntervalOperation;
      }else if (cmd === '0820') {
          //配置蓝牙定位机制
          operationID = TaskOperationID.mk_ae_taskConfigBluetoothFixMechanismOperation;
      }else if (cmd === '0821') {
          //配置蓝牙定位超时时间
          operationID = TaskOperationID.mk_ae_taskConfigBlePositioningTimeoutOperation;
      }else if (cmd === '0822') {
          //配置蓝牙定位mac数量
          operationID = TaskOperationID.mk_ae_taskConfigBlePositioningNumberOfMacOperation;
      }else if (cmd === '0823') {
          //配置蓝牙beacon电压上报开关
          operationID = TaskOperationID.mk_ae_taskConfigBeaconVoltageReportInBleFixStatusOperation;
      }else if (cmd === '0830') {
          //配置GPS定位超时时间
          operationID = TaskOperationID.mk_ae_taskConfigGPSFixPositioningTimeoutOperation;
      }else if (cmd === '0831') {
          //配置GPS定位PDOP
          operationID = TaskOperationID.mk_ae_taskConfigGPSFixPDOPOperation;
      }else if (cmd === '0900') {
          //读取多少天本地存储的数据
          operationID = TaskOperationID.mk_ae_taskReadNumberOfDaysStoredDataOperation;
      }else if (cmd === '0901') {
          //清除存储的所有数据
          operationID = TaskOperationID.mk_ae_taskClearAllDatasOperation;
      }else if (cmd === '0902') {
          //暂停/恢复数据传输
          operationID = TaskOperationID.mk_ae_taskPauseSendLocalDataOperation;
      }

  return dataParserGetDataSuccess({success}, operationID);
}

export function parseReadDataWithCharacteristic(
  uuid: string,
  data: Uint8Array,
): TaskParseResult {
  const normalized = normalizeUuid(uuid);
  if (normalized === '2A24') {
    const modeID = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {modeID},
      TaskOperationID.mk_ae_taskReadDeviceModelOperation,
    );
  }
  if (normalized === '2A26') {
    const firmware = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {firmware},
      TaskOperationID.mk_ae_taskReadFirmwareOperation,
    );
  }
  if (normalized === '2A27') {
    const hardware = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {hardware},
      TaskOperationID.mk_ae_taskReadHardwareOperation,
    );
  }
  if (normalized === '2A28') {
    const software = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {software},
      TaskOperationID.mk_ae_taskReadSoftwareOperation,
    );
  }
  if (normalized === '2A29') {
    const manufacturer = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {manufacturer},
      TaskOperationID.mk_ae_taskReadManufacturerOperation,
    );
  }
  if (normalized === 'AA00') {
    const hexContent = hexStringFromData(data);
    let state = '';
    if (hexContent.length === 12) {
      state = hexContent.substring(10, 12);
    }
    return dataParserGetDataSuccess(
      {state},
      TaskOperationID.mk_ae_connectPasswordOperation,
    );
  }
  if (normalized === 'AA02') {
    return parseCustomData(data);
  }
  return {};
}

export function parseWriteDataWithCharacteristic(
  _uuid: string,
  _data: Uint8Array,
): TaskParseResult {
  return {};
}
