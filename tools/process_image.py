import json
import sys

from PIL import Image, ImageOps

try:
    import pillow_heif

    pillow_heif.register_heif_opener()
except Exception:
    pass


def flatten_to_rgb(img):
    if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
        rgba = img.convert("RGBA")
        bg = Image.new("RGB", rgba.size, (255, 255, 255))
        bg.paste(rgba, mask=rgba.split()[-1])
        return bg
    if img.mode != "RGB":
        return img.convert("RGB")
    return img


def main():
    if len(sys.argv) < 3:
        print(json.dumps({"ok": False, "error": "usage: process_image.py <src> <thumb_out> [preview_out]"}))
        return
    src = sys.argv[1]
    thumb_out = sys.argv[2]
    preview_out = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] not in ("", "-") else None
    try:
        with Image.open(src) as im:
            im.load()
            orig_format = (im.format or "").upper()
            try:
                img = ImageOps.exif_transpose(im)
            except Exception:
                img = im
            width, height = img.size
            base = flatten_to_rgb(img)
            thumb = base.copy()
            thumb.thumbnail((480, 480), Image.Resampling.LANCZOS)
            thumb.save(thumb_out, "JPEG", quality=85, optimize=True)
            result = {
                "ok": True,
                "width": width,
                "height": height,
                "format": orig_format,
                "thumbWidth": thumb.size[0],
                "thumbHeight": thumb.size[1],
                "preview": False,
            }
            if preview_out:
                preview = base.copy()
                preview.thumbnail((1920, 1920), Image.Resampling.LANCZOS)
                preview.save(preview_out, "JPEG", quality=88, optimize=True)
                result["preview"] = True
            print(json.dumps(result))
    except Exception as exc:
        message = f"{type(exc).__name__}: {exc}"
        message = message.replace(src, "<file>")
        print(json.dumps({"ok": False, "error": message[:300]}))


main()
