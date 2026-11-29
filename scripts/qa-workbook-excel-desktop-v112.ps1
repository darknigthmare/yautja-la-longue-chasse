[CmdletBinding()]
param(
    [string]$Workbook = (Join-Path $PSScriptRoot '../docs/YAUTJA_V112_MECANIQUES_CHASSE.xlsx'),
    [string]$Output = (Join-Path (Get-Location) 'outputs/qa-excel-native-v112'),
    [switch]$FollowReferenceLink
)

$ErrorActionPreference = 'Stop'
$original = (Resolve-Path -LiteralPath $Workbook).Path
$folder = (New-Item -ItemType Directory -Force -Path $Output).FullName
$sourceHash = (Get-FileHash -LiteralPath $original -Algorithm SHA256).Hash.ToLowerInvariant()
$report = [ordered]@{
    schema = 1
    criterion = 'REM112-07'
    checkedAtUtc = [DateTime]::UtcNow.ToString('o')
    operatingSystem = [System.Runtime.InteropServices.RuntimeInformation]::OSDescription
    workbookSha256 = $sourceHash
    expectedTool = 'Microsoft Excel Desktop'
    completion = 'PARTIAL'
    checks = [ordered]@{}
}
$excel = $null
$book = $null
$scratch = $null

try {
    if ($env:OS -ne 'Windows_NT' -or -not ([Type]::GetTypeFromProgID('Excel.Application'))) {
        $report.completion = 'BLOCKED_EXCEL_DESKTOP_UNAVAILABLE'
    } else {
        $scratch = New-Item -ItemType Directory -Path (Join-Path ([System.IO.Path]::GetTempPath()) ([Guid]::NewGuid().ToString()))
        $copy = Join-Path $scratch.FullName (Split-Path -Leaf $original)
        Copy-Item -LiteralPath $original -Destination $copy

        $excel = New-Object -ComObject Excel.Application
        $report.excel = @{ version = $excel.Version; build = $excel.Build }
        $excel.AutomationSecurity = 3 # msoAutomationSecurityForceDisable
        $excel.DisplayAlerts = $true
        $missing = [Type]::Missing
        # UpdateLinks 0, read-only copy, and xlNormalLoad 0.
        $book = $excel.Workbooks.Open($copy, 0, $true, $missing, $missing, $missing, $true, $missing, $missing,
            $false, $false, $missing, $false, $true, 0)
        $report.checks.open = @{ sheetCount = $book.Worksheets.Count; readOnly = $book.ReadOnly; corruptLoad = 'xlNormalLoad' }

        $sheet = $book.Worksheets.Item('Restant')
        $sheet.Activate()
        $filter = $sheet.AutoFilter.Range
        $filter.AutoFilter(1, 'REM112-06') | Out-Null
        $visible = @()
        for ($index = 2; $index -le $filter.Rows.Count; $index++) {
            $row = $filter.Row + $index - 1
            if (-not $sheet.Rows.Item($row).Hidden) {
                $visible += [string]$sheet.Cells.Item($row, $filter.Column).Value2
            }
        }
        if ($visible.Count -ne 1 -or $visible[0] -ne 'REM112-06') {
            throw 'Restant did not filter to exactly REM112-06 in Excel.'
        }
        $sheet.ShowAllData()
        $report.checks.filter = @{ sheet = 'Restant'; result = $visible }

        $window = $excel.ActiveWindow
        if (-not $window.FreezePanes -or $window.SplitRow -lt 1) {
            throw 'The printed worksheet has no frozen header.'
        }
        $initialRow = $window.ScrollRow
        $window.ScrollRow = $initialRow + 3
        if ($window.ScrollRow -le $initialRow -or -not $window.FreezePanes) {
            throw 'The worksheet did not scroll while keeping its frozen header.'
        }
        $report.checks.frozenHeader = @{ splitRow = $window.SplitRow; scrolledFrom = $initialRow; scrolledTo = $window.ScrollRow }
        $window.ScrollRow = $initialRow

        $link = $null
        foreach ($tab in $book.Worksheets) {
            if ($tab.Hyperlinks.Count -gt 0) {
                $link = $tab.Hyperlinks.Item(1)
                break
            }
        }
        if ($null -eq $link -or (-not $link.Address -and -not $link.SubAddress)) {
            throw 'No authored hyperlink is readable in Microsoft Excel.'
        }
        $report.checks.link = @{ sheet = $tab.Name; address = $link.Address; subAddress = $link.SubAddress; followed = $false }
        if ($FollowReferenceLink) {
            $link.Follow() | Out-Null
            $report.checks.link.followed = $true
        }

        $pdf = Join-Path $folder 'restant-impression-excel.pdf'
        $sheet.ExportAsFixedFormat(0, $pdf)
        $report.checks.printExport = @{
            sheet = $sheet.Name
            sha256 = (Get-FileHash -LiteralPath $pdf -Algorithm SHA256).Hash.ToLowerInvariant()
            bytes = (Get-Item -LiteralPath $pdf).Length
        }
        $report.completion = 'PARTIAL_EXCEL_COM'
    }
} catch {
    $report.completion = 'ERROR'
    $report.error = $_.Exception.Message
} finally {
    if ($book) { try { $book.Close($false) } catch { Write-Warning $_ } }
    if ($excel) { try { $excel.Quit() } catch { Write-Warning $_ } }
    if ($scratch) { Remove-Item -LiteralPath $scratch.FullName -Recurse -Force }
    $report.originalUnchanged = (Get-FileHash -LiteralPath $original -Algorithm SHA256).Hash.ToLowerInvariant() -eq $sourceHash
    $report | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $folder 'report.json') -Encoding UTF8
    Write-Output ('EXCEL_V112 ' + ($report | ConvertTo-Json -Depth 8 -Compress))
}

if ($report.completion -eq 'ERROR' -or -not $report.originalUnchanged) { exit 1 }
