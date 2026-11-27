"""Rutas que requieren cuenta: crear reportes y ver los propios."""
from datetime import timedelta

from flask import Blueprint, current_app, g, jsonify, request
from sqlalchemy.orm import joinedload, selectinload

from ..auth import login_required
from ..constants import MAX_REPORTS_PER_HOUR
from ..errors import ApiError
from ..extensions import db
from ..images import clean_photo
from ..models import Category, Report, StatusHistory, new_photo_name, utcnow
from ..schemas import ReportCreateSchema, clean_text
from ..serializers import profile_json, report_public
from ..translate import translate_payloads
from ..storage import upload_photo

bp = Blueprint("citizen", __name__, url_prefix="/api")


@bp.get("/me")
@login_required
def me():
    return jsonify(profile_json(g.profile))


@bp.get("/me/reports")
@login_required
def my_reports():
    # Filtra SIEMPRE por el usuario de la sesión, nunca por un id enviado en la petición
    reports = (
        Report.query.options(
            joinedload(Report.category), joinedload(Report.department), selectinload(Report.history)
        )
        .filter(Report.user_id == g.profile.id)
        .order_by(Report.created_at.desc())
        .all()
    )
    return jsonify(translate_payloads([report_public(r, with_timeline=True) for r in reports], request.args.get("lang", "es")))


@bp.post("/reports")
@login_required
def create_report():
    # Límite anti-spam por usuario
    one_hour_ago = utcnow() - timedelta(hours=1)
    recent = Report.query.filter(Report.user_id == g.profile.id, Report.created_at >= one_hour_ago).count()
    if recent >= MAX_REPORTS_PER_HOUR:
        raise ApiError("Has enviado muchos reportes en poco tiempo. Intenta más tarde.", 429)

    data = ReportCreateSchema().load(request.form.to_dict())
    data = clean_text(data, ["title", "description"])

    category = Category.query.filter_by(slug=data["category"]).first()
    if category is None:
        raise ApiError("Categoría no válida.", 400, {"category": ["Categoría no válida."]})

    photo_path = None
    photo = request.files.get("photo")
    if photo and photo.filename:
        cleaned = clean_photo(photo.read(), current_app.config["MAX_PHOTO_MB"])
        photo_path = f"reports/{new_photo_name()}"
        upload_photo(photo_path, cleaned)

    report = Report(
        user_id=g.profile.id,
        category_id=category.id,
        title=data["title"],
        description=data["description"],
        latitude=data["latitude"],
        longitude=data["longitude"],
        locality=data["locality"],
        photo_path=photo_path,
        status="recibido",
    )
    db.session.add(report)
    db.session.flush()
    db.session.add(StatusHistory(report_id=report.id, from_status=None, to_status="recibido", changed_by=g.profile.id))
    db.session.commit()
    return jsonify(report_public(report, with_timeline=True)), 201
