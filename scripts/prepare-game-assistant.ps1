param([switch]$BuildCore, [switch]$SkipLoaderBuild) # SkipLoaderBuild retained for existing callers; no management UI is built.
$ErrorActionPreference = 'Stop'
$sourceRoot = Split-Path -Parent $PSScriptRoot
$bin = Join-Path $sourceRoot 'bin'
if ($BuildCore) {
    Push-Location (Join-Path $sourceRoot 'plugins')
    try {
        & pnpm run build
        if ($LASTEXITCODE -ne 0) { throw 'Client preload build failed.' }
    } finally { Pop-Location }
    $vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio/Installer/vswhere.exe'
    $msbuild = & $vswhere -latest -products '*' -requires Microsoft.Component.MSBuild -find 'MSBuild\**\Bin\MSBuild.exe' | Select-Object -First 1
    if (-not $msbuild) { throw 'Visual Studio MSBuild is required to build core.dll.' }
    & $msbuild (Join-Path $sourceRoot 'pengu.sln') /m /p:Configuration=Release /p:Platform=x64 /v:minimal
    if ($LASTEXITCODE -ne 0) { throw 'Core build failed.' }
}
if (-not (Test-Path -LiteralPath (Join-Path $bin 'core.dll'))) { throw 'Missing bin/core.dll. Run again with -BuildCore.' }
$plugins = Join-Path $bin 'plugins'
$config = Join-Path $bin 'config'
if (Test-Path -LiteralPath $config) {
    $inApp = $false
    foreach ($line in [IO.File]::ReadLines($config)) {
        $text = $line.Trim()
        if ($text.StartsWith('[')) { $inApp = $text -eq '[app]'; continue }
        if ($inApp -and $text -match '^plugins_dir\s*=\s*(.+)$') {
            $plugins = $Matches[1].Trim().Trim('"')
            if (-not [IO.Path]::IsPathFullyQualified($plugins)) { throw 'plugins_dir must be an absolute path.' }
        }
    }
}
$target = Join-Path $plugins 'lol-game-assistant-visuals'
if (Test-Path -LiteralPath $target) {
    $manifest = Join-Path $target 'pengu.yml'
    if (-not (Test-Path -LiteralPath $manifest) -or -not (Get-Content -LiteralPath $manifest | Where-Object { $_.Trim() -eq 'id: lol-game-assistant-visuals' })) {
        throw "Existing plugin folder is not owned by this integration: $target"
    }
}
New-Item -ItemType Directory -Path $target -Force | Out-Null
foreach ($name in @('index.js', 'pengu.yml', 'README.md')) {
    $destination = Join-Path $target $name
    if ($name -eq 'index.js' -and (Test-Path -LiteralPath "$destination.disabled") -and -not (Test-Path -LiteralPath $destination)) { $destination += '.disabled' }
    Copy-Item -LiteralPath (Join-Path $sourceRoot "extensions/lol-game-assistant-visuals/$name") -Destination $destination -Force
}
$version = (Get-Content -LiteralPath (Join-Path $sourceRoot 'loader/src-tauri/tauri.conf.json') -Raw | ConvertFrom-Json).package.version
[IO.File]::WriteAllText((Join-Path $bin 'version'), $version)
Write-Output "Local Loader $version prepared: $bin"
Write-Output "Visual plugin installed: $target"
