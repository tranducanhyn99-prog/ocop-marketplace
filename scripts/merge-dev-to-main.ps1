[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [ValidateRange(1, 2147483647)]
    [int] $Number,
    [switch] $Merge
)

$ErrorActionPreference = 'Stop'
$repo = 'tranducanhyn99-prog/ocop-marketplace'
$repoId = 1496386669
$ownerId = 289133909

function Read-GitHubJson([string[]] $Arguments) {
    $result = gh @Arguments
    if ($LASTEXITCODE -ne 0) { throw 'GitHub request failed. Check authentication and CI status.' }
    return ($result | ConvertFrom-Json)
}

# Verify the account performing the merge, regardless of who opened the PR.
$viewer = Read-GitHubJson @('api', '--hostname', 'github.com', 'user')
if ($viewer.id -ne $ownerId) { throw 'Only the designated project owner may use this command.' }

$pr = Read-GitHubJson @('api', '--hostname', 'github.com', "repos/$repo/pulls/$Number")
if ($pr.base.repo.id -ne $repoId -or $pr.base.repo.owner.id -ne $ownerId -or
    $pr.head.repo.id -ne $repoId -or $pr.base.ref -cne 'main' -or $pr.head.ref -cne 'dev') {
    throw 'Expected dev -> main within the original repository.'
}
if ($pr.state -ne 'open' -or $pr.draft -ne $false -or $pr.head.sha -notmatch '^[a-f0-9]{40}$') {
    throw 'Expected an open, non-draft PR with a valid head commit.'
}

$target = "github.com/$repo"
$checks = @(Read-GitHubJson @('pr', 'checks', "$Number", '--repo', $target, '--json', 'name,workflow,state,bucket'))
$source = @($checks | Where-Object {
    $_.workflow -ceq 'Check PR source for main' -and $_.name -ceq 'Require dev from this repository'
})
if ($source.Count -ne 1 -or $source[0].state -ne 'SUCCESS') {
    throw 'The PR source check must be present and successful.'
}
if ($checks | Where-Object { $_.bucket -notin @('pass', 'skipping') }) {
    throw 'Wait for pending checks or resolve failing checks before merging.'
}

Write-Output "PR #$Number dev -> main at $($pr.head.sha) passed local checks."
if (-not $Merge) {
    Write-Output 'Check only. No merge performed.'
    return
}
gh pr merge $Number --repo $target --merge --match-head-commit $pr.head.sha
if ($LASTEXITCODE -ne 0) { throw 'GitHub did not confirm the merge. Check the PR before retrying.' }
