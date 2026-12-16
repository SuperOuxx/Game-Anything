"""Optional authoring helper for private, local EN narration on Windows.
Requires pywin32 + lameenc. Playing and bundling the checked-in clips require neither.
"""
import base64
import hashlib
import json
from pathlib import Path
import re
import subprocess
import tempfile
import wave

import lameenc
import win32com.client

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / 'qa' / 'speech'
CACHE.mkdir(exist_ok=True, parents=True)
VOICE_FILE = ROOT / 'game' / 'speech.mjs'
engine = win32com.client.Dispatch('SAPI.SpVoice')
voices = [v for v in engine.GetVoices() if v.GetAttribute('Language').lower() == '409']
if not voices:
    raise RuntimeError("Install a local US English Windows voice first.")
engine.Voice = voices[0]
engine.Rate = -2

def speakable(line):
    line = line.replace('’', "'").replace('“', '').replace('”', '')
    for name, unit in [('kg', 'kilograms'), ('cm', 'centimetres'), ('m', 'metres')]:
        line = re.sub(r'(?<=\d) ' + name + r'\b', ' ' + unit, line)
    line = line.replace('−', 'minus ').replace('+', 'plus ').replace('%', ' percent')
    line = re.sub(r'\b(\d+)-metre', r'\1 metre', line)
    line = re.sub(r'\bA:', 'Plan A.', line)
    line = re.sub(r'\bB:', 'Plan B.', line)
    line = line.replace('9:06:30', 'nine oh six and thirty seconds')
    line = line.replace('9:00', "nine o'clock")
    line = line.replace('7.80 yuan','seven yuan and eighty fen').replace('8.00 yuan','eight yuan')
    line = line.replace('6:00', "six o'clock")
    line = line.replace('£', 'pounds ').replace('café','cafe')
    if line == "bow":
        line = 'a bow on a gift'
    return line

def make_clip(line, wavpath):
    stream = win32com.client.Dispatch('SAPI.SpFileStream')
    stream.Format.Type = 22  # 22050 Hz, signed 16-bit, mono
    stream.Open(str(wavpath), 3)
    engine.AudioOutputStream = stream
    engine.Speak(line, 16)
    stream.Close()
    encoder = lameenc.Encoder()
    with wave.open(str(wavpath), 'rb') as audio:
        assert (audio.getnchannels(), audio.getsampwidth()) == (1,2)
        encoder.set_in_sample_rate(audio.getframerate())
        encoder.set_bit_rate(40)
        encoder.set_channels(1)
        encoder.set_quality(2)
        data = encoder.encode(audio.readframes(audio.getnframes())) + encoder.flush()
    assert len(data)>900
    return data

lines = json.loads(subprocess.check_output(['node','scripts/voicelines.mjs'],cwd=ROOT))
clips = {}
with tempfile.TemporaryDirectory() as work:
    for idx, line in enumerate(lines):
        phrase = speakable(line)
        key = hashlib.sha256((engine.Voice.GetDescription()+'-2:'+phrase).encode()).hexdigest()
        file = CACHE / (key + '.mp3')
        if not file.exists():
            file.write_bytes(make_clip(phrase,Path(work)/'narration.wav'))
        clips[line] = base64.b64encode(file.read_bytes()).decode()
        if idx % 50 == 0:
            print(idx,len(lines),flush=True)
content = '// Generated offline MP3 phrases. See scripts/record.py.\nexport const clips = '
VOICE_FILE.write_bytes((content+json.dumps(clips,ensure_ascii=False,indent=2)+'\n').encode('utf-8'))
print(engine.Voice.GetDescription(), len(clips), VOICE_FILE.stat().st_size)
