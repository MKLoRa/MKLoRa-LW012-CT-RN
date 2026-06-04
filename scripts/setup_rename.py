#!/usr/bin/env python3
"""One-time rename MKLoRaWANAE copy -> MKLoRaWANAE."""
from __future__ import annotations

import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {'node_modules', '.git', 'build', 'Pods', '.gradle', '.idea'}

FILE_SUBS = [
    ('MKCT', 'MKAE'),
    ('mkct', 'mkae'),
    ('aeSession', 'aeSession'),
    ('buildMKAEInterfaceConfig.mjs', 'buildMKAEInterfaceConfig.mjs'),
]

CONTENT_SUBS = [
    ('MKLoRaWAN-AE', 'MKLoRaWAN-AE'),
    ('MKLoRaWANAE', 'MKLoRaWANAE'),
    ('com.mklorawanae', 'com.mklorawanae'),
    ('LW012-CT', 'LW012-CT'),
    ('LW012', 'LW012'),
    ('MKAEInterfaceConfig', 'MKAEInterfaceConfig'),
    ('MKAEConfigSupport', 'MKAEConfigSupport'),
    ('MKAESDKDataAdopter', 'MKAESDKDataAdopter'),
    ('MKAETaskAdopter', 'MKAETaskAdopter'),
    ('MKAEConnectModel', 'MKAEConnectModel'),
    ('MKAECentralManager', 'MKAECentralManager'),
    ('MKAEInterface', 'MKAEInterface'),
    ('MKAESDKDefines', 'MKAESDKDefines'),
    ('MKAENative', 'MKAENative'),
    ('buildMKAEInterfaceConfig', 'buildMKAEInterfaceConfig'),
    ('mk_ae_', 'mk_ae_'),
    ('mkaeApi', 'mkaeApi'),
    ('aeSession', 'aeSession'),
    ('ae_lora_tabBar', 'ae_lora_tabBar'),
    ('ae_position_tabBar', 'ae_position_tabBar'),
    ('ae_setting_tabBar', 'ae_setting_tabBar'),
    ('ae_device_tabBar', 'ae_device_tabBar'),
    ('MKAEDfu', 'MKAEDfu'),
]

TEXT_SUFFIX = {
    '.ts', '.tsx', '.js', '.jsx', '.json', '.md', '.mjs', '.py', '.xml',
    '.plist', '.gradle', '.properties', '.kt', '.swift', '.pbxproj',
    '.xcscheme', '.h', '.m', '.mm', '.rb', '.podspec', '.env',
}
ALWAYS_TEXT = {
    'Gemfile', 'Podfile', 'AppDelegate.swift', 'MainActivity.kt',
    'strings.xml', 'settings.gradle', 'build.gradle', 'gradle.properties',
}


def should_process(path: Path) -> bool:
    if path.name in ALWAYS_TEXT:
        return True
    return path.suffix in TEXT_SUFFIX


def rename_paths() -> None:
    for dirpath, dirnames, filenames in os.walk(ROOT, topdown=False):
        if any(p in SKIP_DIRS for p in Path(dirpath).parts):
            continue
        for fn in filenames:
            old = Path(dirpath) / fn
            new_name = fn
            for a, b in FILE_SUBS:
                new_name = new_name.replace(a, b)
            if new_name != fn:
                new = Path(dirpath) / new_name
                if new.exists():
                    print(f'SKIP exists: {new}')
                else:
                    old.rename(new)
                    print(f'file: {old.relative_to(ROOT)} -> {new_name}')
        for dn in list(dirnames):
            new_dn = dn
            for a, b in FILE_SUBS:
                new_dn = new_dn.replace(a, b)
            if new_dn != dn:
                old = Path(dirpath) / dn
                new = Path(dirpath) / new_dn
                if not new.exists():
                    old.rename(new)
                    print(f'dir: {old.relative_to(ROOT)} -> {new_dn}')


def replace_content() -> None:
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        if any(p in SKIP_DIRS for p in Path(dirpath).parts):
            continue
        for fn in filenames:
            p = Path(dirpath) / fn
            if not should_process(p):
                continue
            try:
                text = p.read_text(encoding='utf-8')
            except (UnicodeDecodeError, OSError):
                continue
            orig = text
            for a, b in CONTENT_SUBS:
                text = text.replace(a, b)
            text = re.sub(r'\bct_([a-zA-Z])', r'ae_\1', text)
            if text != orig:
                p.write_text(text, encoding='utf-8')
                print(f'content: {p.relative_to(ROOT)}')


if __name__ == '__main__':
    rename_paths()
    replace_content()
    print('setup_rename done')
