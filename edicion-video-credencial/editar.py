"""Montaje: Briana -> Emilio -> video CUCEA -> Referencias.

Uso: python3 editar.py <video_briana> <video_emilio> <video_final> <salida.mp4> [dir_temporal]
Todo se unifica a 1920x1080, 30 fps, yuv420p, AAC 48 kHz estéreo, -16 LUFS.
"""
import json, os, re, subprocess, sys

W, H, FPS, LUFS, TP, XF = 1920, 1080, 30, -16, -1.5, 0.3   # XF = duración de transiciones (s)
HERE = os.path.dirname(os.path.abspath(__file__))
briana, emilio, final, salida = sys.argv[1:5]
tmp = sys.argv[5] if len(sys.argv) > 5 else os.path.join(os.path.dirname(os.path.abspath(salida)), "tmp")
os.makedirs(tmp, exist_ok=True)

def run(cmd):
    print("+", " ".join(cmd[:6]), "...", flush=True)
    return subprocess.run(cmd, check=True, capture_output=True, text=True)

def dur(f):
    return float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).stdout)

def loudnorm(f, ss, to):
    """Primera pasada de loudnorm: mide el clip y devuelve el filtro con medidas (2 pasadas)."""
    r = run(["ffmpeg", "-hide_banner", "-ss", str(ss), "-to", str(to), "-i", f,
             "-af", f"loudnorm=I={LUFS}:TP={TP}:LRA=11:print_format=json", "-f", "null", "-"])
    m = json.loads(re.findall(r"\{[^{}]*\}", r.stderr)[-1])
    return (f"loudnorm=I={LUFS}:TP={TP}:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}"
            f":measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")

FILL = f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H}"
# Vertical -> 16:9 con fondo desenfocado del mismo video (sin deformar ni barras negras)
VERT = (f"split[a][b];[a]{FILL},boxblur=40:2,eq=brightness=-0.08[bg];"
        f"[b]scale=-2:{H}[fg];[bg][fg]overlay=(W-w)/2:0")

def prep(src, out, ss, to, vf, head=0.0, tail=0.0):
    """Recorta, unifica formato, normaliza audio y añade colchón (congelado) al inicio/final
    para que las transiciones no se coman palabras."""
    an = loudnorm(src, ss, to)
    vchain = f"[0:v]{vf},fps={FPS},setsar=1,format=yuv420p,tpad=start_mode=clone:start_duration={head}:stop_mode=clone:stop_duration={tail}[v]"
    achain = (f"[0:a]{an},aresample=48000,aformat=channel_layouts=stereo,"
              f"adelay={int(head*1000)}:all=1,apad=pad_dur={tail}[a]")
    run(["ffmpeg", "-y", "-v", "error", "-ss", str(ss), "-to", str(to), "-i", src,
         "-filter_complex", f"{vchain};{achain}", "-map", "[v]", "-map", "[a]",
         "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", out])
    return out

clips = [
    # Briana: voz 0.44–10.46 s
    prep(briana, f"{tmp}/1_briana.mp4", 0.15, dur(briana), FILL, tail=0.35),
    # Emilio: grabado vertical; voz 0.54–9.74 s
    prep(emilio, f"{tmp}/2_emilio.mp4", 0.15, 10.30, VERT),
    # Video CUCEA: la voz arranca en 0.00 s, se añade colchón al inicio
    prep(final, f"{tmp}/3_cucea.mp4", 0.0, dur(final), FILL, head=0.35),
]

# Diapositiva de referencias: 7 s, entra con fundido desde negro y sale a negro
png = f"{tmp}/referencias.png"
run([sys.executable, os.path.join(HERE, "referencias.py"), png])
REF = 7.0
run(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-t", str(REF), "-framerate", str(FPS), "-i", png,
     "-f", "lavfi", "-t", str(REF), "-i", "anullsrc=r=48000:cl=stereo",
     "-vf", f"fps={FPS},format=yuv420p,fade=t=out:st={REF-1}:d=1", "-af", f"afade=t=out:st={REF-1}:d=1",
     "-c:v", "libx264", "-crf", "18", "-tune", "stillimage", "-c:a", "aac", "-b:a", "192k", "-shortest",
     f"{tmp}/4_referencias.mp4"])
clips.append(f"{tmp}/4_referencias.mp4")

# Unión con transiciones: fundido suave entre clips, fundido a negro hacia Referencias
trans = ["fade", "fade", "fadeblack"]
durs = [dur(c) for c in clips]
inputs = sum([["-i", c] for c in clips], [])
fc, v, a, off = [], "[0:v]", "[0:a]", 0.0
for i in range(1, len(clips)):
    off += durs[i - 1] - XF
    fc.append(f"{v}[{i}:v]xfade=transition={trans[i-1]}:duration={XF}:offset={off:.3f}[v{i}]")
    fc.append(f"{a}[{i}:a]acrossfade=d={XF}:c1=tri:c2=tri[a{i}]")
    v, a = f"[v{i}]", f"[a{i}]"
fc.append(f"{v}fade=t=in:st=0:d=0.5[vout]")
fc.append(f"{a}afade=t=in:st=0:d=0.3,alimiter=limit=0.89,apad[aout]")
run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(fc),
     "-map", "[vout]", "-map", "[aout]", "-c:v", "libx264", "-preset", "slow", "-crf", "18",
     "-pix_fmt", "yuv420p", "-r", str(FPS), "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
     "-shortest", "-movflags", "+faststart", salida])
print("Listo:", salida, f"({dur(salida):.2f} s)")
