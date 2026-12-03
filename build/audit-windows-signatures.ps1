param(
  [string]$Root = (Join-Path $PSScriptRoot '../dist/win-unpacked'),
  [string]$Installer,
  [switch]$RequireTrusted
)
$ErrorActionPreference = 'Stop'
$resolvedRoot = (Resolve-Path -LiteralPath $Root).Path
$files = @(Get-ChildItem -LiteralPath $resolvedRoot -File -Recurse | Where-Object { $_.Extension -in '.exe','.dll','.node' })
if ($Installer) { $files += Get-Item -LiteralPath $Installer }
$records = @(
  foreach ($file in $files) {
    # Native node packages may also contain Linux/macOS builds. Only Windows
    # PE binaries belong in an Authenticode inventory.
    $stream = [System.IO.File]::OpenRead($file.FullName)
    try { $isPE = $stream.ReadByte() -eq 0x4d -and $stream.ReadByte() -eq 0x5a } finally { $stream.Dispose() }
    if (-not $isPE) { continue }
    $signature = Get-AuthenticodeSignature -LiteralPath $file.FullName
    $relative = if ($file.FullName.StartsWith($resolvedRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { $file.FullName.Substring($resolvedRoot.Length + 1) } else { $file.Name }
    [pscustomobject]@{
      File = $relative
      Status = $signature.Status.ToString()
      Publisher = if ($signature.SignerCertificate) { $signature.SignerCertificate.GetNameInfo([System.Security.Cryptography.X509Certificates.X509NameType]::SimpleName,$false) } else { $null }
      Timestamped = $null -ne $signature.TimeStamperCertificate
      Bytes = $file.Length
      SHA256 = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    }
  }
)
$untrusted = @($records | Where-Object Status -ne 'Valid')
[pscustomobject]@{ Checked = $records.Count; Untrusted = $untrusted.Count; Files = $records } | ConvertTo-Json -Depth 4
if ($RequireTrusted -and $untrusted.Count) { throw "$($untrusted.Count) Windows binaries lack a valid Authenticode signature." }
