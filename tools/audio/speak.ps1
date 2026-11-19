param([string]$Json, [string]$OutDir)
# Reads each transcript aloud with the Windows "Zira" voice into a WAV file.
# Speaker labels ("Guide:", "Caller:") are not spoken; they only pick the pitch/rate for that speaker.
Add-Type -AssemblyName System.Speech
$sets = Get-Content -Raw -Encoding UTF8 $Json | ConvertFrom-Json
$styles = @(
  @{ pitch = 'medium'; rate = '-5%' },
  @{ pitch = 'x-low';  rate = '-12%' }
)
function Escape-Xml([string]$t) { [System.Security.SecurityElement]::Escape($t) }

foreach ($set in $sets) {
  $speakers = @()
  $current = $null
  $body = New-Object System.Text.StringBuilder
  foreach ($line in $set.lines) {
    $text = $line
    if ($line -match '^([A-Z][A-Za-z]{1,20}):\s*(.*)$') {
      $current = $Matches[1]; $text = $Matches[2]
    }
    if (-not $current) { $current = 'Narrator' }
    if ($speakers -notcontains $current) { $speakers += $current }
    $st = $styles[([array]::IndexOf($speakers, $current)) % $styles.Count]
    [void]$body.Append("<prosody pitch=`"$($st.pitch)`" rate=`"$($st.rate)`">$(Escape-Xml $text)</prosody><break time=`"900ms`"/>")
  }
  $ssml = "<speak version=`"1.0`" xmlns=`"http://www.w3.org/2001/10/synthesis`" xml:lang=`"en-US`"><voice name=`"Microsoft Zira Desktop`"><break time=`"800ms`"/>$body</voice></speak>"
  $name = [IO.Path]::GetFileNameWithoutExtension($set.file)
  $wav = Join-Path $OutDir "$name.wav"
  $synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
  $synth.SetOutputToWaveFile($wav, $fmt)
  $synth.SpeakSsml($ssml)
  $synth.Dispose()
  "{0}: speakers {1}, {2:N0} KB" -f $name, ($speakers -join '/'), ((Get-Item $wav).Length / 1KB)
}
