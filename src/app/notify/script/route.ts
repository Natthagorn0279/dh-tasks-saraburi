import { randomBytes } from "node:crypto";
import { q } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { audit, staffActor } from "@/lib/audit";

export const dynamic = "force-dynamic";

const PS = String.raw`# Digital Health: แจ้งเตือนคำขอใหม่บน Windows
# ติดตั้ง:  powershell -ExecutionPolicy Bypass -File dh-notify.ps1 -Install
# ถอนการติดตั้ง:  powershell -ExecutionPolicy Bypass -File dh-notify.ps1 -Uninstall
param([switch]$Install, [switch]$Uninstall)
$Feed = '__FEED__'
$Site = '__SITE__'
$Token = '__TOKEN__'
$PollSeconds = 30
$Lnk = Join-Path ([Environment]::GetFolderPath('Startup')) 'DigitalHealthNotify.lnk'
$State = Join-Path $env:LOCALAPPDATA 'dh-notify-last.txt'

if ($Uninstall) {
  Remove-Item $Lnk -ErrorAction SilentlyContinue
  Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -like '*dh-notify.ps1*' -and $_.ProcessId -ne $PID } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
  Write-Host 'ถอนการติดตั้งแล้ว'; exit
}
if ($Install) {
  $dir = Join-Path $env:LOCALAPPDATA 'DigitalHealthNotify'
  New-Item -ItemType Directory -Force $dir | Out-Null
  $dst = Join-Path $dir 'dh-notify.ps1'
  Copy-Item $PSCommandPath $dst -Force
  $s = (New-Object -ComObject WScript.Shell).CreateShortcut($Lnk)
  $s.TargetPath = 'powershell.exe'
  $s.Arguments = '-WindowStyle Hidden -ExecutionPolicy Bypass -File "' + $dst + '"'
  $s.WindowStyle = 7
  $s.Save()
  Start-Process powershell.exe -ArgumentList ('-WindowStyle Hidden -ExecutionPolicy Bypass -File "' + $dst + '"')
  Write-Host 'ติดตั้งแล้ว จะเริ่มทำงานทุกครั้งที่เปิดเครื่อง'; exit
}

$mutex = New-Object System.Threading.Mutex($false, 'Local\DigitalHealthNotify')
if (-not $mutex.WaitOne(0)) { exit }   # already running

[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
[Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null
$AppId = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'

function Show-Toast([string]$title, [string]$body, [string]$link) {
  $t = [Security.SecurityElement]::Escape($title); $b = [Security.SecurityElement]::Escape($body); $l = [Security.SecurityElement]::Escape($link)
  $xml = New-Object Windows.Data.Xml.Dom.XmlDocument
  $xml.LoadXml("<toast activationType='protocol' launch='$l'><visual><binding template='ToastGeneric'><text>$t</text><text>$b</text></binding></visual></toast>")
  [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($AppId).Show([Windows.UI.Notifications.ToastNotification]::new($xml))
}

$headers = @{ Authorization = "Bearer $Token" }
while ($true) {
  try {
    $since = if (Test-Path $State) { (Get-Content $State -Raw).Trim() } else { $null }
    $uri = if ($since) { "$($Feed)?since=$since" } else { $Feed }
    $r = Invoke-RestMethod -Uri $uri -Headers $headers -TimeoutSec 20
    $items = @($r.items)
    if ($items.Count -gt 3) {
      Show-Toast ('มีคำขอใหม่ ' + $items.Count + ' รายการ') 'กดเพื่อเปิดดูรายการคำขอ' "$Site/tasks"
    } else {
      foreach ($i in $items) {
        $prefix = if ($i.priority -eq 'URGENT') { '[ด่วนมาก] ' } elseif ($i.priority -eq 'HIGH') { '[ด่วน] ' } else { '' }
        $unit = if ($i.requester_unit) { $i.requester_unit } else { '-' }
        Show-Toast ($prefix + 'คำขอใหม่ #' + $i.id) ($i.title + ' (' + $unit + ')') "$Site/tasks/$($i.id)"
      }
    }
    Set-Content -Path $State -Value $r.max -Encoding ascii
  } catch { }
  Start-Sleep -Seconds $PollSeconds
}
`;

/** Personal download of the Windows helper, with this user's address and token filled in. */
export async function GET(req: Request) {
  const u = await getUser();
  if (!u) return new Response("Unauthorized", { status: 401 });
  let token = (await q<{ t: string | null }>("SELECT notify_token AS t FROM users WHERE id = $1", [u.id]))[0]?.t;
  if (!token) {
    token = randomBytes(24).toString("hex");
    await q("UPDATE users SET notify_token = $2 WHERE id = $1", [u.id, token]);
    await audit(staffActor(u), "notify_token", "", "สร้างรหัสแจ้งเตือน Windows");
  }
  const h = req.headers;
  const site = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}`;
  const body = PS.replace("__FEED__", `${site}/notify/feed`).replace("__SITE__", site).replace("__TOKEN__", token).replace(/\r?\n/g, "\r\n");
  return new Response("﻿" + body, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": 'attachment; filename="dh-notify.ps1"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
