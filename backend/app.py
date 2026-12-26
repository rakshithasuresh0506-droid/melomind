
import os
import sqlite3
import uuid
from datetime import datetime, timezone

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from dotenv import load_dotenv
from google import genai
from google.genai import types


# =========================================================
# MELOMIND CONFIGURATION
# =========================================================

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

load_dotenv(os.path.join(BASE_DIR, ".env"))

app = Flask(__name__)
CORS(app)

API_KEY = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=API_KEY) if API_KEY else None

MODEL_NAME = "gemini-flash-lite-latest"

# SQLite database inside the backend folder
DB_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "melomind_chats.db"
)


# =========================================================
# DATABASE
# =========================================================

def get_db():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    with get_db() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS chat_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                chat_id TEXT NOT NULL,
                role TEXT NOT NULL,
                message TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_chat_id
            ON chat_messages(chat_id)
        """)


def valid_chat_id(chat_id):
    if not isinstance(chat_id, str):
        return False

    try:
        uuid.UUID(chat_id)
        return True
    except (ValueError, TypeError, AttributeError):
        return False


def save_message(chat_id, role, message):
    with get_db() as connection:
        connection.execute("""
            INSERT INTO chat_messages
            (chat_id, role, message, created_at)
            VALUES (?, ?, ?, ?)
        """, (
            chat_id,
            role,
            message,
            datetime.now(timezone.utc).isoformat()
        ))


def get_saved_messages(chat_id, limit=None):
    with get_db() as connection:
        if limit:
            rows = connection.execute("""
                SELECT role, message, created_at
                FROM chat_messages
                WHERE chat_id = ?
                ORDER BY id DESC
                LIMIT ?
            """, (chat_id, limit)).fetchall()

            rows = list(reversed(rows))
        else:
            rows = connection.execute("""
                SELECT role, message, created_at
                FROM chat_messages
                WHERE chat_id = ?
                ORDER BY id ASC
            """, (chat_id,)).fetchall()

    return [
        {
            "role": row["role"],
            "text": row["message"],
            "created_at": row["created_at"]
        }
        for row in rows
    ]


initialize_database()


# =========================================================
# PAGE ROUTES
# =========================================================

@app.route("/")
@app.route("/index.html")
def home():
    return send_from_directory(BASE_DIR, "index.html")


@app.route("/chatbot.html")
def chatbot_page():
    return send_from_directory(BASE_DIR, "chatbot.html")


@app.route("/gesture.html")
def gesture_page():
    return send_from_directory(BASE_DIR, "gesture.html")


@app.route("/mood.html")
def mood_page():
    return send_from_directory(BASE_DIR, "mood.html")


@app.route("/wellness.html")
def wellness_page():
    return send_from_directory(BASE_DIR, "wellness.html")


# =========================================================
# STATIC FILES
# =========================================================

@app.route("/<path:filename>")
def project_file(filename):
    return send_from_directory(BASE_DIR, filename)


# =========================================================
# SERVER HEALTH
# =========================================================

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "running",
        "gemini_configured": client is not None,
        "model": MODEL_NAME,
        "chat_storage": "SQLite"
    })


# =========================================================
# LOAD SAVED CHAT HISTORY
# =========================================================

@app.route("/api/history/<chat_id>", methods=["GET"])
def load_chat_history(chat_id):

    if not valid_chat_id(chat_id):
        return jsonify({"error": "Invalid chat ID."}), 400

    messages = get_saved_messages(chat_id)

    return jsonify({
        "chat_id": chat_id,
        "messages": messages
    })


# =========================================================
# CLEAR SAVED CHAT HISTORY
# =========================================================

@app.route("/api/history/<chat_id>", methods=["DELETE"])
def clear_chat_history(chat_id):

    if not valid_chat_id(chat_id):
        return jsonify({"error": "Invalid chat ID."}), 400

    with get_db() as connection:
        connection.execute("""
            DELETE FROM chat_messages
            WHERE chat_id = ?
        """, (chat_id,))

    return jsonify({
        "success": True,
        "message": "Chat history cleared."
    })


# =========================================================
# GEMINI CHAT API + AUTOMATIC SAVING
# =========================================================

@app.route("/api/chat", methods=["POST"])
def chat():

    if client is None:
        return jsonify({
            "error": "Gemini API key is missing. Check melomind/.env."
        }), 500

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Invalid request. Please send JSON."
        }), 400

    message = data.get("message", "")
    chat_id = data.get("chat_id")

    if not isinstance(message, str) or not message.strip():
        return jsonify({
            "error": "Please enter a message."
        }), 400

    if not valid_chat_id(chat_id):
        return jsonify({
            "error": "Invalid chat ID. Please refresh the chatbot."
        }), 400

    message = message.strip()

    # Get previous messages from SQLite
    history = get_saved_messages(chat_id, limit=20)

    contents = []

    for item in history:

        role = item["role"]
        text_content = item["text"]

        if role == "assistant":
            role = "model"

        if role not in ("user", "model"):
            continue

        contents.append(
            types.Content(
                role=role,
                parts=[
                    types.Part.from_text(text=text_content)
                ]
            )
        )

    # Add the new user message
    contents.append(
        types.Content(
            role="user",
            parts=[
                types.Part.from_text(text=message)
            ]
        )
    )

    try:
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=(
                    "You are MeloMind, a friendly and helpful AI "
                    "mental wellness companion. Answer clearly, "
                    "naturally, and respectfully. Keep answers "
                    "easy to understand. Be kind and supportive."
                ),
                temperature=0.7,
                max_output_tokens=2048
            )
        )

        reply = response.text

        if not reply:
            return jsonify({
                "error": "Gemini returned an empty response. Please try again."
            }), 502

        # Save both messages only after Gemini replies successfully
        with get_db() as connection:
            timestamp = datetime.now(timezone.utc).isoformat()

            connection.executemany("""
                INSERT INTO chat_messages
                (chat_id, role, message, created_at)
                VALUES (?, ?, ?, ?)
            """, [
                (chat_id, "user", message, timestamp),
                (chat_id, "assistant", reply, timestamp)
            ])

        return jsonify({
            "reply": reply,
            "response": reply,
            "chat_id": chat_id
        })

    except Exception:
        app.logger.exception("Gemini API request failed")

        return jsonify({
            "error": (
                "MeloMind could not get a response from Gemini. "
                "Please check the server terminal."
            )
        }), 502


# =========================================================
# START SERVER
# =========================================================

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
