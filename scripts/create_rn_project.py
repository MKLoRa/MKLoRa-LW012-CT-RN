#!/usr/bin/env python3
"""Create or rebrand a MK LoRa React Native project from a template.

1. Copy scripts/project_config.example.json -> scripts/project_config.json
2. Edit the "to" section (and paths) with your product names
3. Run:

   python3 scripts/create_rn_project.py
   python3 scripts/create_rn_project.py --install
   python3 scripts/create_rn_project.py --dry-run

Naming fields (in project_config.json):
  rn_project        RN 工程名，如 MKLoRaWANBG
  native_module     原生 Pod 名，如 MKLoRaWAN-BG
  display_name      桌面显示名，如 LW001-BG
  sdk_prefix        SDK 类前缀，如 MKBG
  api_prefix        工具/资源前缀，如 bg
  android_package   Android 包名，如 com.mklorawanbg
  task_prefix       任务 ID 前缀，如 mk_bg_
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
DEFAULT_CONFIG = SCRIPT_DIR / 'project_config.json'

SKIP_DIRS = {
    'node_modules', '.git', 'build', 'Pods', '.gradle', '.cxx',
    'DerivedData', '.idea', '__pycache__',
}
SKIP_FILES = {'.DS_Store'}

TEXT_SUFFIX = {
    '.ts', '.tsx', '.js', '.jsx', '.json', '.md', '.mjs', '.py', '.xml',
    '.plist', '.gradle', '.properties', '.kt', '.swift', '.pbxproj',
    '.xcscheme', '.h', '.m', '.mm', '.rb', '.podspec', '.storyboard',
    '.xcworkspacedata', '.java',
}
ALWAYS_TEXT = {
    'Gemfile', 'Podfile', 'AppDelegate.swift', 'MainActivity.kt',
    'strings.xml', 'settings.gradle', 'build.gradle', 'gradle.properties',
    'AndroidManifest.xml',
}

ASSET_SUFFIXES = [
    'scan_', 'lora_', 'position_', 'setting_', 'device_', 'about',
    'switch', 'slotSave', 'goNext', 'sync_', 'export_', 'delete_',
    'debugger', 'bleSettings_',
]

SDK_FILE_STEMS = [
    'CentralManager', 'ConnectModel', 'ConfigSupport', 'SDKDefines',
    'SDKDataAdopter', 'Interface', 'InterfaceConfig',
]

ANDROID_NATIVE_FILES = ['NativePackage.java', 'NativeModule.java', 'DfuService.java']

GENERATORS = [
    'generate_operation_id.py',
    'generate_interface.py',
    'generate_interface_config.py',
    'generate_task_adopter.py',
]


def load_config(path: Path) -> dict:
    if not path.exists():
        example = SCRIPT_DIR / 'project_config.example.json'
        print(f'Config not found: {path}')
        print(f'Copy {example.name} -> {path.name} and edit it.')
        raise SystemExit(1)
    with path.open(encoding='utf-8') as f:
        return json.load(f)


def should_process(path: Path) -> bool:
    if path.name in ALWAYS_TEXT:
        return True
    return path.suffix in TEXT_SUFFIX


def build_substitutions(frm: dict, to: dict) -> list[tuple[str, str]]:
    sf, st = frm['sdk_prefix'], to['sdk_prefix']
    af, at = frm['api_prefix'], to['api_prefix']
    pairs: list[tuple[str, str]] = [
        (frm['native_module'], to['native_module']),
        (frm['rn_project'], to['rn_project']),
        (frm['display_name'], to['display_name']),
        (frm['display_name_us'], to['display_name_us']),
        (f'{sf}Interface+{sf}Config', f'{st}Interface+{st}Config'),
        (f'{sf}InterfaceConfig', f'{st}InterfaceConfig'),
        (f'{sf}ConfigSupport', f'{st}ConfigSupport'),
        (f'{sf}SDKDataAdopter', f'{st}SDKDataAdopter'),
        (f'{sf}SKDDataAdopter', f'{st}SDKDataAdopter'),
        (frm['task_adopter_file'], to['task_adopter_file']),
        (f'{sf}TaskAdopter', f'{st}TaskAdopter'),
        (f'{sf}ConnectModel', f'{st}ConnectModel'),
        (f'{sf}CentralManager', f'{st}CentralManager'),
        (f'{sf}Interface', f'{st}Interface'),
        (f'{sf}SDKDefines', f'{st}SDKDefines'),
        (frm['native_class'], to['native_class']),
        (f'{sf}NativePackage', f'{st}NativePackage'),
        (f'{sf}NativeModule', f'{st}NativeModule'),
        (f'{sf}DfuService', f'{st}DfuService'),
        (frm['dfu_class'], to['dfu_class']),
        (f'{sf}OperationID', f'{st}OperationID'),
        (f'build{sf}InterfaceConfig', f'build{st}InterfaceConfig'),
        (frm['task_prefix'], to['task_prefix']),
        (frm['password_key'], to['password_key']),
        (frm['android_package'], to['android_package']),
        (frm['moko_prefix'], to['moko_prefix']),
        (f'{af}ScanAdvertisement', f'{at}ScanAdvertisement'),
        (f'{af}Session', f'{at}Session'),
        (f'{af}Api', f'{at}Api'),
        (f'{af}MsbApi', f'{at}MsbApi'),
        (sf, st),
    ]
    for suffix in ASSET_SUFFIXES:
        pairs.append((f'{af}_{suffix}', f'{at}_{suffix}'))
    pairs.extend([
        (f'+ \\(void\\){af}_', f'+ \\(void\\){at}_'),
        (f'+ (void){af}_', f'+ (void){at}_'),
        (f'peripheral.{af}_', f'peripheral.{at}_'),
    ])
    pairs.sort(key=lambda x: len(x[0]), reverse=True)
    seen: set[str] = set()
    out: list[tuple[str, str]] = []
    for old, new in pairs:
        if old in seen or old == new:
            continue
        seen.add(old)
        out.append((old, new))
    return out


def build_file_substitutions(frm: dict, to: dict) -> list[tuple[str, str]]:
    sf, st = frm['sdk_prefix'], to['sdk_prefix']
    af, at = frm['api_prefix'], to['api_prefix']
    pairs = [
        (frm['rn_project'], to['rn_project']),
        (frm['android_package'], to['android_package']),
        (frm['task_adopter_file'], to['task_adopter_file']),
        (frm['native_class'], to['native_class']),
        (frm['dfu_class'], to['dfu_class']),
        (f'{af}Api.ts', f'{at}Api.ts'),
        (f'{af}Session.ts', f'{at}Session.ts'),
        (f'{af}ScanAdvertisement.ts', f'{at}ScanAdvertisement.ts'),
        (sf, st),
    ]
    for stem in SDK_FILE_STEMS:
        pairs.append((f'{sf}{stem}.ts', f'{st}{stem}.ts'))
    pairs.sort(key=lambda x: len(x[0]), reverse=True)
    return pairs


def log(msg: str, dry_run: bool) -> None:
    prefix = '[dry-run] ' if dry_run else ''
    print(f'{prefix}{msg}')


def copy_template(src: Path, dst: Path, dry_run: bool) -> None:
    if dst.exists():
        raise SystemExit(f'Target already exists: {dst}\nRemove it or choose another target_dir.')
    log(f'Copy template {src} -> {dst}', dry_run)
    if dry_run:
        return

    def ignore(_dir: str, names: list[str]) -> list[str]:
        return [n for n in names if n in SKIP_DIRS]

    shutil.copytree(src, dst, ignore=ignore)
    lock = dst / 'package-lock.json'
    if lock.exists():
        lock.unlink()


def apply_content_subs(root: Path, subs: list[tuple[str, str]], dry_run: bool) -> int:
    changed = 0
    skip_names = {'project_config.json', 'project_config.example.json'}
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        if any(part in SKIP_DIRS for part in Path(dirpath).parts):
            continue
        for fn in filenames:
            if fn in SKIP_FILES or fn in skip_names:
                continue
            path = Path(dirpath) / fn
            if not should_process(path):
                continue
            try:
                text = path.read_text(encoding='utf-8')
            except (UnicodeDecodeError, OSError):
                continue
            orig = text
            for old, new in subs:
                text = text.replace(old, new)
            if text != orig:
                changed += 1
                log(f'content: {path.relative_to(root)}', dry_run)
                if not dry_run:
                    path.write_text(text, encoding='utf-8')
    return changed


def rename_by_subs(root: Path, file_subs: list[tuple[str, str]], dry_run: bool) -> None:
    renames: list[tuple[Path, Path]] = []
    for dirpath, dirnames, filenames in os.walk(root, topdown=False):
        if any(part in SKIP_DIRS for part in Path(dirpath).parts):
            continue
        for fn in filenames:
            old = Path(dirpath) / fn
            new_name = fn
            for a, b in file_subs:
                new_name = new_name.replace(a, b)
            if new_name != fn:
                renames.append((old, Path(dirpath) / new_name))
        for dn in list(dirnames):
            new_dn = dn
            for a, b in file_subs:
                new_dn = new_dn.replace(a, b)
            if new_dn != dn:
                renames.append((Path(dirpath) / dn, Path(dirpath) / new_dn))
    for old, new in renames:
        if not old.exists() or new.exists():
            continue
        log(f'rename: {old.relative_to(root)} -> {new.relative_to(root)}', dry_run)
        if not dry_run:
            new.parent.mkdir(parents=True, exist_ok=True)
            old.rename(new)


def rename_android_package(root: Path, frm: dict, to: dict, dry_run: bool) -> None:
    java_root = root / 'android/app/src/main/java'
    old = java_root / frm['android_package'].replace('.', '/')
    new = java_root / to['android_package'].replace('.', '/')
    if old.is_dir() and not new.exists():
        log(f'android package: {old.relative_to(root)} -> {new.relative_to(root)}', dry_run)
        if not dry_run:
            new.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(old), str(new))
    if not new.exists():
        return
    sf, st = frm['sdk_prefix'], to['sdk_prefix']
    for suffix in ANDROID_NATIVE_FILES:
        old_name = f'{sf}{suffix}'
        new_name = f'{st}{suffix}'
        op, np = new / old_name, new / new_name
        if op.exists() and not np.exists():
            log(f'android native: {old_name} -> {new_name}', dry_run)
            if not dry_run:
                op.rename(np)


def rename_ios_project(root: Path, frm: dict, to: dict, dry_run: bool) -> None:
    ios = root / 'ios'
    pairs = [
        (ios / frm['rn_project'], ios / to['rn_project']),
        (ios / f"{frm['rn_project']}.xcodeproj", ios / f"{to['rn_project']}.xcodeproj"),
        (ios / f"{frm['rn_project']}.xcworkspace", ios / f"{to['rn_project']}.xcworkspace"),
    ]
    for old, new in pairs:
        if old.exists() and not new.exists():
            log(f'ios dir: {old.name} -> {new.name}', dry_run)
            if not dry_run:
                old.rename(new)
    app_dir = ios / to['rn_project']
    if app_dir.is_dir():
        for ext in ('.h', '.m'):
            old = app_dir / f"{frm['native_class']}{ext}"
            new_file = app_dir / f"{to['native_class']}{ext}"
            if old.exists() and not new_file.exists():
                log(f'ios native: {old.name} -> {new_file.name}', dry_run)
                if not dry_run:
                    old.rename(new_file)


def apply_extra_renames(root: Path, mapping: dict[str, str], dry_run: bool) -> None:
    for rel_old, rel_new in mapping.items():
        target_name = Path(rel_old).name
        for path in root.rglob(target_name):
            if any(part in SKIP_DIRS for part in path.parts):
                continue
            new = path.with_name(rel_new)
            if path.exists() and not new.exists():
                log(f'extra rename: {path.relative_to(root)} -> {new.name}', dry_run)
                if not dry_run:
                    path.rename(new)


def patch_manifest_files(root: Path, to: dict, dry_run: bool) -> None:
    pkg_path = root / 'package.json'
    if pkg_path.exists():
        data = json.loads(pkg_path.read_text(encoding='utf-8'))
        data['name'] = to['rn_project']
        scripts = data.setdefault('scripts', {})
        if 'generate:sdk' not in scripts:
            scripts['generate:sdk'] = (
                'python3 scripts/generate_operation_id.py && '
                'python3 scripts/generate_interface.py && '
                'python3 scripts/generate_interface_config.py && '
                'python3 scripts/generate_task_adopter.py'
            )
        log(f'package.json name -> {to["rn_project"]}', dry_run)
        if not dry_run:
            pkg_path.write_text(json.dumps(data, indent=2) + '\n', encoding='utf-8')

    app_json = {'name': to['rn_project'], 'displayName': to['display_name']}
    log(f'app.json -> {app_json}', dry_run)
    if not dry_run:
        (root / 'app.json').write_text(json.dumps(app_json) + '\n', encoding='utf-8')

    settings = root / 'android/settings.gradle'
    if settings.exists():
        text = settings.read_text(encoding='utf-8')
        text = re.sub(
            r"rootProject\.name\s*=\s*'[^']+'",
            f"rootProject.name = '{to['rn_project']}'",
            text,
        )
        log(f'settings.gradle rootProject.name -> {to["rn_project"]}', dry_run)
        if not dry_run:
            settings.write_text(text, encoding='utf-8')

    strings = root / 'android/app/src/main/res/values/strings.xml'
    if strings.exists():
        text = strings.read_text(encoding='utf-8')
        text = re.sub(
            r'(<string name="app_name">)[^<]+(</string>)',
            rf'\1{to["display_name"]}\2',
            text,
        )
        log(f'Android app_name -> {to["display_name"]}', dry_run)
        if not dry_run:
            strings.write_text(text, encoding='utf-8')

    info = root / 'ios' / to['rn_project'] / 'Info.plist'
    if info.exists():
        text = info.read_text(encoding='utf-8')
        text = re.sub(
            r'(<key>CFBundleDisplayName</key>\s*<string>)[^<]+(</string>)',
            rf'\1{to["display_name"]}\2',
            text,
        )
        log(f'iOS CFBundleDisplayName -> {to["display_name"]}', dry_run)
        if not dry_run:
            info.write_text(text, encoding='utf-8')

    launch = root / 'ios' / to['rn_project'] / 'LaunchScreen.storyboard'
    if launch.exists():
        text = launch.read_text(encoding='utf-8')
        text = re.sub(
            r'text="MKLoRaWAN[^"]*"',
            f'text="{to["display_name"]}"',
            text,
        )
        log('LaunchScreen title updated', dry_run)
        if not dry_run:
            launch.write_text(text, encoding='utf-8')

    podfile = root / 'ios/Podfile'
    if podfile.exists():
        text = podfile.read_text(encoding='utf-8')
        text = re.sub(r"target\s+'[^']+'", f"target '{to['rn_project']}'", text, count=1)
        if not dry_run:
            podfile.write_text(text, encoding='utf-8')


def patch_generators(root: Path, native_sdk: Path, to: dict, dry_run: bool) -> None:
    prefix = to['sdk_prefix']
    sdk_files = {
        'operation_id': native_sdk / f'{prefix}OperationID.h',
        'interface_m': native_sdk / f'{prefix}Interface.m',
        'interface_h': native_sdk / f'{prefix}Interface.h',
        'task_adopter': native_sdk / f'{prefix}TaskAdopter.m',
        'config_m': native_sdk / f'{prefix}Interface+{prefix}Config.m',
        'config_h': native_sdk / f'{prefix}Interface+{prefix}Config.h',
    }
    for name, path in sdk_files.items():
        if not path.exists():
            log(f'WARN: native SDK missing ({name}): {path}', dry_run)

    replacements = [
        (r"Path\(\s*'[^']*OperationID\.h'\s*\)", f"Path('{sdk_files['operation_id']}')"),
        (r"Path\(\s*'[^']*Interface\.m'\s*\)", f"Path('{sdk_files['interface_m']}')"),
        (r"Path\(\s*'[^']*Interface\.h'\s*\)", f"Path('{sdk_files['interface_h']}')"),
        (r"Path\(\s*'[^']*TaskAdopter\.m'\s*\)", f"Path('{sdk_files['task_adopter']}')"),
        (
            r"Path\(\s*'[^']*Interface\+[^']*Config\.m'\s*\)",
            f"Path('{sdk_files['config_m']}')",
        ),
        (
            r"Path\(\s*'[^']*Interface\+[^']*Config\.h'\s*\)",
            f"Path('{sdk_files['config_h']}')",
        ),
    ]

    out_map = {
        'generate_interface.py': f'{prefix}Interface.ts',
        'generate_task_adopter.py': f"{to['task_adopter_file']}.ts",
        'generate_interface_config.py': f'{prefix}InterfaceConfig.ts',
    }

    for gen_name in GENERATORS:
        path = root / 'scripts' / gen_name
        if not path.exists():
            continue
        text = path.read_text(encoding='utf-8')
        orig = text
        for pattern, repl in replacements:
            text = re.sub(pattern, repl, text)
        if gen_name in out_map:
            out_name = out_map[gen_name]
            text = re.sub(
                r"(OUT(?:_PATH)? = Path\(__file__\)\.resolve\(\)\.parent\.parent / 'src/sdk/)[^']+'",
                rf"\1{out_name}'",
                text,
            )
        if text != orig:
            log(f'generator paths: scripts/{gen_name}', dry_run)
            if not dry_run:
                path.write_text(text, encoding='utf-8')


def copy_assets(
    root: Path,
    frm: dict,
    to: dict,
    native_assets: Path | None,
    copy_template_assets: bool,
    copy_native_assets: bool,
    dry_run: bool,
) -> None:
    dest = root / 'assets/images'
    dest.mkdir(parents=True, exist_ok=True)
    af, at = frm['api_prefix'], to['api_prefix']

    if copy_native_assets and native_assets and native_assets.is_dir():
        for src in native_assets.glob(f'{at}_*@2x.png'):
            out = dest / src.name.replace('@2x', '')
            log(f'asset native: {out.name}', dry_run)
            if not dry_run:
                shutil.copy2(src, out)

    if copy_template_assets:
        for src in dest.glob(f'{af}_*'):
            target = dest / src.name.replace(f'{af}_', f'{at}_', 1)
            if not target.exists():
                log(f'asset template: {src.name} -> {target.name}', dry_run)
                if not dry_run:
                    shutil.copy2(src, target)


def update_sdk_index(root: Path, to: dict, dry_run: bool) -> None:
    p = to['sdk_prefix']
    content = (
        f"export {{default as {p}CentralManager}} from './{p}CentralManager';\n"
        f"export * from './{p}SDKDefines';\n"
        f"export {{default as {p}ConnectModel}} from './{p}ConnectModel';\n"
    )
    log('src/sdk/index.ts updated', dry_run)
    if not dry_run:
        (root / 'src/sdk/index.ts').write_text(content, encoding='utf-8')


def run_generators(root: Path, dry_run: bool) -> None:
    for name in GENERATORS:
        script = root / 'scripts' / name
        if not script.exists():
            log(f'SKIP missing generator: {name}', dry_run)
            continue
        log(f'run: python3 scripts/{name}', dry_run)
        if not dry_run:
            subprocess.run([sys.executable, str(script)], check=True, cwd=root)


def run_install(root: Path, pod_install: bool, dry_run: bool) -> None:
    log('run: npm install', dry_run)
    if not dry_run:
        subprocess.run(['npm', 'install'], check=True, cwd=root)
    if pod_install:
        log('run: pod install (ios)', dry_run)
        if not dry_run:
            subprocess.run(['pod', 'install'], check=True, cwd=root / 'ios')


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--config', type=Path, default=DEFAULT_CONFIG)
    parser.add_argument('--dry-run', action='store_true')
    parser.add_argument('--install', action='store_true')
    parser.add_argument('--force-copy', action='store_true')
    args = parser.parse_args()

    cfg = load_config(args.config.resolve())
    frm, to = cfg['from'], cfg['to']
    opts = cfg.get('options', {})
    src = Path(cfg['source_template']).expanduser().resolve()
    root = Path(cfg['target_dir']).expanduser().resolve()
    native_sdk = Path(cfg['native_sdk_path']).expanduser().resolve()
    native_assets = (
        Path(cfg['native_assets_path']).expanduser().resolve()
        if cfg.get('native_assets_path')
        else None
    )

    if not src.is_dir():
        raise SystemExit(f'Template not found: {src}')

    if args.force_copy and root.exists():
        log(f'remove existing target: {root}', args.dry_run)
        if not args.dry_run:
            shutil.rmtree(root)

    if not root.exists():
        copy_template(src, root, args.dry_run)

    subs = build_substitutions(frm, to)
    file_subs = build_file_substitutions(frm, to)

    log(f'Project: {frm["rn_project"]} -> {to["rn_project"]}', args.dry_run)
    log(f'Display: {to["display_name"]}', args.dry_run)
    log(f'Android: {to["android_package"]}', args.dry_run)
    log(f'Native SDK: {native_sdk}', args.dry_run)

    apply_content_subs(root, subs, args.dry_run)
    rename_by_subs(root, file_subs, args.dry_run)
    rename_android_package(root, frm, to, args.dry_run)
    rename_ios_project(root, frm, to, args.dry_run)
    apply_extra_renames(root, cfg.get('extra_file_renames', {}), args.dry_run)
    apply_content_subs(root, subs, args.dry_run)
    patch_manifest_files(root, to, args.dry_run)
    patch_generators(root, native_sdk, to, args.dry_run)
    copy_assets(
        root,
        frm,
        to,
        native_assets,
        opts.get('copy_template_assets', True),
        opts.get('copy_native_assets', True),
        args.dry_run,
    )

    if opts.get('run_generators', True):
        run_generators(root, args.dry_run)
        apply_content_subs(root, subs, args.dry_run)

    update_sdk_index(root, to, args.dry_run)

    if args.install or opts.get('npm_install') or opts.get('pod_install'):
        run_install(
            root,
            bool(opts.get('pod_install') or args.install),
            args.dry_run,
        )

    print('\nDone.')
    print(f'  cd {root}')
    print('  npm install && npm start')
    print('  npm run ios    # or npm run android')
    print('  npm run generate:sdk   # 原生 SDK 变更后重新生成')


if __name__ == '__main__':
    main()
