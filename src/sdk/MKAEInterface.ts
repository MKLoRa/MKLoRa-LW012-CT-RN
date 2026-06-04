/** Auto-generated from MKAEInterface.m */
import MKAECentralManager from "./MKAECentralManager";
import {TaskOperationID} from "./TaskOperationID";
import {buildPacketReadCommand, buildReadCommand} from "./protocol/CommandBuilder";

type SucBlock = (data: {msg: string; code: string; result: unknown}) => void;
type FailedBlock = (error: Error) => void;

const central = () => MKAECentralManager.shared();

function readData(
  taskID: TaskOperationID,
  cmdFlag: string,
  suc?: SucBlock,
  failed?: FailedBlock,
) {
  central().addTaskWithTaskID(taskID, buildReadCommand(cmdFlag), suc, failed);
}

function readGatt(
  taskID: TaskOperationID,
  uuid: string,
  suc?: SucBlock,
  failed?: FailedBlock,
) {
  central().addReadTaskWithTaskID(taskID, uuid, suc, failed);
}

export const MKAEInterface = {
  read_adv_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadAdvIntervalOperation, "0204", suc, failed);
  },
  read_all_cycle_battery_information(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadAllCycleBatteryInformationOperation, "0103", suc, failed);
  },
  read_battery_information(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadBatteryInformationOperation, "0101", suc, failed);
  },
  read_battery_voltage(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadBatteryVoltageOperation, "0040", suc, failed);
  },
  read_beacon_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadBeaconStatusOperation, "0203", suc, failed);
  },
  read_beacon_voltage_report_in_ble_fix(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadBeaconVoltageReportInBleFixOperation, "0823", suc, failed);
  },
  read_ble_positioning_number_of_mac(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadBlePositioningNumberOfMacOperation, "0822", suc, failed);
  },
  read_ble_positioning_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadBlePositioningTimeoutOperation, "0821", suc, failed);
  },
  read_bluetooth_fix_mechanism(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadBluetoothFixMechanismOperation, "0820", suc, failed);
  },
  read_broadcast_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadBroadcastTimeoutOperation, "0202", suc, failed);
  },
  read_bxp_acc_filter_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadBXPAccFilterStatusOperation, "0450", suc, failed);
  },
  read_bxp_button_alarm_filter_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadBXPButtonAlarmFilterStatusOperation, "0469", suc, failed);
  },
  read_bxp_button_filter_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadBXPButtonFilterStatusOperation, "0468", suc, failed);
  },
  read_bxpth_filter_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadBXPTHFilterStatusOperation, "0458", suc, failed);
  },
  read_connectation_need_password(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadConnectationNeedPasswordOperation, "0200", suc, failed);
  },
  read_device_model(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadMacAddressOperation, "0015", suc, failed);
  },
  read_device_name(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadDeviceNameOperation, "0206", suc, failed);
  },
  read_downlink_positioning_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadDownlinkPositioningStrategyOperation, "0600", suc, failed);
  },
  read_event_payload_data(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadEventPayloadDataOperation, "0554", suc, failed);
  },
  read_filter_adv_name_list(suc?: SucBlock, failed?: FailedBlock) {
    central().addTaskWithTaskID(
      TaskOperationID.mk_ae_taskReadFilterAdvNameListOperation,
      buildPacketReadCommand("041a"),
      suc,
      failed,
    );
  },
  read_filter_bxp_tag_id_list(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterBXPTagIDListOperation, "0473", suc, failed);
  },
  read_filter_bxp_tof_mfg_code_list(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterBXPTofMfgCodeListOperation, "0479", suc, failed);
  },
  read_filter_bxp_tof_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterBXPTofStatusOperation, "0478", suc, failed);
  },
  read_filter_by_adv_name_precise_match(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByAdvNamePreciseMatchOperation, "0418", suc, failed);
  },
  read_filter_by_adv_name_reverse_filter(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByAdvNameReverseFilterOperation, "0419", suc, failed);
  },
  read_filter_by_beacon_major_range(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByBeaconMajorRangeOperation, "0421", suc, failed);
  },
  read_filter_by_beacon_minor_range(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByBeaconMinorRangeOperation, "0422", suc, failed);
  },
  read_filter_by_beacon_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByBeaconStatusOperation, "0420", suc, failed);
  },
  read_filter_by_beacon_uuid(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByBeaconUUIDOperation, "0423", suc, failed);
  },
  read_filter_by_bxp_beacon_major_range(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByBXPBeaconMajorRangeOperation, "0441", suc, failed);
  },
  read_filter_by_bxp_beacon_minor_range(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByBXPBeaconMinorRangeOperation, "0442", suc, failed);
  },
  read_filter_by_bxp_beacon_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByBXPBeaconStatusOperation, "0440", suc, failed);
  },
  read_filter_by_bxp_beacon_uuid(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByBXPBeaconUUIDOperation, "0443", suc, failed);
  },
  read_filter_by_bxp_device_info_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadBXPDeviceInfoFilterStatusOperation, "0460", suc, failed);
  },
  read_filter_by_bxp_tag_id_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByBXPTagIDStatusOperation, "0470", suc, failed);
  },
  read_filter_by_mac_precise_match(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByMacPreciseMatchOperation, "0410", suc, failed);
  },
  read_filter_by_mac_reverse_filter(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByMacReverseFilterOperation, "0411", suc, failed);
  },
  read_filter_by_other_conditions(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByOtherConditionsOperation, "04fa", suc, failed);
  },
  read_filter_by_other_relationship(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByOtherRelationshipOperation, "04f9", suc, failed);
  },
  read_filter_by_other_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByOtherStatusOperation, "04f8", suc, failed);
  },
  read_filter_by_pir_delay_response_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByPirDelayResponseStatusOperation, "0484", suc, failed);
  },
  read_filter_by_pir_detection_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByPirDetectionStatusOperation, "0481", suc, failed);
  },
  read_filter_by_pir_door_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByPirDoorStatusOperation, "0483", suc, failed);
  },
  read_filter_by_pir_major_range(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByPirMajorRangeOperation, "0485", suc, failed);
  },
  read_filter_by_pir_minor_range(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByPirMinorRangeOperation, "0486", suc, failed);
  },
  read_filter_by_pir_sensor_sensitivity(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByPirSensorSensitivityOperation, "0482", suc, failed);
  },
  read_filter_by_pir_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByPirStatusOperation, "0480", suc, failed);
  },
  read_filter_by_tlm_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByTLMStatusOperation, "0438", suc, failed);
  },
  read_filter_by_tlm_version(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByTLMVersionOperation, "0439", suc, failed);
  },
  read_filter_by_uid_instance_id(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByUIDInstanceIDOperation, "042a", suc, failed);
  },
  read_filter_by_uid_namespace_id(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByUIDNamespaceIDOperation, "0429", suc, failed);
  },
  read_filter_by_uid_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByUIDStatusOperation, "0428", suc, failed);
  },
  read_filter_by_url_content(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByURLContentOperation, "0431", suc, failed);
  },
  read_filter_by_url_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterByURLStatusOperation, "0430", suc, failed);
  },
  read_filter_mac_address_list(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterMACAddressListOperation, "0412", suc, failed);
  },
  read_filter_relationship(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterRelationshipOperation, "0402", suc, failed);
  },
  read_filter_type_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadFilterTypeStatusOperation, "0403", suc, failed);
  },
  read_firmware(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_ae_taskReadFirmwareOperation, "2A26", suc, failed);
  },
  read_gps_fix_pdop(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadGPSFixPDOPOperation, "0831", suc, failed);
  },
  read_gps_fix_positioning_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadGPSFixPositioningTimeoutOperation, "0830", suc, failed);
  },
  read_gps_limit_payload_data(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadGPSLimitPayloadDataOperation, "055b", suc, failed);
  },
  read_gps_limit_upload_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadGpsLimitUploadStatusOperation, "0801", suc, failed);
  },
  read_hall_power_off_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadHallPowerOffStatusOperation, "0025", suc, failed);
  },
  read_hardware(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_ae_taskReadHardwareOperation, "2A27", suc, failed);
  },
  read_heartbeat_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadHeartbeatIntervalOperation, "0022", suc, failed);
  },
  read_heartbeat_payload_data(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadHeartbeatPayloadDataOperation, "0551", suc, failed);
  },
  read_idle_detection_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadIdleDetectionTimeoutOperation, "0621", suc, failed);
  },
  read_indicator_settings(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadIndicatorSettingsOperation, "0023", suc, failed);
  },
  read_last_cycle_battery_information(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLastCycleBatteryInformationOperation, "0102", suc, failed);
  },
  read_lorawan_adrack_delay(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLorawanADRACKDelayOperation, "050b", suc, failed);
  },
  read_lorawan_adrack_limit(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLorawanADRACKLimitOperation, "050a", suc, failed);
  },
  read_lorawan_appeui(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLorawanAPPEUIOperation, "0504", suc, failed);
  },
  read_lorawan_appkey(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLorawanAPPKEYOperation, "0505", suc, failed);
  },
  read_lorawan_appskey(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLorawanAPPSKEYOperation, "0507", suc, failed);
  },
  read_lorawan_ch(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLorawanCHOperation, "0520", suc, failed);
  },
  read_lorawan_devaddr(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLorawanDEVADDROperation, "0506", suc, failed);
  },
  read_lorawan_deveui(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLorawanDEVEUIOperation, "0503", suc, failed);
  },
  read_lorawan_dr(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLorawanDROperation, "0521", suc, failed);
  },
  read_lorawan_duty_cycle_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLorawanDutyCycleStatusOperation, "0523", suc, failed);
  },
  read_lorawan_modem(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLorawanModemOperation, "0502", suc, failed);
  },
  read_lorawan_network_check_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLorawanNetworkCheckIntervalOperation, "0541", suc, failed);
  },
  read_lorawan_network_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLorawanNetworkStatusOperation, "0500", suc, failed);
  },
  read_lorawan_nwkskey(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLorawanNWKSKEYOperation, "0508", suc, failed);
  },
  read_lorawan_region(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLorawanRegionOperation, "0501", suc, failed);
  },
  read_lorawan_time_sync_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLorawanDevTimeSyncIntervalOperation, "0540", suc, failed);
  },
  read_lorawan_uplink_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLorawanUplinkStrategyOperation, "0522", suc, failed);
  },
  read_low_power_condition1_min_sample_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLowPowerCondition1MinSampleIntervalOperation, "010b", suc, failed);
  },
  read_low_power_condition1_sample_times(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLowPowerCondition1SampleTimesOperation, "010c", suc, failed);
  },
  read_low_power_condition1_voltage_threshold(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLowPowerCondition1VoltageThresholdOperation, "010a", suc, failed);
  },
  read_low_power_condition2_min_sample_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLowPowerCondition2MinSampleIntervalOperation, "010e", suc, failed);
  },
  read_low_power_condition2_sample_times(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLowPowerCondition2SampleTimesOperation, "010f", suc, failed);
  },
  read_low_power_condition2_voltage_threshold(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLowPowerCondition2VoltageThresholdOperation, "010d", suc, failed);
  },
  read_low_power_payload_data(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLowPowerPayloadDataOperation, "0552", suc, failed);
  },
  read_low_power_payload_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLowPowerPayloadIntervalOperation, "0107", suc, failed);
  },
  read_low_power_payload_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadLowPowerPayloadStatusOperation, "0106", suc, failed);
  },
  read_mac_address(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadMacAddressOperation, "0015", suc, failed);
  },
  read_man_down_detection(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadManDownDetectionOperation, "0620", suc, failed);
  },
  read_man_down_detection_payload_data(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadManDownDetectionPayloadDataOperation, "0558", suc, failed);
  },
  read_manufacturer(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_ae_taskReadManufacturerOperation, "2A29", suc, failed);
  },
  read_motion_mode_events_fix_in_trip(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadMotionModeEventsFixInTripOperation, "0351", suc, failed);
  },
  read_motion_mode_events_fix_on_end(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadMotionModeEventsFixOnEndOperation, "0361", suc, failed);
  },
  read_motion_mode_events_fix_on_start(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadMotionModeEventsFixOnStartOperation, "0341", suc, failed);
  },
  read_motion_mode_events_fix_on_stationary_state(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadMotionModeEventsFixOnStationaryStateOperation, "0370", suc, failed);
  },
  read_motion_mode_events_notify_event_in_trip(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadMotionModeEventsNotifyEventInTripOperation, "0350", suc, failed);
  },
  read_motion_mode_events_notify_event_on_end(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadMotionModeEventsNotifyEventOnEndOperation, "0360", suc, failed);
  },
  read_motion_mode_events_notify_event_on_start(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadMotionModeEventsNotifyEventOnStartOperation, "0340", suc, failed);
  },
  read_motion_mode_number_of_fix_on_end(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadMotionModeNumberOfFixOnEndOperation, "0364", suc, failed);
  },
  read_motion_mode_number_of_fix_on_start(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadMotionModeNumberOfFixOnStartOperation, "0343", suc, failed);
  },
  read_motion_mode_pos_strategy_in_trip(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadMotionModePosStrategyInTripOperation, "0352", suc, failed);
  },
  read_motion_mode_pos_strategy_on_end(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadMotionModePosStrategyOnEndOperation, "0362", suc, failed);
  },
  read_motion_mode_pos_strategy_on_start(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadMotionModePosStrategyOnStartOperation, "0342", suc, failed);
  },
  read_motion_mode_report_interval_in_trip(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadMotionModeReportIntervalInTripOperation, "0353", suc, failed);
  },
  read_motion_mode_report_interval_on_end(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadMotionModeReportIntervalOnEndOperation, "0363", suc, failed);
  },
  read_motion_mode_trip_end_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadMotionModeTripEndTimeoutOperation, "0365", suc, failed);
  },
  read_offline_fix_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadOfflineFixStatusOperation, "0800", suc, failed);
  },
  read_outdoor_ble_report_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadOutdoorBLEReportIntervalOperation, "0808", suc, failed);
  },
  read_outdoor_gps_report_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadOutdoorGPSReportIntervalOperation, "0809", suc, failed);
  },
  read_password(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadPasswordOperation, "0201", suc, failed);
  },
  read_pcba_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadPCBAStatusOperation, "0041", suc, failed);
  },
  read_periodic_mode_positioning_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadPeriodicModePositioningStrategyOperation, "0320", suc, failed);
  },
  read_periodic_mode_report_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadPeriodicModeReportIntervalOperation, "0321", suc, failed);
  },
  read_positioning_payload_data(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadPositioningPayloadDataOperation, "0555", suc, failed);
  },
  read_pos_strategy_on_stationary(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadPosStrategyOnStationaryOperation, "0371", suc, failed);
  },
  read_precise_match_tag_id_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadPreciseMatchTagIDStatusOperation, "0471", suc, failed);
  },
  read_report_interval_on_stationary(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadReportIntervalOnStationaryOperation, "0372", suc, failed);
  },
  read_reverse_filter_tag_id_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadReverseFilterTagIDStatusOperation, "0472", suc, failed);
  },
  read_rssi_filter_value(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadRssiFilterValueOperation, "0401", suc, failed);
  },
  read_selftest_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadSelftestStatusOperation, "0042", suc, failed);
  },
  read_shock_detection_report_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadShockDetectionReportIntervalOperation, "0612", suc, failed);
  },
  read_shock_detection_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadShockDetectionStatusOperation, "0610", suc, failed);
  },
  read_shock_payload_data(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadShockPayloadDataOperation, "0557", suc, failed);
  },
  read_shock_thresholds(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadShockThresholdsOperation, "0611", suc, failed);
  },
  read_shock_timeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadShockTimeoutOperation, "0613", suc, failed);
  },
  read_shutdown_payload_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadShutdownPayloadStatusOperation, "0026", suc, failed);
  },
  read_software(suc?: SucBlock, failed?: FailedBlock) {
    readGatt(TaskOperationID.mk_ae_taskReadSoftwareOperation, "2A28", suc, failed);
  },
  read_standby_mode_positioning_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadStandbyModePositioningStrategyOperation, "0310", suc, failed);
  },
  read_tamper_alarm_payload_data(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadTamperAlarmPayloadDataOperation, "0559", suc, failed);
  },
  read_tamper_alarm_report_interval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadTamperAlarmReportIntervalOperation, "0632", suc, failed);
  },
  read_tamper_alarm_status(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadTamperAlarmStatusOperation, "0630", suc, failed);
  },
  read_tamper_alarm_thresholds(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadTamperAlarmThresholdsOperation, "0631", suc, failed);
  },
  read_three_axis_motion_parameters(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadThreeAxisMotionParametersOperation, "0029", suc, failed);
  },
  read_three_axis_wakeup_conditions(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadThreeAxisWakeupConditionsOperation, "0028", suc, failed);
  },
  read_time_segmented_mode_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadTimeSegmentedModeStrategyOperation, "0380", suc, failed);
  },
  read_time_segmented_mode_time_period_setting(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadTimeSegmentedModeTimePeriodSettingOperation, "0381", suc, failed);
  },
  read_time_zone(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadTimeZoneOperation, "0021", suc, failed);
  },
  read_timing_mode_positioning_strategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadTimingModePositioningStrategyOperation, "0330", suc, failed);
  },
  read_timing_mode_reporting_time_point(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadTimingModeReportingTimePointOperation, "0331", suc, failed);
  },
  read_tx_power(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadTxPowerOperation, "0205", suc, failed);
  },
  read_work_mode(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ae_taskReadWorkModeOperation, "0300", suc, failed);
  },
};

export default MKAEInterface;
