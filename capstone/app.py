from flask import Flask, render_template, request, jsonify, redirect, url_for, session
import pyodbc
import bcrypt
import logging
import os
from datetime import datetime

app = Flask(__name__)
app.secret_key = "supersecretkey"

# Cấu hình logging
# Tạo thư mục logs nếu chưa tồn tại
log_dir = "logs"
if not os.path.exists(log_dir):
    os.makedirs(log_dir)

# Tạo logger và thiết lập handler để ghi vào file
log_file = os.path.join(log_dir, "app.log")
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[
        logging.FileHandler(log_file, encoding="utf-8"),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# Thay thế thông tin kết nối bên dưới với thông tin SQL Server của bạn
conn_str = (
    "DRIVER={ODBC Driver 17 for SQL Server};"
    "SERVER=BINHCA;"
    "DATABASE=MyApp;"
    "Trusted_Connection=yes;"
)

def get_db_connection():
    return pyodbc.connect(conn_str)

@app.route("/")
def index():
    return render_template("auth.html")

# --- Đăng ký ---
@app.route("/register", methods=["POST"])
def register():
    data = request.json
    fullname = data.get("fullname")
    email = data.get("email")
    password = data.get("password")
    confirm = data.get("confirm")
    
    if password != confirm:
        logger.warning(f"Đăng ký thất bại cho email {email}: Mật khẩu không khớp.")
        return jsonify({"success": False, "message": "Mật khẩu không khớp."})

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("SELECT email FROM Users WHERE email=?", (email,))
        if cursor.fetchone():
            logger.warning(f"Đăng ký thất bại: Email {email} đã được sử dụng.")
            return jsonify({"success": False, "message": "Email đã được sử dụng."})

        hashed_password = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

        cursor.execute(
            "INSERT INTO Users (fullname, email, password, role) VALUES (?, ?, ?, ?)",
            (fullname, email, hashed_password, "user")
        )
        conn.commit()
        logger.info(f"Đăng ký thành công cho email: {email}")
        return jsonify({"success": True, "message": "Đăng ký thành công!"})
    except Exception as e:
        logger.error(f"Lỗi khi đăng ký tài khoản {email}: {str(e)}")
        return jsonify({"success": False, "message": f"Lỗi: {str(e)}"})
    finally:
        conn.close()

# --- Đăng nhập ---
@app.route("/login", methods=["POST"])
def login():
    data = request.json
    email = data.get("email")
    password = data.get("password")

    conn = get_db_connection()
    cursor = conn.cursor()

    try:
        cursor.execute("SELECT id, fullname, password, role FROM Users WHERE email=?", (email,))
        user_record = cursor.fetchone()

        if user_record and bcrypt.checkpw(password.encode("utf-8"), user_record.password.encode("utf-8")):
            session["user_id"] = user_record.id
            session["fullname"] = user_record.fullname
            session["role"] = user_record.role
            
            logger.info(f"Đăng nhập thành công: {email} (Vai trò: {user_record.role})")
            if user_record.role == "admin":
                return jsonify({"success": True, "redirect_url": url_for("admin_panel")})
            else:
                return jsonify({"success": True, "redirect_url": url_for("user_home")})
        else:
            logger.warning(f"Đăng nhập thất bại: Sai email hoặc mật khẩu cho email {email}")
            return jsonify({"success": False, "message": "Sai email hoặc mật khẩu."})
    except Exception as e:
        logger.error(f"Lỗi khi đăng nhập tài khoản {email}: {str(e)}")
        return jsonify({"success": False, "message": f"Lỗi: {str(e)}"}), 500
    finally:
        conn.close()

# --- Các trang sau khi đăng nhập ---
@app.route("/user_home")
def user_home():
    if "user_id" not in session:
        return redirect(url_for("index"))
    return render_template("user_home.html", fullname=session.get("fullname"))

@app.route("/admin_panel")
def admin_panel():
    if "user_id" not in session or session.get("role") != "admin":
        return redirect(url_for("index"))
    return render_template("admin_panel.html")

@app.route("/logout")
def logout():
    user_id = session.get("user_id")
    email = session.get("email")
    if user_id:
        logger.info(f"Người dùng {email} (ID: {user_id}) đã đăng xuất.")
    session.clear()
    return redirect(url_for("index"))
    
# API lấy danh sách người dùng
@app.route("/api/users", methods=["GET"])
def get_users():
    if session.get("role") != "admin":
        return jsonify({"success": False, "message": "Bạn không có quyền truy cập."}), 403

    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT id, fullname, email, role FROM Users WHERE role != 'admin'")
        users = [{"id": row.id, "fullname": row.fullname, "email": row.email, "role": row.role} for row in cursor.fetchall()]
        logger.info(f"Admin {session.get('fullname')} đã xem danh sách người dùng.")
        return jsonify(users)
    except Exception as e:
        logger.error(f"Admin {session.get('fullname')} lỗi khi xem danh sách người dùng: {str(e)}")
        return jsonify({"success": False, "message": f"Lỗi: {str(e)}"}), 500
    finally:
        conn.close()

# API thêm người dùng mới
@app.route("/api/users", methods=["POST"])
def add_user():
    if session.get("role") != "admin":
        return jsonify({"success": False, "message": "Bạn không có quyền truy cập."}), 403

    data = request.json
    fullname = data.get("fullname")
    email = data.get("email")
    password = data.get("password")
    role = data.get("role")

    if not all([fullname, email, password, role]):
        return jsonify({"success": False, "message": "Vui lòng điền đầy đủ thông tin."}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT email FROM Users WHERE email=?", (email,))
        if cursor.fetchone():
            return jsonify({"success": False, "message": "Email đã được sử dụng."}), 400

        hashed_password = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
        cursor.execute(
            "INSERT INTO Users (fullname, email, password, role) VALUES (?, ?, ?, ?)",
            (fullname, email, hashed_password, role)
        )
        conn.commit()
        logger.info(f"Admin {session.get('fullname')} đã thêm người dùng mới: {email} (Vai trò: {role})")
        return jsonify({"success": True, "message": "Thêm người dùng thành công."})
    except Exception as e:
        logger.error(f"Admin {session.get('fullname')} lỗi khi thêm người dùng {email}: {str(e)}")
        return jsonify({"success": False, "message": f"Lỗi: {str(e)}"}), 500
    finally:
        conn.close()

# API lấy thông tin người dùng theo ID
@app.route("/api/users/<int:user_id>", methods=["GET"])
def get_user_by_id(user_id):
    if session.get("role") != "admin":
        return jsonify({"success": False, "message": "Bạn không có quyền truy cập."}), 403

    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT id, fullname, email, role FROM Users WHERE id=?", (user_id,))
        user = cursor.fetchone()
        if user:
            logger.info(f"Admin {session.get('fullname')} đã xem thông tin người dùng ID: {user_id}")
            return jsonify({"id": user.id, "fullname": user.fullname, "email": user.email, "role": user.role})
        else:
            return jsonify({"success": False, "message": "Không tìm thấy người dùng."}), 404
    except Exception as e:
        logger.error(f"Admin {session.get('fullname')} lỗi khi xem thông tin người dùng ID {user_id}: {str(e)}")
        return jsonify({"success": False, "message": f"Lỗi: {str(e)}"}), 500
    finally:
        conn.close()

# API cập nhật người dùng
@app.route("/api/users/<int:user_id>", methods=["PUT"])
def update_user(user_id):
    if session.get("role") != "admin":
        return jsonify({"success": False, "message": "Bạn không có quyền truy cập."}), 403

    data = request.json
    fullname = data.get("fullname")
    email = data.get("email")
    role = data.get("role")

    if not all([fullname, email, role]):
        return jsonify({"success": False, "message": "Vui lòng điền đầy đủ thông tin."}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "UPDATE Users SET fullname=?, email=?, role=? WHERE id=?",
            (fullname, email, role, user_id)
        )
        conn.commit()
        if cursor.rowcount > 0:
            logger.info(f"Admin {session.get('fullname')} đã cập nhật người dùng ID: {user_id}")
            return jsonify({"success": True, "message": "Cập nhật người dùng thành công."})
        else:
            return jsonify({"success": False, "message": "Không tìm thấy người dùng."}), 404
    except Exception as e:
        logger.error(f"Admin {session.get('fullname')} lỗi khi cập nhật người dùng ID {user_id}: {str(e)}")
        return jsonify({"success": False, "message": f"Lỗi: {str(e)}"}), 500
    finally:
        conn.close()

# API xóa người dùng
@app.route("/api/users/<int:user_id>", methods=["DELETE"])
def delete_user(user_id):
    if session.get("role") != "admin":
        return jsonify({"success": False, "message": "Bạn không có quyền truy cập."}), 403

    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("DELETE FROM Users WHERE id=?", (user_id,))
        conn.commit()
        if cursor.rowcount > 0:
            logger.info(f"Admin {session.get('fullname')} đã xóa người dùng ID: {user_id}")
            return jsonify({"success": True, "message": "Xóa người dùng thành công."})
        else:
            return jsonify({"success": False, "message": "Không tìm thấy người dùng."}), 404
    except Exception as e:
        logger.error(f"Admin {session.get('fullname')} lỗi khi xóa người dùng ID {user_id}: {str(e)}")
        return jsonify({"success": False, "message": f"Lỗi: {str(e)}"}), 500
    finally:
        conn.close()

if __name__ == "__main__":
    app.run(debug=True)