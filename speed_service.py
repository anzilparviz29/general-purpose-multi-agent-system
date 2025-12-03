import os
import mysql.connector
from flask import Flask, request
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
    If servo_id is None  -> latest speed (highest id)
    If servo_id is given -> speed for that specific id
    """
    cfg = db_config()
    conn = mysql.connector.connect(**cfg)
    try:
        cursor = conn.cursor()

        if servo_id is None:
            # old behaviour: last row
            cursor.execute(
                "SELECT speed FROM servo_settings ORDER BY id DESC LIMIT 1"
            )
        else:
            # NEW: specific row by id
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
def get_speed():
    # read ?id=1 from query string
    servo_id = request.args.get("id", default=None, type=int)

    speed = get_speed_from_db(servo_id)

    if speed is None:
        # simple text so ESP32 .toInt() doesn’t crash
        return "0", 404

    # return plain text: "32" or "120"
    return str(speed), 200


@app.route("/health", methods=["GET"])
def health():
    try:
        _ = get_speed_from_db()
        return {"status": "ok"}
    except Exception as exc:
        return {"status": "error", "detail": str(exc)}, 500


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("SPEED_API_PORT", "5019")))
