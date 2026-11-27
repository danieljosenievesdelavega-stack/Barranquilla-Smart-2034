"""Validación y limpieza de fotos.

- Se aceptan solo JPEG, PNG y WebP, comprobando el contenido real (no la extensión).
- La imagen se vuelve a codificar como JPEG: esto elimina metadatos EXIF
  (como la ubicación GPS o el modelo del celular) y descarta archivos disfrazados.
- Se reduce a un máximo de 1600 px por lado para ahorrar espacio.
"""
import io

from PIL import Image, ImageOps, UnidentifiedImageError

from .errors import ApiError

ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
MAX_SIDE = 1600
Image.MAX_IMAGE_PIXELS = 40_000_000  # protección contra "bombas" de descompresión


def _looks_like_image(head: bytes) -> bool:
    return (
        head.startswith(b"\xff\xd8\xff")
        or head.startswith(b"\x89PNG\r\n\x1a\n")
        or (head[:4] == b"RIFF" and head[8:12] == b"WEBP")
    )


def clean_photo(raw: bytes, max_mb: int) -> bytes:
    if len(raw) > max_mb * 1024 * 1024:
        raise ApiError(f"La foto no puede pesar más de {max_mb} MB.", 413)
    if not _looks_like_image(raw[:16]):
        raise ApiError("Formato no permitido. Usa una foto JPG, PNG o WebP.")
    try:
        with Image.open(io.BytesIO(raw)) as img:
            if img.format not in ALLOWED_FORMATS:
                raise ApiError("Formato no permitido. Usa una foto JPG, PNG o WebP.")
            img = ImageOps.exif_transpose(img)  # respeta la orientación antes de borrar EXIF
            img = img.convert("RGB")
            img.thumbnail((MAX_SIDE, MAX_SIDE))
            out = io.BytesIO()
            img.save(out, format="JPEG", quality=82, optimize=True)
            return out.getvalue()
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError):
        raise ApiError("La foto está dañada o no es una imagen válida.")
