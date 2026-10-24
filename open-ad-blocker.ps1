# Opens a website in Edge with the Quick Ad Blocker extension.
# Started from the "Ad Blocker" shortcut on the desktop or taskbar.
# The first time, it walks you through installing the extension in Edge.

$dir  = Split-Path -Parent $MyInvocation.MyCommand.Path
$ext  = $dir
$last = Join-Path $dir 'last-site.txt'
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $edge)) { $edge = "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe" }
$box  = New-Object -ComObject WScript.Shell
Add-Type -AssemblyName Microsoft.VisualBasic

# Is the extension installed in any Edge profile (from this folder)?
function Test-Installed {
    $root = "$env:LOCALAPPDATA\Microsoft\Edge\User Data"
    foreach ($prof in Get-ChildItem $root -Directory -ErrorAction SilentlyContinue) {
        foreach ($f in 'Secure Preferences', 'Preferences') {
            $p = Join-Path $prof.FullName $f
            if (-not (Test-Path $p)) { continue }
            $j = Get-Content $p -Raw | ConvertFrom-Json -ErrorAction SilentlyContinue
            if (-not $j.extensions.settings) { continue }
            foreach ($e in $j.extensions.settings.PSObject.Properties) {
                if ($e.Value.path -and ($e.Value.path.TrimEnd('\') -eq $ext.TrimEnd('\'))) { return $true }
            }
        }
    }
    return $false
}

if (-not (Test-Installed)) {
    Start-Process $edge 'edge://extensions'
    Start-Process explorer.exe "/select,`"$ext`""
    [void]$box.Popup(
        "One-time setup: add the ad blocker to Edge.`n`n" +
        "1. In the Edge window that just opened, turn on 'Developer mode' (left side).`n" +
        "2. Click 'Load unpacked'.`n" +
        "3. Pick the 'Ad Blocker' folder in Documents (the File Explorer window that opened shows it).`n`n" +
        "Then click the Ad Blocker desktop icon again.",
        0, 'Ad Blocker', 64)
    return
}

$default = if (Test-Path $last) { (Get-Content $last -Raw).Trim() } else { 'myflixer.win' }
$site = [Microsoft.VisualBasic.Interaction]::InputBox(
    "Which website do you want to open with the ad blocker?", 'Ad Blocker', $default)
if ([string]::IsNullOrWhiteSpace($site)) { return }   # Cancel
$site = $site.Trim()
Set-Content $last $site -Encoding utf8
if ($site -notmatch '^[a-z]+://') { $site = "https://$site" }

Start-Process $edge "`"$site`""

