#!/usr/bin/env python3
"""Generate MKAEInterface.ts from MKAEInterface.m / .h"""
import re
from pathlib import Path

M_PATH = Path(
    '/Users/aa/Desktop/MKLoRaApp/Modules/MKLoRaWAN-AE/MKLoRaWAN-AE/Classes/SDK/MKAEInterface.m'
)
H_PATH = Path(
    '/Users/aa/Desktop/MKLoRaApp/Modules/MKLoRaWAN-AE/MKLoRaWAN-AE/Classes/SDK/MKAEInterface.h'
)
OUT = Path(__file__).resolve().parent.parent / 'src/sdk/MKAEInterface.ts'

src = M_PATH.read_text()
h = H_PATH.read_text()

GATT_MAP = {
    'readDeviceModel': ('2A24', 'mk_ae_taskReadDeviceModelOperation'),
    'readFirmware': ('2A26', 'mk_ae_taskReadFirmwareOperation'),
    'readHardware': ('2A27', 'mk_ae_taskReadHardwareOperation'),
    'readSoftware': ('2A28', 'mk_ae_taskReadSoftwareOperation'),
    'readManufacturer': ('2A29', 'mk_ae_taskReadManufacturerOperation'),
}

# ee 分包读：不走 readDataWithTaskID / ed 帧头
PACKET_READ_MAP = {
    'readFilterAdvNameList': ('mk_ae_taskReadFilterAdvNameListOperation', '041a'),
}


def snake(name: str) -> str:
    name = re.sub(r'^bXP', 'Bxp', name)
    name = re.sub(r'^BXP', 'Bxp', name)
    s = re.sub(r'([a-z0-9])([A-Z])', r'\1_\2', name)
    s = re.sub(r'([A-Z]+)([A-Z][a-z])', r'\1_\2', s)
    return s.lower()


entries: list[tuple[str, str, str, str]] = []

for m in re.finditer(r'\+ \(void\)ae_(\w+?)WithSucBlock:', src):
    method = m.group(1)
    chunk = src[m.end() : m.end() + 500]
    data = re.search(
        r'\[self readDataWithTaskID:(\w+)\s+cmdFlag:@"([^"]+)"',
        chunk,
        re.DOTALL,
    )
    if data:
        entries.append((method, 'readDataWithTaskID', data.group(1), data.group(2)))
        continue
    packet = re.search(
        r'NSString \*commandString = @"ee00([^"]+)"[\s\S]*?\[centralManager addTaskWithTaskID:(\w+)',
        chunk,
        re.DOTALL,
    )
    if packet:
        entries.append((method, 'readPacketWithTaskID', packet.group(2), packet.group(1)))
        continue
    if method in PACKET_READ_MAP:
        task, cmd = PACKET_READ_MAP[method]
        entries.append((method, 'readPacketWithTaskID', task, cmd))
        continue
    gatt = re.search(
        r'\[self readGattWithTaskID:(\w+)\s+characteristicUUID:@"([^"]+)"',
        chunk,
        re.DOTALL,
    )
    if gatt:
        entries.append((method, 'readGattWithTaskID', gatt.group(1), gatt.group(2)))

for block in re.finditer(
    r'\+ \(void\)ae_(\w+?)WithSucBlock:[\s\S]*?\[self (readDataWithTaskID|readGattWithTaskID):(\w+)\s+cmdFlag:@"([^"]+)"',
    src,
    re.DOTALL,
):
    method, kind, task, cmd = block.groups()
    if method in PACKET_READ_MAP or any(e[0] == method for e in entries):
        continue
    entries.append((method, kind, task, cmd))

for block in re.finditer(
    r'\+ \(void\)ae_(\w+?)WithSucBlock:[\s\S]*?\[self readGattWithTaskID:(\w+)\s+characteristicUUID:@"([^"]+)"',
    src,
):
    method, task, uuid = block.groups()
    entries.append((method, 'readGattWithTaskID', task, uuid))

# fallback: methods declared in header but parsed via readGatt helper name
for name in re.findall(r'\+ \(void\)ae_(\w+?)WithSucBlock', h):
    if name in GATT_MAP and not any(e[0] == name for e in entries):
        uuid, task = GATT_MAP[name]
        entries.append((name, 'readGattWithTaskID', task, uuid))

seen: set[str] = set()
ordered: list[tuple[str, str, str, str]] = []
for e in entries:
    if e[0] not in seen:
        seen.add(e[0])
        ordered.append(e)

lines = [
    '/** Auto-generated from MKAEInterface.m */',
    'import MKAECentralManager from "./MKAECentralManager";',
    'import {TaskOperationID} from "./TaskOperationID";',
    'import {buildPacketReadCommand, buildReadCommand} from "./protocol/CommandBuilder";',
    '',
    'type SucBlock = (data: {msg: string; code: string; result: unknown}) => void;',
    'type FailedBlock = (error: Error) => void;',
    '',
    'const central = () => MKAECentralManager.shared();',
    '',
    'function readData(',
    '  taskID: TaskOperationID,',
    '  cmdFlag: string,',
    '  suc?: SucBlock,',
    '  failed?: FailedBlock,',
    ') {',
    '  central().addTaskWithTaskID(taskID, buildReadCommand(cmdFlag), suc, failed);',
    '}',
    '',
    'function readGatt(',
    '  taskID: TaskOperationID,',
    '  uuid: string,',
    '  suc?: SucBlock,',
    '  failed?: FailedBlock,',
    ') {',
    '  central().addReadTaskWithTaskID(taskID, uuid, suc, failed);',
    '}',
    '',
    'export const MKAEInterface = {',
]

for method, kind, task, flag in sorted(ordered, key=lambda x: x[0].lower()):
    fn = snake(method)
    if kind == 'readGattWithTaskID':
        lines += [
            f'  {fn}(suc?: SucBlock, failed?: FailedBlock) {{',
            f'    readGatt(TaskOperationID.{task}, "{flag}", suc, failed);',
            '  },',
        ]
    elif kind == 'readPacketWithTaskID':
        lines += [
            f'  {fn}(suc?: SucBlock, failed?: FailedBlock) {{',
            f'    central().addTaskWithTaskID(',
            f'      TaskOperationID.{task},',
            f'      buildPacketReadCommand("{flag}"),',
            '      suc,',
            '      failed,',
            '    );',
            '  },',
        ]
    else:
        lines += [
            f'  {fn}(suc?: SucBlock, failed?: FailedBlock) {{',
            f'    readData(TaskOperationID.{task}, "{flag}", suc, failed);',
            '  },',
        ]

lines += ['};', '', 'export default MKAEInterface;', '']
OUT.write_text('\n'.join(lines))
print(f'Wrote {OUT} ({len(ordered)} methods)')
