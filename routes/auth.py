from flask import Blueprint, request, jsonify, session, render_template, redirect, url_for
from werkzeug.security import generate_password_hash, check_password_hash
from database import get_db_connection

auth_bp = Blueprint('auth', __name__)

# --- LOGIKA LUPA PASSWORD (TAMBAHKAN INI) ---
@auth_bp.route('/forgot_password', methods=['GET', 'POST'])
def forgot_password():
    if request.method == 'POST':
        email = request.form.get('email')
        db = get_db_connection()
        try:
            cursor = db.cursor()
            cursor.execute("SELECT id FROM users WHERE email = %s", (email,))
            user = cursor.fetchone()
            
            if user:
                return render_template('reset_password_simple.html', email=email)
            
            return "<script>alert('Email tidak ditemukan!'); window.history.back();</script>"
        finally:
            db.close()
    return render_template('forgot_password.html')

# --- LOGIKA OTENTIKASI ---
@auth_bp.route('/auth_submit', methods=['POST'])
def auth_submit():
    data = request.json
    mode, email, password, name = data.get('mode'), data.get('email'), data.get('password'), data.get('name')
    db = get_db_connection()
    try:
        cursor = db.cursor()
        if mode == 'register':
            cursor.execute("SELECT id FROM users WHERE email = %s", (email,))
            if cursor.fetchone():
                return jsonify({'success': False, 'message': 'Email sudah terdaftar!'}), 400
            hashed_pw = generate_password_hash(password)
            cursor.execute("INSERT INTO users (name, email, password) VALUES (%s, %s, %s)", (name, email, hashed_pw))
            db.commit()
            return jsonify({'success': True, 'message': 'Registrasi Berhasil!', 'user': {'name': name}}), 200
        elif mode == 'login':
            cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
            user = cursor.fetchone()
            if not user or not check_password_hash(user['password'], password):
                return jsonify({'success': False, 'message': 'Email atau Password salah!'}), 401
            
            session['user_id'] = user['id']
            session['user_name'] = user['name']
            session['role'] = user['role']
            return jsonify({'success': True, 'user': {'uid': user['id'], 'name': user['name']}}), 200
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500
    finally:
        db.close()

@auth_bp.route('/logout')
def handle_logout():
    session.clear()
    return jsonify({'success': True}), 200

@auth_bp.route('/update_password_simple', methods=['POST'])
def update_password_simple():
    email, new_password = request.form.get('email'), request.form.get('password')
    hashed_password = generate_password_hash(new_password)
    db = get_db_connection()
    try:
        cursor = db.cursor()
        cursor.execute("UPDATE users SET password = %s WHERE email = %s", (hashed_password, email))
        db.commit()
        return f"<script>alert('Password berhasil diubah!'); window.location.href='/login';</script>"
    except Exception as e:
        return f"Error: {str(e)}"
    finally:
        db.close()