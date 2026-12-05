"""Builds the colour-dye masks of the stock humans (src/character/masks).

Run after `node scripts/validate-stock-avatars.mjs` (needs numpy and Pillow):
    python scripts/make-dye-masks.py
Masks are RGB: R = skin, G = hair, B = eyes (head material) or outfit top (body material).
Regions are hand-placed on the 512 px Rocketbox textures; colour only splits skin from hair.
dye.json holds each region's mean linear brightness, so a dye keeps the original shading.
"""
import io, json, struct
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SIZE = 512
OUT = Path('src/character/masks')

def textures(path):
    data = Path(path).read_bytes()
    length = struct.unpack_from('<I', data, 12)[0]
    doc = json.loads(data[20:20 + length])
    blob = data[28 + length:]
    out = {}
    for image in doc['images']:
        view = doc['bufferViews'][image['bufferView']]
        start = view.get('byteOffset', 0)
        out[image['name']] = Image.open(io.BytesIO(blob[start:start + view['byteLength']])).convert('RGB').resize((SIZE, SIZE))
    return out

def area(rects=(), polys=(), ellipses=()):
    im = Image.new('L', (SIZE, SIZE), 0)
    draw = ImageDraw.Draw(im)
    for r in rects: draw.rectangle(r, fill=255)
    for p in polys: draw.polygon(p, fill=255)
    for e in ellipses: draw.ellipse(e, fill=255)
    return np.asarray(im, np.float32) / 255

def ramp(values, low, high):
    return np.clip((values - low) / (high - low), 0, 1)

def head(texture, spec):
    rgb = np.asarray(texture, np.float32)
    luma = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    lit = ramp(luma, *spec['split'])                  # 0 = hair, 1 = skin
    painted = ramp(luma, 4, 12)                       # skip the black background
    # face and neck; the mouth interior in the lower left is left out
    zone = area(polys=[[(0, 0), (511, 0), (511, 384), (350, 384), (350, 440), (165, 440), (165, 384), (0, 384)]]) * (1 - area(polys=[[(0, 298), (62, 298), (80, 372), (118, 400), (118, 511), (0, 511)]]))
    holes = area(ellipses=spec['holes'])              # eyes, nostrils, lips keep their own colour
    hairzone = area(polys=spec['hair'])
    face = area(polys=spec.get('face', []))
    hairzone = hairzone * (1 - face)
    tint = np.maximum(area(polys=spec.get('brows', [])) * 0.7, area(polys=spec.get('beard', [])) * 0.4)
    dark = tint * (1 - ramp(luma, 34, 58))
    skin = zone * (1 - holes) * painted * np.where(hairzone > 0, lit, 1)
    hair = zone * (1 - holes) * painted * np.maximum(hairzone * (1 - lit), dark)
    extra = area(polys=spec.get('ponytail', []))
    hair = np.maximum(hair, extra * painted)
    skin = skin * (1 - extra)
    iris = area(ellipses=[(125, 468, 144, 487)]) * (1 - area(ellipses=[(131, 474, 138, 481)]))
    return np.stack([skin, hair, iris], axis=-1)

def body(texture, spec):
    rgb = np.asarray(texture, np.float32)
    luma = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    skin = area(rects=spec['skin_rects'], polys=spec['skin_polys']) * ramp(r - b, 18, 40) * ramp(luma, 45, 80)
    cloth = area(polys=spec['top'])
    # The shirt under the jacket (saturated teal / red) and the pale hood keep their own colour.
    saturation = rgb.max(-1) - rgb.min(-1)
    cloth = cloth * (1 - ramp(saturation, 55, 80)) * (1 - ramp(luma, 105, 140)) * ramp(luma, 3, 8) * (1 - skin)
    return np.stack([skin, np.zeros_like(skin), cloth], axis=-1)

