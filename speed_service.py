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


def get_speed_from_db():
    cfg = db_config()
    conn = mysql.connector.connect(**cfg)
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT speed FROM servo_settings ORDER BY id DESC LIMIT 1")
        row = cursor.fetchone()
    finally:
        try:
            cursor.close()
        except Exception:
            pass
        conn.close()
    if not row:
        return None
    return row[0]


@app.route("/speed", methods=["GET"])
def get_speed():
    speed = get_speed_from_db()
    if speed is None:
        return jsonify({"speed": None, "message": "No speed rows found"}), 404
    return jsonify({"speed": speed})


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
