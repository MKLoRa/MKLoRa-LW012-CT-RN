import React, {useCallback, useState} from 'react';
import {Alert, StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import StatusDigitRowCell from '../components/cells/StatusDigitRowCell';
import TextFieldCell from '../components/cells/TextFieldCell';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import {
  configSelftest,
  pcbaStatusDisplay,
  readSelftest,
  selftestStatusDisplay,
  type SelftestState,
} from '../utils/selftestApi';
import {apiErrorMessage} from '../utils/mkaeApi';
import {showToast} from '../utils/toast';
import {
  SAVE_VALIDATION_MSG_SELFTEST,
  VOLTAGE_THRESHOLD_OPTIONS,
  voltageThresholdLabel,
} from '../utils/selftestModel';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Selftest'>;

type ThresholdPicker = {
  index: 0 | 1;
  selectedIndex: number;
};

const DEFAULT: SelftestState = {
  gps: '0',
  acceData: '0',
  flash: '0',
  pcbaStatus: '0',
  voltageThreshold1: 0,
  sampleInterval1: '',
  sampleTimes1: '',
  voltageThreshold2: 0,
  sampleInterval2: '',
  sampleTimes2: '',
};

const SelftestScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState<SelftestState>(DEFAULT);
  const [thresholdPicker, setThresholdPicker] =
    useState<ThresholdPicker | null>(null);

  const loadData = useCallback(async (cancelled: () => boolean) => {
    setLoading(true);
    try {
      const data = await readSelftest();
      if (!cancelled()) {
        setState(data);
      }
    } catch (e) {
      if (!cancelled()) {
        showToast(apiErrorMessage(e));
      }
    } finally {
      if (!cancelled()) {
        setLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      loadData(() => cancelled);
      return () => {
        cancelled = true;
      };
    }, [loadData]),
  );

  const onSave = async () => {
    setSaving(true);
    try {
      await configSelftest(state);
      showToast('Success');
    } catch (e) {
      const msg = apiErrorMessage(e);
      if (msg.includes('Save failed')) {
        Alert.alert('Warning!', SAVE_VALIDATION_MSG_SELFTEST);
      } else {
        showToast(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <StackScreenLayout
      title="Selftest Interface"
      onBack={() => navigation.goBack()}
      onSave={onSave}
      saveDisabled={loading || saving}
      loading={loading}
      saving={saving}>
      <KeyboardFormScrollView style={styles.scroll}>
        <SectionSpacer />
        <View style={styles.group}>
          <StatusDigitRowCell
            label="Selftest Status:"
            activeDigits={selftestStatusDisplay(
              state.gps,
              state.acceData,
              state.flash,
            )}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <StatusDigitRowCell
            label="PCBA Status:"
            activeDigits={pcbaStatusDisplay(state.pcbaStatus)}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="Condition 1 Voltage Threshold"
            value={`${voltageThresholdLabel(state.voltageThreshold1)} V`}
            onPress={() =>
              setThresholdPicker({
                index: 0,
                selectedIndex: state.voltageThreshold1,
              })
            }
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Min. Sample Interval"
            value={state.sampleInterval1}
            placeholder="1~1440"
            unit="Mins"
            maxLength={4}
            inputFilter="decimal"
            onChangeText={t => setState(s => ({...s, sampleInterval1: t}))}
          />
          <View style={styles.line} />
          <TextFieldCell
            label="Sample Times"
            value={state.sampleTimes1}
            placeholder="1~100"
            unit="Times"
            maxLength={3}
            inputFilter="decimal"
            onChangeText={t => setState(s => ({...s, sampleTimes1: t}))}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="Condition 2 Voltage Threshold"
            value={`${voltageThresholdLabel(state.voltageThreshold2)} V`}
            onPress={() =>
              setThresholdPicker({
                index: 1,
                selectedIndex: state.voltageThreshold2,
              })
            }
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <TextFieldCell
            label="Min. Sample Interval"
            value={state.sampleInterval2}
            placeholder="1~1440"
            unit="Mins"
            maxLength={4}
            inputFilter="decimal"
            onChangeText={t => setState(s => ({...s, sampleInterval2: t}))}
          />
          <View style={styles.line} />
          <TextFieldCell
            label="Sample Times"
            value={state.sampleTimes2}
            placeholder="1~100"
            unit="Times"
            maxLength={3}
            inputFilter="decimal"
            onChangeText={t => setState(s => ({...s, sampleTimes2: t}))}
          />
        </View>
        <View style={styles.bottom} />
      </KeyboardFormScrollView>

      {thresholdPicker ? (
        <OptionPickerModal
          visible
          title={
            thresholdPicker.index === 0
              ? 'Condition 1 Voltage Threshold'
              : 'Condition 2 Voltage Threshold'
          }
          options={[...VOLTAGE_THRESHOLD_OPTIONS]}
          selectedIndex={thresholdPicker.selectedIndex}
          onSelect={index => {
            if (thresholdPicker.index === 0) {
              setState(s => ({...s, voltageThreshold1: index}));
            } else {
              setState(s => ({...s, voltageThreshold2: index}));
            }
          }}
          onDismiss={() => setThresholdPicker(null)}
        />
      ) : null}
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {backgroundColor: '#fff'},
  line: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#eee',
    marginLeft: 15,
  },
  bottom: {height: 24},
});

export default SelftestScreen;
