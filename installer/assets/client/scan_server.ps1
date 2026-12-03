# TMBilling Local Server Scanner (Port 7015)
param(
    [string]$OutFile = '',
    [int]$Port = 7015
)

$ErrorActionPreference = 'SilentlyContinue'
$subnets = New-Object System.Collections.Generic.HashSet[string]

foreach ($nic in [System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces()) {
    if ($nic.OperationalStatus -ne [System.Net.NetworkInformation.NetworkInterfaceStatus]::Up -and $nic.OperationalStatus -ne 'Up') { continue }
    if ($nic.NetworkInterfaceType -eq [System.Net.NetworkInformation.NetworkInterfaceType]::Loopback) { continue }
    foreach ($ua in $nic.GetIPProperties().UnicastAddresses) {
        if ($ua.Address.AddressFamily -eq [System.Net.Sockets.AddressFamily]::InterNetwork) {
            $ip = $ua.Address.ToString()
            if ($ip -notlike '127.*' -and $ip -notlike '169.254.*') {
                $parts = $ip.Split('.')
                if ($parts.Length -eq 4) { [void]$subnets.Add("$($parts[0]).$($parts[1]).$($parts[2])") }
            }
        }
    }
}

$tasks = New-Object 'System.Collections.Generic.List[object]'
foreach ($sub in $subnets) {
    for ($h = 1; $h -le 254; $h++) {
        $target = "$sub.$h"
        $tcp = New-Object System.Net.Sockets.TcpClient
        $ar = $tcp.BeginConnect($target, $Port, $null, $null)
        [void]$tasks.Add([PSCustomObject]@{ Ip = $target; Tcp = $tcp; Ar = $ar })
    }
}

$deadline = (Get-Date).AddMilliseconds(900)
while ((Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 30 }

$openIps = New-Object 'System.Collections.Generic.List[string]'
foreach ($t in $tasks) {
    try {
        if ($t.Ar.IsCompleted -and $t.Tcp.Connected) {
            $t.Tcp.EndConnect($t.Ar)
            [void]$openIps.Add($t.Ip)
        }
    } catch {}
    finally { try { $t.Tcp.Close() } catch {} }
}

if ($openIps.Count -eq 0) {
    try {
        $tcp = New-Object System.Net.Sockets.TcpClient
        $ar = $tcp.BeginConnect('127.0.0.1', $Port, $null, $null)
        if ($ar.AsyncWaitHandle.WaitOne(250, $false) -and $tcp.Connected) {
            $tcp.EndConnect($ar)
            [void]$openIps.Add('127.0.0.1')
        }
        $tcp.Close()
    } catch {}
}

$found = New-Object 'System.Collections.Generic.List[string]'
foreach ($ip in $openIps) {
    $ok = $false
    foreach ($ep in @('/api/health', '/')) {
        try {
            $req = [System.Net.WebRequest]::Create("http://$($ip):$Port$ep")
            $req.Timeout = 1000
            $resp = $req.GetResponse()
            $resp.Close()
            $ok = $true
            break
        } catch {}
    }
    if ($ok) { [void]$found.Add($ip) }
}

if ($OutFile) {
    [System.IO.File]::WriteAllLines($OutFile, $found.ToArray(), [System.Text.UTF8Encoding]::new($false))
} else {
    $found | ForEach-Object { Write-Output $_ }
}
