#requires -Version 7.4
# Only a local Compose demo created from this checkout. No changes to the source data.
[CmdletBinding()]
param(
  [Parameter(Mandatory)][ValidatePattern('^[a-z][a-z0-9-]+$')][string]$Project,
  [Parameter(Mandatory)][string]$BackupDirectory
)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$compose = @('compose', '-p', $Project, '-f', 'compose.p0.yaml')
$copy = "mv-verify-$([guid]::NewGuid().ToString('N'))"
$target = @('compose', '-p', $copy, '-f', 'compose.p0.yaml')
$running = docker @compose ps --status running --services
if ('app' -notin $running -or 'db' -notin $running) { throw 'Cần chạy cả app và db của bản demo.' }
$folder = (New-Item -ItemType Directory -Path $BackupDirectory).FullName
$db = @('exec', '-T', 'db')
$query = @('psql','-U','mienviet','-d','mienviet_p0_demo','-Atc',
  'select count(*), sum(captured), md5(string_agg(id::text, chr(44) order by id)) from checkout_order')
$hash = @('sha256sum', '.mv-private/files/mienviet-p0-demo-origin.txt')
$appImage = docker inspect --format '{{.Config.Image}}' (docker @compose ps -q app)
try {
  docker @compose stop app
  $orders = docker @compose @db @query
  $document = docker @compose run --rm --no-deps -T app @hash
  docker @compose @db pg_dump -U mienviet -d mienviet_p0_demo -Fc > "$folder/demo.dump"
  docker @compose run --rm --no-deps -T app tar -C /app -czf - .mv-private > "$folder/demo-private.tar.gz"
} finally {
  docker @compose start app
}
# No ports, no overwrite. The disposable project has new volumes and the exact same app image.
$override = "$folder/verify.yaml"
@"
services:
  db:
    ports: !reset []
  app:
    image: "$appImage"
"@ | Set-Content -LiteralPath $override
$target += @('-f', $override)
try {
  docker @target up -d --wait db
  docker @target cp "$folder/demo.dump" db:/tmp/demo.dump
  docker @target @db pg_restore -U mienviet -d mienviet_p0_demo --exit-on-error --no-owner /tmp/demo.dump
  docker @target run --rm --no-deps -T -v "${folder}:/backup:ro" app tar -C /app -xzf /backup/demo-private.tar.gz
  $restored = docker @target @db @query
  $check = docker @target run --rm --no-deps -T app @hash
  if (!$orders -or !$document -or $orders -ne $restored -or $document -ne $check) { throw 'Bản khôi phục khác bản gốc.' }
  Write-Output "Khớp số đơn, tổng thu, danh sách mã đơn và tệp riêng. Số đơn $($orders.Split('|')[0])."
} finally {
  docker @target down -v
}
