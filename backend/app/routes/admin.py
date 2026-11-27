"""Rutas del personal (rol staff o admin): revisar reportes y cambiar su estado."""
from flask import Blueprint, g, jsonify, request
from sqlalchemy.orm import joinedload, selectinload

from ..auth import staff_required
from ..constants import NOTE_REQUIRED, STATUS_LABELS, TRANSITIONS
from ..errors import ApiError
from ..extensions import db
from ..models import Department, Report, StatusHistory, utcnow
from ..schemas import StatusChangeSchema
from ..serializers import report_staff
from .public import filtered_reports_query

bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@bp.get("/reports")
@staff_required
def admin_list():
    reports = (
        filtered_reports_query(request.args)
        .options(joinedload(Report.author), selectinload(Report.history))
        .limit(500)
        .all()
    )
    return jsonify([report_staff(r) for r in reports])


@bp.patch("/reports/<int:report_id>")
@staff_required
def change_status(report_id):
    report = db.session.get(Report, report_id)
    if report is None:
        raise ApiError("Reporte no encontrado.", 404)

    data = StatusChangeSchema().load(request.get_json(silent=True) or {})
    new_status = data["status"]

    allowed = TRANSITIONS[report.status]
    if new_status not in allowed:
        opciones = ", ".join(STATUS_LABELS[s] for s in allowed) or "ninguno (estado final)"
        raise ApiError(
            f"No se puede pasar de «{STATUS_LABELS[report.status]}» a «{STATUS_LABELS[new_status]}». "
            f"Siguientes estados permitidos: {opciones}."
        )
    if new_status in NOTE_REQUIRED and not data["note"]:
        raise ApiError("Escribe una nota para explicar el motivo al ciudadano.", 400, {"note": ["Obligatoria."]})

    if new_status == "asignado":
        dept_id = data["department_id"] or report.category.department_id
        if db.session.get(Department, dept_id) is None:
            raise ApiError("Dependencia no válida.", 400, {"department_id": ["No existe."]})
        report.department_id = dept_id

    previous = report.status
    report.status = new_status
    report.updated_at = utcnow()
    if new_status == "resuelto":
        report.resolved_at = utcnow()

    db.session.add(
        StatusHistory(
            report_id=report.id,
            from_status=previous,
            to_status=new_status,
            note=data["note"],
            changed_by=g.profile.id,
        )
    )
    db.session.commit()
    db.session.refresh(report)
    return jsonify(report_staff(report))
