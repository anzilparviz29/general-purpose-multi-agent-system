import os
import mysql.connector
from flask import Flask, request, jsonify
from dotenv import load_dotenv

load_dotenv()
app = Flask(__name__)


def db_config():
    return {
        "host": os.getenv("MYSQL_HOST", "localhost"),
        "user": os.getenv("MYSQL_USER", "root"),
        "password": os.getenv("MYSQL_PASSWORD", "root"),
        "database": os.getenv("MYSQL_DATABASE", "multi"),
        "port": int(os.getenv("MYSQL_PORT", "3306")),
    }


def get_speed_from_db(servo_id: int | None = None) -> int | None:
    cfg = db_config()
    conn = mysql.connector.connect(**cfg)
    try:
        cursor = conn.cursor()

        if servo_id is None:
            # Default to id=1 if not provided to avoid ambiguity
            cursor.execute("SELECT speed FROM servo_settings WHERE id = %s LIMIT 1", (1,))
        else:
            # specific row by id  👈 THIS IS THE IMPORTANT PART
            cursor.execute(
                "SELECT speed FROM servo_settings WHERE id = %s LIMIT 1",
                (servo_id,),
            )

        row = cursor.fetchone()
    finally:
        try:
            cursor.close()
        except Exception:
            pass
        conn.close()

    if not row:
        return None
    return row[0]  # speed column


@app.route("/speed", methods=["GET"])
def speed():
    # /speed?id=1
    servo_id = request.args.get("id", type=int) or 1

    value = get_speed_from_db(servo_id)
    if value is None:
        return jsonify({"speed": None, "id": servo_id, "message": "not found"}), 404

    # keep JSON so your Next.js proxy can still do response.json()
    return jsonify({"speed": value, "id": servo_id}), 200


@app.route("/health", methods=["GET"])
def health():
    try:
        _ = get_speed_from_db()
        return jsonify({"status": "ok"})
    except Exception as exc:
        return jsonify({"status": "error", "detail": str(exc)}), 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("SPEED_API_PORT", "5019")))
