import os
import mysql.connector
from flask import Flask, jsonify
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


def get_speed_from_db(servo_id=None):
    """
    If servo_id is given -> return speed for that id.
    If servo_id is None  -> return latest speed (highest id).
    """
    cfg = db_config()
    conn = mysql.connector.connect(**cfg)
    try:
        cursor = conn.cursor()

        if servo_id is None:
            # old behaviour: latest row
            query = "SELECT id, speed FROM servo_settings ORDER BY id DESC LIMIT 1"
            params = ()
        else:
            # new behaviour: specific id
            query = "SELECT id, speed FROM servo_settings WHERE id = %s LIMIT 1"
            params = (servo_id,)

        cursor.execute(query, params)
        row = cursor.fetchone()
    finally:
        try:
            cursor.close()
        except Exception:
            pass
        conn.close()

    if not row:
        return None

    # row[0] = id, row[1] = speed
    return {"id": row[0], "speed": row[1]}


@app.route("/speed", methods=["GET"])
def get_latest_speed():
    """Return the latest speed (highest id), same as old behaviour."""
    data = get_speed_from_db()
    if data is None:
        return jsonify({"speed": None, "message": "No speed rows found"}), 404
    return jsonify(data)


@app.route("/speed/<int:servo_id>", methods=["GET"])
def get_speed_for_servo(servo_id):
    """Return speed for a specific servo id (1, 2, ...)."""
    data = get_speed_from_db(servo_id)
    if data is None:
        return jsonify(
            {"speed": None, "id": servo_id, "message": "No row for this id"}
        ), 404
    return jsonify(data)


@app.route("/health", methods=["GET"])
def health():
    try:
        _ = get_speed_from_db()
        return jsonify({"status": "ok"})
    except Exception as exc:
        return jsonify({"status": "error", "detail": str(exc)}), 500


if __name__ == "__main__":
    # Default to 5019 to avoid clashing with the Next.js frontend on 5018.
    app.run(host="0.0.0.0", port=int(os.getenv("SPEED_API_PORT", "5019")))
