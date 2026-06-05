import React, {useEffect, useRef, useState} from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useKeyboardScrollOnFocus} from './KeyboardFormScrollView';
import {filterDecimalInput} from '../utils/filterByListModel';
import {NAVBAR_COLOR, NAVBAR_TINT} from '../theme/colors';

interface Props {
  index: number;
  startHourLabel: string;
  startMinuteLabel: string;
  endHourLabel: string;
  endMinuteLabel: string;
  startMinuteEnabled: boolean;
  endMinuteEnabled: boolean;
  interval: string;
  onPickStartHour: () => void;
  onPickStartMinute: () => void;
  onPickEndHour: () => void;
  onPickEndMinute: () => void;
  onIntervalChange: (t: string) => void;
  /** 对齐 iOS：其它 cell 露出删除时，先收起再允许编辑 */
  onIntervalFocus?: () => void | boolean;
  /** 点击行内空白区域（对齐 iOS contentPanel 点击 ae_cellTapAction） */
  onCellTap?: () => void;
}

/** 对齐 MKAETimeSegmentedCell：110pt 行高、蓝底时间按钮、无冒号分隔 */
const TimeSegmentedPeriodRow: React.FC<Props> = ({
  index,
  startHourLabel,
  startMinuteLabel,
  endHourLabel,
  endMinuteLabel,
  startMinuteEnabled,
  endMinuteEnabled,
  interval,
  onPickStartHour,
  onPickStartMinute,
  onPickEndHour,
  onPickEndMinute,
  onIntervalChange,
  onIntervalFocus,
  onCellTap,
}) => {
  const scrollOnFocus = useKeyboardScrollOnFocus();
  const inputRef = useRef<TextInput>(null);
  const focusedRef = useRef(false);
  const [text, setText] = useState(interval);

  useEffect(() => {
    if (!focusedRef.current) {
      setText(interval);
    }
  }, [interval]);

  return (
    <View style={styles.wrap}>
      <Pressable onPress={onCellTap}>
        <Text style={styles.periodTitle}>{`Time period ${index + 1}`}</Text>
      </Pressable>
      <View style={styles.timeRow}>
        <Pressable style={styles.timeBtn} onPress={onPickStartHour}>
          <Text style={styles.timeBtnText}>{startHourLabel}</Text>
        </Pressable>
        <Pressable
          style={[styles.timeBtn, !startMinuteEnabled && styles.timeBtnDisabled]}
          onPress={startMinuteEnabled ? onPickStartMinute : undefined}
          disabled={!startMinuteEnabled}>
          <Text style={styles.timeBtnText}>{startMinuteLabel}</Text>
        </Pressable>
        <Text style={styles.toLabel}>to</Text>
        <Pressable style={styles.timeBtn} onPress={onPickEndHour}>
          <Text style={styles.timeBtnText}>{endHourLabel}</Text>
        </Pressable>
        <Pressable
          style={[styles.timeBtn, !endMinuteEnabled && styles.timeBtnDisabled]}
          onPress={endMinuteEnabled ? onPickEndMinute : undefined}
          disabled={!endMinuteEnabled}>
          <Text style={styles.timeBtnText}>{endMinuteLabel}</Text>
        </Pressable>
      </View>
      <View style={styles.intervalRow}>
        <Text style={styles.intervalLabel}>{`Report Interval ${index + 1}`}</Text>
        <TextInput
          ref={inputRef}
          style={styles.intervalInput}
          value={text}
          onChangeText={raw => {
            const next = filterDecimalInput(raw, 5);
            setText(next);
            onIntervalChange(next);
          }}
          onFocus={() => {
            if (onIntervalFocus?.() === false) {
              inputRef.current?.blur();
              return;
            }
            focusedRef.current = true;
            scrollOnFocus?.();
          }}
          onBlur={() => {
            focusedRef.current = false;
            setText(interval);
          }}
          placeholder="30 - 86400"
          placeholderTextColor="#ccc"
          keyboardType="number-pad"
          maxLength={5}
        />
        <Text style={styles.intervalUnit}>S</Text>
      </View>
      <View style={styles.bottomLine} />
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    backgroundColor: '#fff',
    height: 110,
  },
  periodTitle: {
    fontSize: 13,
    color: '#333',
    paddingHorizontal: 15,
    paddingTop: 10,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 15,
    paddingTop: 10,
  },
  timeBtn: {
    width: 40,
    height: 25,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: NAVBAR_COLOR,
    borderRadius: 6,
    marginRight: 15,
  },
  timeBtnDisabled: {
    opacity: 0.45,
  },
  timeBtnText: {
    fontSize: 15,
    color: NAVBAR_TINT,
  },
  toLabel: {
    width: 50,
    textAlign: 'center',
    fontSize: 12,
    color: '#333',
    marginRight: 15,
  },
  intervalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    marginTop: 10,
    height: 25,
  },
  intervalLabel: {
    width: 150,
    fontSize: 13,
    color: '#333',
  },
  intervalInput: {
    width: 150,
    height: 25,
    marginLeft: 30,
    fontSize: 15,
    color: '#333',
    paddingHorizontal: 8,
    paddingVertical: 0,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    backgroundColor: '#fff',
  },
  intervalUnit: {
    width: 30,
    marginLeft: 5,
    fontSize: 12,
    color: '#333',
  },
  bottomLine: {
    position: 'absolute',
    left: 15,
    right: 15,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#eee',
  },
});

export default TimeSegmentedPeriodRow;
