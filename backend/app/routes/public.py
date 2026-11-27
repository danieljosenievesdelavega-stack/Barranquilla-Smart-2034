"""Rutas públicas: no piden inicio de sesión y nunca devuelven datos del autor."""
from collections import Counter

from flask import Blueprint, jsonify, request
from sqlalchemy import text
from sqlalchemy.orm import joinedload, selectinload

from ..constants import LOCALITIES, STATUS_LABELS, TRANSITIONS, NOTE_REQUIRED
from ..errors import ApiError
from ..extensions import db
from ..models import Category, Department, Report
from ..schemas import ReportFilterSchema
from ..serializers import report_public
from ..translate import translate_payloads

bp = Blueprint("public", __name__, url_prefix="/api")


def filtered_reports_query(args):
    params = {k: v for k, v in args.to_dict().items() if k != "lang"}
    filters = ReportFilterSchema().load(params)
    # Trae categoría y dependencia en la misma consulta (evita una consulta por reporte)
    query = Report.query.options(joinedload(Report.category), joinedload(Report.department))
    if filters["status"]:
        query = query.filter(Report.status == filters["status"])
    if filters["locality"]:
        query = query.filter(Report.locality == filters["locality"])
    if filters["category"]:
        query = query.join(Category).filter(Category.slug == filters["category"])
    return query.order_by(Report.created_at.desc())


@bp.get("/health")
def health():
    return jsonify({"status": "ok"})


@bp.get("/meta")
def meta():
    categories = Category.query.order_by(Category.name).all()
    departments = Department.query.order_by(Department.name).all()
    return jsonify(
        {
            "categories": [
                {"slug": c.slug, "name": c.name, "department_id": c.department_id} for c in categories
            ],
            "departments": [{"id": d.id, "name": d.name} for d in departments],
            "localities": LOCALITIES,
            "statuses": [{"value": k, "label": v} for k, v in STATUS_LABELS.items()],
            "transitions": TRANSITIONS,
            "note_required": sorted(NOTE_REQUIRED),
        }
    )


@bp.get("/reports")
def list_reports():
    reports = filtered_reports_query(request.args).limit(500).all()
    return jsonify(translate_payloads([report_public(r) for r in reports], request.args.get("lang", "es")))


@bp.get("/reports/<int:report_id>")
def get_report(report_id):
    report = db.session.get(
        Report,
        report_id,
        options=[joinedload(Report.category), joinedload(Report.department), selectinload(Report.history)],
    )
    if report is None:
        raise ApiError("Reporte no encontrado.", 404)
    return jsonify(translate_payloads(report_public(report, with_timeline=True), request.args.get("lang", "es")))


@bp.get("/reports/nearby")
def nearby_reports():
    """Reportes dentro de un radio (metros) usando PostGIS. Solo funciona con PostgreSQL."""
    if db.engine.dialect.name != "postgresql":
        raise ApiError("Consulta espacial disponible solo con PostgreSQL + PostGIS.", 501)
    try:
        lat = float(request.args["lat"])
        lng = float(request.args["lng"])
        radius = min(max(float(request.args.get("radius", 500)), 10), 5000)
    except (KeyError, ValueError):
        raise ApiError("Envía lat, lng y opcionalmente radius (10 a 5000 metros).")
    rows = db.session.execute(
        text(
            "SELECT id FROM reports WHERE extensions.ST_DWithin(geom, "
            "extensions.ST_SetSRID(extensions.ST_MakePoint(:lng, :lat), 4326)::extensions.geography, :radius) "
            "ORDER BY created_at DESC LIMIT 200"
        ),
        {"lat": lat, "lng": lng, "radius": radius},
    ).scalars().all()
    reports = Report.query.options(joinedload(Report.category), joinedload(Report.department)).filter(Report.id.in_(rows)).order_by(Report.created_at.desc()).all() if rows else []
    return jsonify([report_public(r) for r in reports])


@bp.get("/stats")
def stats():
    reports = Report.query.options(joinedload(Report.category)).all()
    total = len(reports)
    by_status = Counter(r.status for r in reports)
    rejected = by_status.get("rechazado", 0)
    resolved = by_status.get("resuelto", 0)
    valid = total - rejected
    resolved_reports = [r for r in reports if r.status == "resuelto" and r.resolved_at and r.created_at]
    durations = [(r.resolved_at - r.created_at).total_seconds() / 3600 for r in resolved_reports]
    # Horas promedio de atención por categoría (solo reportes resueltos)
    hours_by_category = {}
    for r in resolved_reports:
        hours_by_category.setdefault(r.category.name, []).append((r.resolved_at - r.created_at).total_seconds() / 3600)
    return jsonify(
        {
            "total": total,
            "resolved": resolved,
            "resolved_pct": round(resolved * 100 / valid, 1) if valid else 0,
            "avg_resolution_hours": round(sum(durations) / len(durations), 1) if durations else None,
            "by_status": [
                {"status": k, "label": v, "count": by_status.get(k, 0)} for k, v in STATUS_LABELS.items()
            ],
            "by_category": [
                {"name": name, "count": count}
                for name, count in Counter(r.category.name for r in reports).most_common()
            ],
            "avg_hours_by_category": [
                {"name": name, "hours": round(sum(v) / len(v), 1)}
                for name, v in sorted(hours_by_category.items(), key=lambda kv: -sum(kv[1]) / len(kv[1]))
            ],
            "by_locality": [
                {"name": loc, "count": sum(1 for r in reports if r.locality == loc)} for loc in LOCALITIES
            ],
        }
    )
