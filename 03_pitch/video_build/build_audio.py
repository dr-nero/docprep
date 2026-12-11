#!/usr/bin/env python3
"""
Synthesizes the 2:00 soundtrack for Smart Patient:
  - 0:00–0:25: Bored / waiting (minimalist slow Rhodes, winter rain pad, wall clock ticking, subtle room ambience)
  - 0:25–0:45: Focused turn (emerald chime swell, steady rhythmic marimba/pluck pulse, subtle UI clicks)
  - 0:45–1:00: Lift (warm uplifting strings, bright major chords, hopeful momentum)
  - 1:00–1:30: Part 2 clean modern keynote pulse (under VO)
  - 1:30–2:00: Part 3 bright confident product showcase, resolving warmly at 2:00
Outputs both audio_with_vo.wav and audio_no_vo.wav (48 kHz stereo WAV).
"""
import json
import os
import wave
import numpy as np

SR = 48000
DUR = 120.0
N = int(SR * DUR)
BUILD = "/Users/niels/Documents/Claude/Projects/amd-hackathon/03_pitch/video_build"
VO_META = os.path.join(BUILD, "vo", "vo_meta.json")

rng = np.random.default_rng(42)


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def add_stereo(buf: np.ndarray, start_s: float, sig: np.ndarray, pan: float = 0.0, gain: float = 1.0):
    i0 = int(start_s * SR)
    if i0 >= len(buf) or i0 + len(sig) <= 0:
        return
    s0 = max(0, -i0)
    d0 = max(0, i0)
    length = min(len(sig) - s0, len(buf) - d0)
    if length <= 0:
        return
    # Constant-power pan (-1 left, +1 right)
    ang = (pan + 1.0) * 0.25 * np.pi
    gl = np.cos(ang) * gain
    gr = np.sin(ang) * gain
    seg = sig[s0:s0 + length]
    if seg.ndim == 1:
        buf[d0:d0 + length, 0] += seg * gl
        buf[d0:d0 + length, 1] += seg * gr
    else:
        buf[d0:d0 + length, 0] += seg[:, 0] * gain
        buf[d0:d0 + length, 1] += seg[:, 1] * gain


def rhodes_note(midi: float, dur: float, vel: float = 0.7, bright: float = 0.5) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = midi_to_hz(midi)
    # Warm electric piano: fundamental + gentle tine overtones
    env = (1.0 - np.exp(-t / 0.008)) * np.exp(-t / (dur * 0.55 + 0.35))
    tine_env = np.exp(-t / 0.09)
    sig = (
        1.00 * np.sin(2 * np.pi * f * t)
        + (0.28 * bright) * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.5)
        + (0.14 * bright) * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t / 0.25)
        + (0.08 * bright) * np.sin(2 * np.pi * 7 * f * t) * tine_env
    )
    # Subtle tremolo
    sig *= (1.0 + 0.04 * np.sin(2 * np.pi * 3.8 * t))
    # Smooth release
    rel = min(int(0.08 * SR), n // 4)
    if rel > 0:
        env[-rel:] *= np.linspace(1.0, 0.0, rel)
    return sig * env * vel


def pad_chord(midis, dur: float, vel: float = 0.16, bright: float = 0.4) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros((n, 2), dtype=np.float64)
    atk = min(0.8, dur * 0.28)
    rel = min(1.0, dur * 0.32)
    env = np.ones(n)
    na = int(atk * SR)
    nr = int(rel * SR)
    if na > 0:
        env[:na] = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, na))
    if nr > 0:
        env[-nr:] = 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, nr))
    for idx, m in enumerate(midis):
        f = midi_to_hz(m)
        det = 1.0 + 0.0022 * ((idx % 2) * 2 - 1)
        l = (
            np.sin(2 * np.pi * f * t)
            + 0.35 * bright * np.sin(2 * np.pi * 2 * f * t + 0.3)
            + 0.12 * bright * np.sin(2 * np.pi * 3 * f * t + 1.1)
        )
        r = (
            np.sin(2 * np.pi * f * det * t + 0.5)
            + 0.35 * bright * np.sin(2 * np.pi * 2 * f * det * t + 0.8)
            + 0.12 * bright * np.sin(2 * np.pi * 3 * f * det * t + 1.7)
        )
        out[:, 0] += l
        out[:, 1] += r
    out *= (env[:, None] * vel / max(1, len(midis)))
    return out