MODELS = {
    'aarav': {
        'prefix': 'm006',
        'head': {
            'split': (62, 96),
            'holes': [(204, 137, 236, 153), (277, 137, 309, 153), (244, 183, 272, 194), (230, 199, 286, 219)],
            'hair': [[(0, 0), (511, 0), (511, 232), (0, 232)]],
            'face': [[(190, 80), (238, 62), (274, 62), (322, 80), (345, 130), (368, 155), (400, 168), (398, 215), (372, 232), (140, 232), (112, 215), (110, 168), (142, 155), (167, 130)]],
            'brows': [
                [(198, 114), (244, 114), (244, 134), (198, 134)],
                [(266, 114), (312, 114), (312, 134), (266, 134)],
            ],
            'beard': [
                [(158, 215), (200, 232), (222, 190), (290, 190), (312, 232), (354, 215), (362, 262), (318, 290), (194, 290), (150, 262)],
            ],
        },
        'body': {
            'skin_rects': [(0, 420, 122, 511), (384, 420, 511, 511)],
            'skin_polys': [],
            'top': [
                [(150, 12), (362, 12), (362, 190), (150, 190)],
                [(166, 226), (344, 226), (344, 386), (166, 386)],
                [(4, 222), (150, 222), (150, 412), (4, 412)],
                [(364, 222), (508, 222), (508, 412), (364, 412)],
            ],
        },
    },
    'ananya': {
        'prefix': 'f007',
        'head': {
            'split': (96, 140),
            'holes': [(204, 137, 236, 154), (276, 137, 308, 154), (242, 174, 272, 187), (230, 197, 282, 221), (123, 193, 137, 205), (374, 192, 388, 204)],
            'hair': [[(0, 0), (511, 0), (511, 300), (415, 290), (370, 232), (362, 120), (300, 66), (206, 70), (146, 120), (138, 232), (95, 290), (0, 300)]],
            'ponytail': [[(262, 455), (300, 418), (385, 420), (400, 470), (360, 505), (290, 505)], [(422, 345), (462, 310), (511, 360), (505, 470), (450, 485), (405, 420)]],
        },
        'body': {
            'skin_rects': [(0, 0, 96, 136), (416, 0, 511, 136)],
            'skin_polys': [[(228, 232), (284, 232), (284, 250), (262, 272), (250, 272), (228, 250)]],
            'top': [
                [(162, 0), (352, 0), (352, 232), (162, 232)],
                [(0, 128), (162, 128), (162, 272), (0, 272)],
                [(352, 128), (511, 128), (511, 272), (352, 272)],
                [(162, 232), (352, 232), (352, 416), (162, 416)],
            ],
        },
    },
}

def linear(values):
    return np.where(values <= 0.04045, values / 12.92, ((values + 0.055) / 1.055) ** 2.4)

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    meta = {}
    for stock, spec in MODELS.items():
        skin_mean = None
        images = textures(f'artifacts/phase1/stock-models/{stock}.glb')
        for part, build in (('head', head), ('body', body)):
            texture = images[f"{spec['prefix']}_{part}_color"]
            mask = build(texture, spec[part])
            im = Image.fromarray((mask * 255 + 0.5).astype(np.uint8), 'RGB').filter(ImageFilter.GaussianBlur(0.8))
            im.save(OUT / f'{stock}-{part}.png', optimize=True)
            weights = np.asarray(im, np.float32) / 255
            light = linear(np.asarray(texture, np.float32) / 255) @ np.array([0.2126, 0.7152, 0.0722], np.float32)
            if part == 'head':
                bright = np.asarray(texture.convert('L'), np.float32) > spec['head']['split'][1]
                lit_skin = weights[..., 0] * bright
                skin_mean = round(float((light * lit_skin).sum() / lit_skin.sum()), 4)
            mean = [round(float((light * weights[..., i]).sum() / max(weights[..., i].sum(), 1)), 4) for i in range(3)]
            mean[0] = skin_mean
            meta[f"{spec['prefix']}_{part}"] = {'mask': f'{stock}-{part}', 'mean': mean}
        hair = images[f"{spec['prefix']}_opacity_color"]
        light = linear(np.asarray(hair, np.float32) / 255) @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        painted = light > 0.002
        meta[f"{spec['prefix']}_opacity"] = {'mask': 'hair', 'mean': [1, round(float(light[painted].mean()), 4), 1]}
    (OUT / 'dye.json').write_text(json.dumps(meta, indent=1) + '\n', encoding='utf-8')
    for name in sorted(OUT.iterdir()):
        print(name, name.stat().st_size)
    print(json.dumps(meta))

if __name__ == '__main__':
    main()
