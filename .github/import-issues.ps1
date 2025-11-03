# ===============================
# GitHub Issues Bulk Import Script
# Repo: KeithCCC/nextbite-rr
# File: issue-import.csv
# ===============================

$repo = "KeithCCC/nextbite-rr"
$csvPath = "issue-import.csv"

if (!(Test-Path $csvPath)) {
    Write-Host "❌ CSV file not found: $csvPath" -ForegroundColor Red
    exit 1
}

# Read CSV
$issues = Import-Csv -Path $csvPath

foreach ($issue in $issues) {
    $title = $issue.title
    $body = $issue.body
    $labels = $issue.labels
    $assignees = $issue.assignees
    $milestone = $issue.milestone

    # Build CLI arguments dynamically
    $args = @("--repo", $repo, "--title", $title)

    if ($body -and $body.Trim() -ne "") { $args += @("--body", $body) }
    if ($labels -and $labels.Trim() -ne "") { $args += @("--label", $labels) }
    if ($assignees -and $assignees.Trim() -ne "") { $args += @("--assignee", $assignees) }
    if ($milestone -and $milestone.Trim() -ne "") { $args += @("--milestone", $milestone) }

    Write-Host "📦 Creating issue: $title ..." -ForegroundColor Cyan

    gh issue create @args

    Start-Sleep -Seconds 1  # optional: avoid API throttling
}

Write-Host "`n✅ All issues processed." -ForegroundColor Green