def pluck_note(midi: float, dur: float = 0.35, vel: float = 0.35) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = midi_to_hz(midi)
    env = (1.0 - np.exp(-t / 0.003)) * np.exp(-t / 0.11)
    sig = (
        np.sin(2 * np.pi * f * t)
        + 0.30 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.05)
        + 0.10 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / 0.02)
    )
    return sig * env * vel


def bass_note(midi: float, dur: float, vel: float = 0.32) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = midi_to_hz(midi)
    env = (1.0 - np.exp(-t / 0.015)) * np.exp(-t / (dur * 0.75 + 0.2))
    rel = min(int(0.05 * SR), n // 4)
    if rel > 0:
        env[-rel:] *= np.linspace(1.0, 0.0, rel)
    sig = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.4)
    return sig * env * vel


def soft_kick(vel: float = 0.22) -> np.ndarray:
    n = int(0.18 * SR)
    t = np.arange(n) / SR
    freq = 48.0 + 75.0 * np.exp(-t / 0.025)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.exp(-t / 0.065) * (1.0 - np.exp(-t / 0.002))
    return np.sin(phase) * env * vel


def soft_shaker(vel: float = 0.05) -> np.ndarray:
    n = int(0.055 * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    # High-pass via first difference
    hp = np.diff(noise, prepend=0.0)
    env = (1.0 - np.exp(-t / 0.004)) * np.exp(-t / 0.016)
    return hp * env * vel


def clock_tick(is_tock: bool = False, vel: float = 0.20) -> np.ndarray:
    n = int(0.045 * SR)
    t = np.arange(n) / SR
    f1 = 1850.0 if not is_tock else 1520.0
    f2 = 3400.0 if not is_tock else 2900.0
    click = (
        0.7 * np.sin(2 * np.pi * f1 * t) * np.exp(-t / 0.0045)
        + 0.3 * np.sin(2 * np.pi * f2 * t) * np.exp(-t / 0.0025)
        + 0.25 * rng.standard_normal(n) * np.exp(-t / 0.002)
    )
    return click * vel


def ui_tap(vel: float = 0.14) -> np.ndarray:
    n = int(0.03 * SR)
    t = np.arange(n) / SR
    sig = np.sin(2 * np.pi * 1100 * t) * np.exp(-t / 0.006) + 0.4 * np.sin(2 * np.pi * 2200 * t) * np.exp(-t / 0.003)
    return sig * vel


def camera_shutter(vel: float = 0.16) -> np.ndarray:
    n = int(0.08 * SR)
    t = np.arange(n) / SR
    c1 = rng.standard_normal(n) * np.exp(-t / 0.005)
    c2 = np.roll(rng.standard_normal(n) * np.exp(-t / 0.006), int(0.025 * SR))
    c2[:int(0.025 * SR)] = 0
    return (c1 + 0.8 * c2) * vel


def chime_swell(vel: float = 0.22) -> np.ndarray:
    # Hopeful emerald shimmer at 0:25
    notes = [69, 72, 76, 81, 84]  # Am9/C sparkle
    dur = 2.6
    out = np.zeros((int(dur * SR), 2))
    for i, m in enumerate(notes):
        sig = rhodes_note(m, 2.2 - i * 0.12, vel=vel * 0.65, bright=0.95)
        add_stereo(out, i * 0.11, sig, pan=-0.5 + i * 0.25, gain=1.0)
    return out


def simple_stereo_reverb(buf: np.ndarray, wet: float = 0.22) -> np.ndarray:
    # Fast multi-tap stereo feedback-free early/late reflection tail
    out = buf.copy()
    taps_l = [(0.029, 0.32), (0.053, 0.24), (0.089, 0.18), (0.141, 0.13), (0.213, 0.09), (0.317, 0.06)]
    taps_r = [(0.037, 0.30), (0.067, 0.23), (0.107, 0.17), (0.163, 0.12), (0.241, 0.08), (0.353, 0.05)]
    rev = np.zeros_like(buf)
    for dt, g in taps_l:
        s = int(dt * SR)
        rev[s:, 0] += buf[:-s, 0] * g + buf[:-s, 1] * (g * 0.35)
    for dt, g in taps_r:
        s = int(dt * SR)
        rev[s:, 1] += buf[:-s, 1] * g + buf[:-s, 0] * (g * 0.35)
    # Gentle lowpass smoothing on reverb tail
    kernel = np.array([0.2, 0.3, 0.3, 0.2])
    rev[:, 0] = np.convolve(rev[:, 0], kernel, mode="same")
    rev[:, 1] = np.convolve(rev[:, 1], kernel, mode="same")
    return out * (1.0 - wet * 0.25) + rev * wet


def build_music_and_sfx() -> np.ndarray:
    music = np.zeros((N, 2), dtype=np.float64)
    sfx = np.zeros((N, 2), dtype=np.float64)

    # ── SECTION 1: 0:00–0:25 (Bored / Waiting — flat, slow, rainy Berlin afternoon) ──
    # Soft rain / room tone (low-passed pink-ish noise) from 0:00 to 0:25
    n_rain = int(26.0 * SR)
    white = rng.standard_normal((n_rain, 2))
    # Smooth twice for warm muffled rain-on-window sound
    k = np.ones(28) / 28.0
    rain = np.column_stack([np.convolve(white[:, 0], k, mode="same"), np.convolve(white[:, 1], k, mode="same")])
    rain_env = np.ones(n_rain)
    rain_env[:int(1.0 * SR)] = np.linspace(0, 1, int(1.0 * SR))
    rain_env[-int(3.0 * SR):] = np.linspace(1, 0, int(3.0 * SR))
    sfx[:n_rain] += rain * rain_env[:, None] * 0.028

    # Wall clock ticking (0:00–0:24.5): clear in 0:00–0:08, softer in 0:08–0:24
    for sec in range(0, 25):
        vol = 0.26 if sec < 8 else (0.14 if sec < 16 else 0.08)
        add_stereo(sfx, sec + 0.0, clock_tick(is_tock=(sec % 2 == 1), vel=vol), pan=0.22)

    # Muffled waiting-room throat clear / cough around 0:04.3 (subtle filtered noise bursts)
    for dt_c in [4.25, 4.48]:
        nc = int(0.14 * SR)
        tc = np.arange(nc) / SR
        c_noise = rng.standard_normal(nc)
        c_filt = np.convolve(c_noise, np.ones(35) / 35.0, mode="same") * np.sin(2 * np.pi * 240 * tc)
        c_env = (1 - np.exp(-tc / 0.015)) * np.exp(-tc / 0.05)
        add_stereo(sfx, dt_c, c_filt * c_env * 0.14, pan=-0.45)

    # Slow, flat melancholic chords 0:00–0:25 (Dm9 -> Bbmaj7 -> Am7 -> Gm7)
    s1_chords = [
        (0.0,  6.2, [50, 57, 60, 64, 65]),  # Dm9
        (6.2,  6.2, [46, 53, 57, 62]),      # Bbmaj7
        (12.4, 6.2, [45, 52, 55, 60]),      # Am7
        (18.6, 6.4, [43, 50, 53, 57, 62]),  # Gm9
    ]
    for st, dur, notes in s1_chords:
        add_stereo(music, st, pad_chord(notes, dur + 0.6, vel=0.14, bright=0.22))
        add_stereo(music, st, bass_note(notes[0] - 12, dur, vel=0.22))
        # Sparse slow lonely Rhodes pulses
        for k_i, m in enumerate(notes[1:]):
            add_stereo(music, st + k_i * 0.32, rhodes_note(m, 3.2, vel=0.18, bright=0.28), pan=-0.2 + 0.12 * k_i)

    # ── SECTION 2: 0:25–0:45 (The Turn → Focused! Rhythmic, hopeful, crisp) ──
    add_stereo(sfx, 25.0, chime_swell(vel=0.24))

    # Subtle UI taps & shutter during Shot 5 (0:35–0:44)
    for t_tap in [35.8, 36.7, 37.9, 41.2]:
        add_stereo(sfx, t_tap, ui_tap(vel=0.16), pan=0.05)
    add_stereo(sfx, 39.2, camera_shutter(vel=0.18), pan=0.0)

    # 108 BPM => 1 beat = 0.5556s, 1 bar = 2.222s -> 9 bars ~ 20.0s (25.0..45.0)
    beat = 20.0 / 36.0  # Exact 36 beats in 20.0s (108 BPM)
    s2_prog = [
        ([53, 57, 60, 64], 41),  # Fmaj7
        ([55, 59, 62, 67], 43),  # G6
        ([57, 60, 64, 67], 45),  # Am7
        ([55, 60, 64, 67], 48),  # Cmaj7
    ]
    for bar in range(9):
        t_bar = 25.0 + bar * (4 * beat)
        chord, root = s2_prog[bar % 4]
        add_stereo(music, t_bar, pad_chord(chord, 4 * beat + 0.4, vel=0.17, bright=0.45))
        add_stereo(music, t_bar, bass_note(root, 4 * beat, vel=0.28))
        # Warm Rhodes on beat 1 & 3
        for m in chord:
            add_stereo(music, t_bar, rhodes_note(m, 2.2, vel=0.16, bright=0.55), pan=-0.15)
            add_stereo(music, t_bar + 2 * beat, rhodes_note(m, 1.8, vel=0.11, bright=0.50), pan=0.15)
        # Focused 8th-note marimba/pluck pattern
        arp = [chord[0] + 12, chord[1] + 12, chord[2] + 12, chord[3] + 12,
               chord[2] + 12, chord[1] + 12, chord[3] + 12, chord[2] + 12]
        for step, m in enumerate(arp):
            t_st = t_bar + step * (beat * 0.5)
            pan = -0.35 if step % 2 == 0 else 0.35
            add_stereo(music, t_st, pluck_note(m, 0.32, vel=0.15 if step % 2 == 0 else 0.10), pan=pan)
        # Soft pulse kick + shaker
        for b in range(4):
            tb = t_bar + b * beat
            if b in (0, 2):
                add_stereo(music, tb, soft_kick(vel=0.19))
            add_stereo(music, tb + beat * 0.5, soft_shaker(vel=0.042), pan=0.25 if b % 2 else -0.25)

    # ── SECTION 3: 0:45–1:00 (Lift! Called in & The Visit — warm, confident, bright) ──
    # Exact 28 beats in 15.0s -> beat3 = 15.0 / 28.0 (~112 BPM)
    beat3 = 15.0 / 28.0
    s3_prog = [
        ([60, 64, 67, 71, 74], 48),  # Cmaj9
        ([59, 62, 67, 71, 74], 47),  # G/B
        ([57, 60, 64, 67, 72], 45),  # Am7
        ([53, 57, 60, 64, 69], 41),  # Fmaj9
        ([55, 59, 62, 67, 71], 43),  # Gmaj7
        ([60, 64, 67, 71, 74], 48),  # Cmaj9
        ([55, 59, 62, 67, 74], 43),  # Gadd9
    ]
    for bar, (chord, root) in enumerate(s3_prog):
        t_bar = 45.0 + bar * (4 * beat3)
        # Lush uplifted pad + octave shimmer
        add_stereo(music, t_bar, pad_chord(chord, 4 * beat3 + 0.5, vel=0.24, bright=0.72))
        add_stereo(music, t_bar, bass_note(root, 4 * beat3, vel=0.32))
        for j, m in enumerate(chord):
            add_stereo(music, t_bar + j * 0.03, rhodes_note(m, 2.4, vel=0.17, bright=0.78), pan=-0.3 + j * 0.15)
        # Bright uplifting melody sparkles
        mel = [chord[3], chord[4], chord[2] + 12, chord[3]]
        for b in range(4):
            tb = t_bar + b * beat3
            add_stereo(music, tb, pluck_note(mel[b], 0.42, vel=0.17), pan=0.3 if b % 2 else -0.3)
            if b in (0, 2):
                add_stereo(music, tb, soft_kick(vel=0.23))
            add_stereo(music, tb + beat3 * 0.5, soft_shaker(vel=0.055), pan=-0.2 if b % 2 else 0.2)

    # Soft tick-off chime at 0:57.5 when Lisa ticks a question
    add_stereo(sfx, 57.5, ui_tap(vel=0.18), pan=0.0)

    # ── SECTION 4: 1:00–1:30 (Part 2 — The Problem: clean modern keynote pulse) ──
    # Exact 56 beats in 30.0s -> beat4 = 30.0 / 56.0 (112 BPM)
    beat4 = 30.0 / 56.0
    s4_prog = [
        ([57, 60, 64, 67], 45),  # Am7
        ([53, 57, 60, 64], 41),  # Fmaj7
        ([55, 60, 64, 67], 48),  # Cmaj7
        ([55, 59, 62, 67], 43),  # G6
    ]
    for bar in range(14):
        t_bar = 60.0 + bar * (4 * beat4)
        # Last 4 bars (1:20–1:30 chairs turning green) lift brighter!
        lift = 1.25 if bar >= 9 else 1.0
        chord, root = s4_prog[bar % 4]
        add_stereo(music, t_bar, pad_chord(chord, 4 * beat4 + 0.4, vel=0.14 * lift, bright=0.45 * lift))
        add_stereo(music, t_bar, bass_note(root, 4 * beat4, vel=0.25))
        for m in chord:
            add_stereo(music, t_bar, rhodes_note(m, 2.0, vel=0.12 * lift, bright=0.55), pan=-0.1)
        for step in range(8):
            m = chord[step % len(chord)] + 12
            add_stereo(music, t_bar + step * (beat4 * 0.5), pluck_note(m, 0.28, vel=0.12 * lift), pan=-0.3 if step % 2 else 0.3)
        for b in range(4):
            tb = t_bar + b * beat4
            if b in (0, 2):
                add_stereo(music, tb, soft_kick(vel=0.16 * lift))
            add_stereo(music, tb + beat4 * 0.5, soft_shaker(vel=0.038 * lift))

    # ── SECTION 5: 1:30–2:00 (Part 3 — The App & End Card: confident, bright, resolving) ──
    beat5 = 30.0 / 56.0
    s5_prog = [
        ([60, 64, 67, 71, 74], 48),  # Cmaj9
        ([57, 60, 64, 67, 72], 45),  # Am7
        ([53, 57, 60, 64, 69], 41),  # Fmaj9
        ([55, 59, 62, 67, 74], 43),  # Gadd9
    ]
    for bar in range(13):
        t_bar = 90.0 + bar * (4 * beat5)
        chord, root = s5_prog[bar % 4]
        add_stereo(music, t_bar, pad_chord(chord, 4 * beat5 + 0.4, vel=0.20, bright=0.68))
        add_stereo(music, t_bar, bass_note(root, 4 * beat5, vel=0.28))
        for j, m in enumerate(chord):
            add_stereo(music, t_bar + j * 0.025, rhodes_note(m, 2.2, vel=0.14, bright=0.72), pan=-0.25 + j * 0.12)
        for step in range(8):
            m = chord[step % 4] + 12
            add_stereo(music, t_bar + step * (beat5 * 0.5), pluck_note(m, 0.30, vel=0.13), pan=0.35 if step % 2 else -0.35)
        for b in range(4):
            tb = t_bar + b * beat5
            if b in (0, 2):
                add_stereo(music, tb, soft_kick(vel=0.20))
            add_stereo(music, tb + beat5 * 0.5, soft_shaker(vel=0.045))

    # Final warm resolving Cmaj9 chord at 1:56.8–2:00.0
    t_end = 90.0 + 13 * (4 * beat5)
    final_chord = [60, 64, 67, 71, 74, 84]
    add_stereo(music, t_end, pad_chord(final_chord, 3.2, vel=0.24, bright=0.75))
    add_stereo(music, t_end, bass_note(48, 3.0, vel=0.30))
    for j, m in enumerate(final_chord):
        add_stereo(music, t_end + j * 0.055, rhodes_note(m, 3.0, vel=0.18, bright=0.80), pan=-0.35 + j * 0.14)

    # Apply lush reverb to music bed
    music = simple_stereo_reverb(music, wet=0.24)
    bed = music + sfx

    # Smooth fade-in (0.5s) and fade-out (1.2s)
    fi = int(0.5 * SR)
    fo = int(1.2 * SR)
    bed[:fi] *= np.linspace(0.0, 1.0, fi)[:, None]
    bed[-fo:] *= np.linspace(1.0, 0.0, fo)[:, None]
    return bed


def read_wav_stereo(path: str) -> np.ndarray:
    with wave.open(path, "rb") as w:
        assert w.getframerate() == SR, f"Unexpected SR {w.getframerate()}"
        n_frames = w.getnframes()
        raw = w.readframes(n_frames)
        data = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0
        if w.getnchannels() == 2:
            return data.reshape(-1, 2)
        return np.column_stack([data, data])


def write_wav_stereo(path: str, buf: np.ndarray):
    # Soft-clip limiter + normalize to -1 dBFS peak
    peak = np.max(np.abs(buf))
    if peak > 0:
        buf = buf * (0.89 / peak)
    buf = np.tanh(buf * 1.05) / np.tanh(1.05) * 0.91
    pcm = np.clip(buf * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def main():
    print("Synthesizing 2:00 music + SFX bed...")
    bed = build_music_and_sfx()

    # Save no-VO version
    no_vo_path = os.path.join(BUILD, "audio_no_vo.wav")
    write_wav_stereo(no_vo_path, bed)
    print(f"Wrote {no_vo_path}")

    # Load VO clips and schedule with exact Part 2 & Part 3 timings
    with open(VO_META) as f:
        meta = json.load(f)

    # Exact timestamps aligned with our 2:00 timeline
    vo_schedule = {
        "p2_01": 60.6,   # 1:00–1:10 (4.20s)
        "p2_02": 70.6,   # 1:10–1:20 (5.74s)
        "p2_03": 80.6,   # 1:20–1:30 (4.27s)
        "p3_01": 90.4,   # 1:30–1:35 (3.22s)
        "p3_02": 95.3,   # 1:35–1:42.2 (6.43s)
        "p3_03": 102.5,  # 1:42.2–1:48.5 (4.34s)
        "p3_04": 109.0,  # 1:48.5–1:55.5 (5.50s)
        "p3_05": 116.0,  # 1:55.5–2:00.0 (2.95s)
    }

    vo_track = np.zeros((N, 2), dtype=np.float64)
    duck_mask = np.ones(N, dtype=np.float64)

    for cid, start_s in vo_schedule.items():
        clip = read_wav_stereo(meta[cid]["wav"])
        # Normalize each VO clip nicely to consistent speaking loudness
        c_rms = np.sqrt(np.mean(clip ** 2)) + 1e-9
        clip = clip * (0.20 / c_rms)
        i0 = int(start_s * SR)
        i1 = min(N, i0 + len(clip))
        vo_track[i0:i1] += clip[:i1 - i0]

        # Smooth ducking envelope (-8 dB -> 0.40x) around VO
        pad_s = int(0.35 * SR)
        d0 = max(0, i0 - pad_s)
        d1 = min(N, i1 + pad_s)
        duck_mask[i0:i1] = np.minimum(duck_mask[i0:i1], 0.34)
        # Ramps
        if i0 > d0:
            ramp_in = np.linspace(1.0, 0.34, i0 - d0)
            duck_mask[d0:i0] = np.minimum(duck_mask[d0:i0], ramp_in)
        if d1 > i1:
            ramp_out = np.linspace(0.34, 1.0, d1 - i1)
            duck_mask[i1:d1] = np.minimum(duck_mask[i1:d1], ramp_out)

    # Normalize bed relative to VO so music feels rich & warm in Part 1 and sits cleanly behind VO in Parts 2–3
    bed_rms = np.sqrt(np.mean(bed ** 2)) + 1e-9
    bed_scaled = bed * (0.12 / bed_rms)
    mixed = bed_scaled * duck_mask[:, None] + vo_track * 1.15

    with_vo_path = os.path.join(BUILD, "audio_with_vo.wav")
    write_wav_stereo(with_vo_path, mixed)
    print(f"Wrote {with_vo_path}")


if __name__ == "__main__":
    main()
