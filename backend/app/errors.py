"""Manejo central de errores: respuestas JSON claras y sin detalles internos."""
from flask import jsonify
from marshmallow import ValidationError
from werkzeug.exceptions import HTTPException


class ApiError(Exception):
    def __init__(self, message: str, status: int = 400, details=None):
        super().__init__(message)
        self.message = message
        self.status = status
        self.details = details


def register_error_handlers(app):
    @app.errorhandler(ApiError)
    def handle_api_error(err):
        body = {"error": err.message}
        if err.details:
            body["details"] = err.details
        return jsonify(body), err.status

    @app.errorhandler(ValidationError)
    def handle_validation(err):
        return jsonify({"error": "Revisa los datos enviados.", "details": err.messages}), 400

    @app.errorhandler(HTTPException)
    def handle_http(err):
        messages = {
            404: "Recurso no encontrado.",
            405: "Método no permitido.",
            413: "El archivo es demasiado grande.",
        }
        return jsonify({"error": messages.get(err.code, err.name)}), err.code

    @app.errorhandler(Exception)
    def handle_unexpected(err):
        app.logger.exception("Error inesperado")
        return jsonify({"error": "Ocurrió un error inesperado. Intenta de nuevo."}), 500
