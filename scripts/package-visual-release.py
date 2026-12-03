"""Package release assets from explicit build outputs, excluding local runtime data."""
import argparse
import hashlib
import json
import subprocess
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PLUGIN_ID = "lol-game-assistant-visuals"
PAYLOAD = ("index.js", "pengu.yml", "README.md")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--core", type=Path, required=True)
    parser.add_argument("--loader", type=Path)
    parser.add_argument("--output", type=Path, default=ROOT / "bin/releases")
    args = parser.parse_args()
    source = ROOT / "extensions" / PLUGIN_ID
    version = json.loads((source / "package.json").read_text(encoding="utf-8"))["version"]
    metadata = (ROOT / "loader/src-tauri/tauri.conf.json").read_bytes()
    loader_version = json.loads(metadata)["package"]["version"]
    commit = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    source_dirty = bool(subprocess.check_output(
        ["git", "diff", "HEAD", "--name-only", "--ignore-submodules=untracked"], cwd=ROOT, text=True
    ).strip())
    core = args.core.read_bytes()
    if not core.startswith(b"MZ"):
        raise ValueError("The core must be a compiled Windows DLL")
    license_data = (ROOT / "LICENSE").read_bytes()
    plugin = {f"{PLUGIN_ID}/{name}": (source / name).read_bytes() for name in PAYLOAD}
    plugin[f"{PLUGIN_ID}/LICENSE"] = license_data
    args.output.mkdir(parents=True, exist_ok=True)

    def write_archive(name, files):
        manifest = {
            "sourceCommit": commit, "sourceDirty": source_dirty,
            "pluginVersion": version, "loaderVersion": loader_version,
            "platform": "Windows x64" if any(p.endswith(".dll") for p in files) else "JavaScript plugin",
            "files": {p: hashlib.sha256(data).hexdigest() for p, data in sorted(files.items())},
        }
        files = {**files, "release-manifest.json": json.dumps(manifest, ensure_ascii=False, indent=2).encode("utf-8")}
        archive = args.output / name
        with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as output:
            for path, data in sorted(files.items()):
                output.writestr(path, data)
        # Validate the exact published file set and embedded build provenance.
        with zipfile.ZipFile(archive) as check:
            assert check.testzip() is None
            assert set(check.namelist()) == set(files)
            assert json.loads(check.read("release-manifest.json"))["sourceCommit"] == commit
        return archive

    assets = [write_archive(f"{PLUGIN_ID}-v{version}.zip", plugin)]
    files = {
        "PenguLoader/bin/core.dll": core,
        "PenguLoader/bin/version": loader_version.encode(),
        "PenguLoader/loader/src-tauri/tauri.conf.json": metadata,
        "PenguLoader/LICENSE": license_data,
    }
    for name in PAYLOAD:
        data = (source / name).read_bytes()
        files[f"PenguLoader/extensions/{PLUGIN_ID}/{name}"] = data
        files[f"PenguLoader/bin/plugins/{PLUGIN_ID}/{name}"] = data
    readme = f"""# sc助手客户端视觉组件 v{version}

内核版本：{loader_version}；源码提交：{commit}；平台：Windows x64。

解压到一个新目录。在更新后的 sc助手中打开：设置 → 客户端工具 → 资料与外观 → 客户端视觉插件。
选择本包的 PenguLoader 根目录，点击“激活客户端加载”，完整重启 LOL 客户端。
之后在 sc助手中选择本地图片或图片直链、切换导航/评级/选人信息开关，点击“应用设置”。
“检查加载状态”应显示“客户端已连接 sc助手控制 · 设置已应用”。日常修改设置无需打开 Pengu 管理窗口。

本包只包含已构建的组件及安装所需元数据，不包含完整开发源码；需要构建时请克隆对应源码提交。
不携带本机配置、壁纸、账号、令牌、datastore 或 runtime.json；保留用户已有配置请勿覆盖旧目录。

完整管理界面包额外包含 bin/pengu-loader.exe。可在 Settings → Pengu Loader 中切换简体中文。
管理界面用于查看和管理插件；本仓库视觉插件的具体设置仍由 sc助手控制。

纯插件 ZIP 解压后，将 {PLUGIN_ID} 文件夹放入已有 Loader 的 plugins 文件夹。
已有原版内核时保留客户端内设置面板；使用 sc助手直接控制需要本包的定制内核与更新后的 sc助手。
"""
    files["PenguLoader/README.zh-CN.md"] = readme.encode("utf-8")
    assets.append(write_archive(f"PenguLoader-sc-assistant-headless-v{version}-win-x64.zip", files))
    if args.loader:
        executable = args.loader.read_bytes()
        if not executable.startswith(b"MZ"):
            raise ValueError("The loader must be a compiled Windows executable")
        assets.append(write_archive(f"PenguLoader-sc-assistant-full-v{version}-win-x64.zip", {
            **files, "PenguLoader/bin/pengu-loader.exe": executable,
        }))
    checksums = args.output / "SHA256SUMS.txt"
    checksums.write_text("".join(f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.name}\n" for p in assets), encoding="utf-8")
    for asset in [*assets, checksums]:
        print(f"{asset} ({asset.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
