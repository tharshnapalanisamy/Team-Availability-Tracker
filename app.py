from flask import Flask, render_template, request, jsonify
import sqlite3
from datetime import datetime

app = Flask(__name__)

DATABASE = "database.db"


# Database connection
def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


# Create database and table
def init_db():
    conn = get_db()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS team_members (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            role TEXT NOT NULL,
            available INTEGER DEFAULT 1,
            updated_at TEXT
        )
    """)

    count = conn.execute(
        "SELECT COUNT(*) FROM team_members"
    ).fetchone()[0]

    if count == 0:
        members = [
            ("Arun Kumar", "arun@gmail.com", "Frontend Developer", 1),
            ("Priya S", "priya@gmail.com", "Python Developer", 1),
            ("Rahul M", "rahul@gmail.com", "UI/UX Designer", 0),
            ("Divya R", "divya@gmail.com", "AI Engineer", 1),
            ("Karthik S", "karthik@gmail.com", "Backend Developer", 0),
            ("Sneha P", "sneha@gmail.com", "Data Analyst", 1)
        ]

        for member in members:
            conn.execute("""
                INSERT INTO team_members
                (name, email, role, available, updated_at)
                VALUES (?, ?, ?, ?, ?)
            """, (*member, datetime.now().strftime("%Y-%m-%d %H:%M:%S")))

    conn.commit()
    conn.close()


# Dashboard
@app.route("/")
def home():
    return render_template("index.html")


# Get all team members
@app.route("/api/members", methods=["GET"])
def get_members():
    conn = get_db()

    members = conn.execute(
        "SELECT * FROM team_members ORDER BY id DESC"
    ).fetchall()

    total = len(members)
    available = sum(member["available"] for member in members)
    unavailable = total - available

    result = {
        "members": [dict(member) for member in members],
        "total": total,
        "available": available,
        "unavailable": unavailable
    }

    conn.close()
    return jsonify(result)


# Add a team member
@app.route("/api/members", methods=["POST"])
def add_member():
    data = request.get_json()

    name = data.get("name", "").strip()
    email = data.get("email", "").strip()
    role = data.get("role", "").strip()

    if not name or not email or not role:
        return jsonify({"error": "All fields are required"}), 400

    conn = get_db()

    conn.execute("""
        INSERT INTO team_members
        (name, email, role, available, updated_at)
        VALUES (?, ?, ?, 1, ?)
    """, (name, email, role,
          datetime.now().strftime("%Y-%m-%d %H:%M:%S")))

    conn.commit()
    conn.close()

    return jsonify({"message": "Member added successfully"})


# Update availability
@app.route("/api/members/<int:member_id>", methods=["PUT"])
def update_availability(member_id):
    data = request.get_json()
    available = data.get("available")

    if available not in [True, False, 0, 1]:
        return jsonify({"error": "Invalid availability"}), 400

    conn = get_db()

    cursor = conn.execute("""
        UPDATE team_members
        SET available = ?, updated_at = ?
        WHERE id = ?
    """, (
        int(available),
        datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        member_id
    ))

    conn.commit()
    conn.close()

    if cursor.rowcount == 0:
        return jsonify({"error": "Member not found"}), 404

    return jsonify({"message": "Availability updated successfully"})


# Delete a member
@app.route("/api/members/<int:member_id>", methods=["DELETE"])
def delete_member(member_id):
    conn = get_db()

    cursor = conn.execute(
        "DELETE FROM team_members WHERE id = ?",
        (member_id,)
    )

    conn.commit()
    conn.close()

    if cursor.rowcount == 0:
        return jsonify({"error": "Member not found"}), 404

    return jsonify({"message": "Member deleted successfully"})


if __name__ == "__main__":
    init_db()
    app.run(debug=True)