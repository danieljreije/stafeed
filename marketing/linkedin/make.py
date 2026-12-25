# Builds the LinkedIn video and cover from feed screenshots. Run: python make.py <frames...>
import sys, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, H = 1080, 1920
F = lambda s: ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", s)
def card(lines, out, sub=None):
    im = Image.new("RGB", (W, H), (12, 12, 14)); d = ImageDraw.Draw(im)
    y = H//2 - len(lines)*70
    for t in lines:
        d.text((W//2, y), t, font=F(96), fill="white", anchor="mm"); y += 140
    if sub: d.text((W//2, y+40), sub, font=F(52), fill=(250, 200, 60), anchor="mm")
    im.save(out)
def shot(src, caption, out):
    s = Image.open(src).convert("RGB")
    bg = s.resize((W, H)).filter(ImageFilter.GaussianBlur(40))
    ph = s.resize((int(H*0.78*s.width/s.height), int(H*0.78)))
    bg.paste(ph, ((W-ph.width)//2, 330)); d = ImageDraw.Draw(bg)
    d.rounded_rectangle((60, 90, W-60, 280), 40, fill=(0, 0, 0))
    d.text((W//2, 185), caption, font=F(72), fill="white", anchor="mm")
    bg.save(out)
caps = ["Every post is an ad.", "Real products.", "Real shops.", "Real prices.", "Labelled honestly.", "Nothing else."]
frames = ["c0.png"]; card(["I built an app", "made only of ads."], "c0.png", "On purpose.")
for i, (src, c) in enumerate(zip(sys.argv[1:], caps)):
    shot(src, c, f"s{i}.png"); frames.append(f"s{i}.png")
card(["Try it:", "adfeed.pages.dev"], "c1.png", "No app. No account."); frames.append("c1.png")
dur = [2.5] + [1.8]*(len(frames)-2) + [3]
args = []
for f, t in zip(frames, dur): args += ["-loop", "1", "-t", str(t), "-i", f]
# chain slideup transitions between clips
fc, prev, off = "", "[0]", 0.0
for i in range(1, len(frames)):
    off += dur[i-1] - 0.3
    fc += f"{prev}[{i}]xfade=transition=slideup:duration=0.3:offset={off:.2f}[v{i}];"; prev = f"[v{i}]"
    off -= 0.0
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *args, "-filter_complex", fc.rstrip(";"), "-map", prev,
                "-r", "30", "-pix_fmt", "yuv420p", "-c:v", "libx264", "adfeed-linkedin.mp4"], check=True)
# cover: 3 ads side by side
cov = Image.new("RGB", (1200, 1500), (12, 12, 14)); d = ImageDraw.Draw(cov)
d.text((600, 120), "An app made only of ads.", font=F(70), fill="white", anchor="mm")
d.text((600, 210), "Every one labelled: UNPAID AD", font=F(44), fill=(250, 200, 60), anchor="mm")
for i, src in enumerate([sys.argv[2], sys.argv[4], sys.argv[6]]):
    p = Image.open(src).convert("RGB").resize((360, 780)); cov.paste(p, (30 + i*390, 300))
d.text((600, 1300), "adfeed.pages.dev", font=F(64), fill="white", anchor="mm")
cov.save("adfeed-linkedin-cover.png")
