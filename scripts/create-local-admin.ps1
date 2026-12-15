param(
  [string]$ApiUrl = 'http://localhost:3000/api'
)

$body = @{ 
  email = 'admin@sebsal.test'
  firstName = 'Super'
  lastName = 'Administrateur'
  password = 'Test.Admin2026!'
} | ConvertTo-Json

try {
  $response = Invoke-RestMethod -Uri "$ApiUrl/auth/initialize-super-admin" -Method Post -ContentType 'application/json' -Body $body
  $response | ConvertTo-Json -Depth 4
} catch {
  if ($_.ErrorDetails.Message) {
    Write-Error $_.ErrorDetails.Message
  } else {
    Write-Error $_.Exception.Message
  }
  exit 1
}
