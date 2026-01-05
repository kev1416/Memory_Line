from flask import Flask, render_template, request, jsonify, redirect, url_for, session
import pymysql
from werkzeug.security import generate_password_hash, check_password_hash
import json # Diperlukan untuk memproses detail pesanan

import random
import string
from datetime import datetime
from flask_mail import Mail, Message
from itsdangerous import URLSafeTimedSerializer

app = Flask(__name__)
# Pastikan SECRET_KEY tetap ada untuk mendukung fitur Session
app.config['SECRET_KEY'] = 'kunci-rahasia-memory-line'
app.config['MAIL_SERVER'] = 'smtp.gmail.com'
app.config['MAIL_PORT'] = 587
app.config['MAIL_USE_TLS'] = True
app.config['MAIL_USERNAME'] = 'email-anda@gmail.com'
app.config['MAIL_PASSWORD'] = 'password-aplikasi-anda' # Bukan password email biasa

mail = Mail(app)
s = URLSafeTimedSerializer(app.config['SECRET_KEY'])

# Konfigurasi Database MySQL XAMPP
def get_db_connection():
    return pymysql.connect(
        host='localhost',
        user='root',       # Default user XAMPP
        password='',       # Default password XAMPP kosong
        database='memorylinedb',
        cursorclass=pymysql.cursors.DictCursor
    )

# Fungsi Helper Rendering untuk menyuntikkan status login ke setiap halaman
def render_page(template_name, page_id):
    # Mengambil data review untuk ditampilkan di halaman home jika diperlukan
    reviews = []
    if template_name == 'home.html':
        db = get_db_connection()
        try:
            cursor = db.cursor()
            cursor.execute("SELECT user_name, rating, message, created_at FROM reviews ORDER BY created_at DESC")
            reviews = cursor.fetchall()
        except Exception as e:
            print(f"Error fetching reviews: {e}")
        finally:
            db.close()

    context = {
        'current_page': page_id,
        'is_logged_in': 'user_id' in session,
        'user_name': session.get('user_name'),
        'reviews': reviews # Menyertakan data review ke template
    }
    return render_template(template_name, **context)

def generate_resi():
    # Format: ML-20251220-XXXX (TahunBulanTanggal-Random)
    date_str = datetime.now().strftime("%Y%m%d")
    rand = ''.join(random.choices(string.ascii_uppercase + string.digits, k=4))
    return f"ML-{date_str}-{rand}"

# --- ROUTES HALAMAN UTAMA ---

@app.route('/')
def home():
    return render_page('home.html', 'home')

@app.route('/login')
def login_page():
    return render_page('login.html', 'login')

@app.route('/register')
def register_page():
    return render_page('register.html', 'register')

@app.route('/photostrip')
def photostrip():
    return render_page('photostrip.html', 'photostrip')

@app.route('/keychain')
def keychain():
    return render_page('keychain.html', 'keychain')

@app.route('/scrapbook')
def scrapbook():
    return render_page('scrapbook.html', 'scrapbook')

@app.route('/memoriesbook')
def memoriesbook():
    return render_page('memoriesbook.html', 'memoriesbook')

# Route produk untuk menangani url_for('products') di home.html
@app.route('/products')
def products():
    return redirect(url_for('home') + '#products')

# --- LOGIKA OTENTIKASI (LOGIN & REGISTER) ---

@app.route('/auth_submit', methods=['POST'])
def auth_submit():
    data = request.json
    mode = data.get('mode')
    email = data.get('email')
    password = data.get('password')
    name = data.get('name')

    db = get_db_connection()
    cursor = db.cursor()

    try:
        if mode == 'register':
            # 1. Cek apakah email sudah ada
            cursor.execute("SELECT id FROM users WHERE email = %s", (email,))
            if cursor.fetchone():
                return jsonify({'success': False, 'message': 'Email sudah terdaftar!'}), 400
            
            # 2. Simpan user baru
            hashed_pw = generate_password_hash(password)
            cursor.execute("INSERT INTO users (name, email, password) VALUES (%s, %s, %s)", 
                           (name, email, hashed_pw))
            db.commit()
            
            # 3. Kirim respons sukses (PENTING: Harus ada 'user' agar JS tidak error)
            return jsonify({
                'success': True, 
                'message': 'Registrasi Berhasil!',
                'user': {'name': name}
            }), 200

        elif mode == 'login':
            cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
            user = cursor.fetchone()
            
            if not user or not check_password_hash(user['password'], password):
                return jsonify({'success': False, 'message': 'Email atau Password salah!'}), 401
            
            # Simpan data ke Session Flask
            # Di dalam app.py pada bagian login sukses:
        session['user_id'] = user['id']
        session['user_name'] = user['name']
        session['role'] = user['role'] # Simpan role ke session

        return jsonify({
                'success': True, 
                'user': {'uid': user['id'], 'name': user['name']}
            }), 200

    except Exception as e:
        print(f"Error: {str(e)}")
        return jsonify({'success': False, 'message': 'Terjadi kesalahan server.'}), 500
    finally:
        db.close()

# Route untuk Halaman Admin
@app.route('/admin/dashboard')
def admin_dashboard():
    if session.get('role') != 'admin':
        return redirect(url_for('home'))
        
    db = get_db_connection()
    try:
        cursor = db.cursor()
        
        # 1. Ambil Semua Pesanan
        cursor.execute("""
            SELECT orders.*, users.name as customer_name 
            FROM orders 
            JOIN users ON orders.user_id = users.id 
            ORDER BY created_at DESC
        """)
        all_orders = cursor.fetchall()

        # 2. Ambil Data Stok (WAJIB agar Tab Stok Terisi)
        cursor.execute("SELECT type_shape, stock_count FROM keychain_stock")
        stocks = cursor.fetchall()

        # 3. Hitung Statistik Produk (WAJIB agar Tab Statistik Terisi)
        cursor.execute("""
            SELECT product_name, SUM(quantity) as total_sold 
            FROM orders 
            GROUP BY product_name 
            ORDER BY total_sold DESC
        """)
        stats = cursor.fetchall()

        return render_template('admin_orders.html', 
                               orders=all_orders, 
                               stocks=stocks, 
                               stats=stats,
                               user_name=session.get('user_name'), 
                               is_logged_in=True,                 
                               current_page='admin')
    finally:
        db.close()

# API untuk update status dan resi oleh Admin
@app.route('/api/admin/update_order', methods=['POST'])
def update_order_api():
    if session.get('role') != 'admin':
        return jsonify({'success': False, 'message': 'Akses ditolak.'}), 403
    
    data = request.json
    order_id = data.get('order_id')
    new_status = data.get('status')
    resi_number = data.get('resi_number')
    
    db = get_db_connection()
    try:
        cursor = db.cursor()
        
        # 1. Ambil info pesanan lama
        cursor.execute("SELECT status, paper_type, quantity, product_name FROM orders WHERE id = %s", (order_id,))
        order = cursor.fetchone()
        
        if not order:
            return jsonify({'success': False, 'message': 'Pesanan tidak ditemukan.'}), 404

        # 2. LOGIKA PENGURANGAN STOK OTOMATIS
        if order['status'] == 'Menunggu Konfirmasi' and new_status == 'Diproses':
            if "keychain" in str(order['product_name']).lower():
                # Ambil teks tipe dari pesanan (misal: "Acrylic (pointed)")
                raw_text = str(order['paper_type']).lower()
                
                # Daftar nama bentuk sesuai kolom type_shape di DB Anda
                list_bentuk = ["rectangle", "rectangular", "square(m)", "square(l)", "pointed", "flat arc", "octagonal", "sunflower"]
                
                target_shape = None
                for bentuk in list_bentuk:
                    if bentuk in raw_text:
                        target_shape = bentuk
                        break
                
                # JIKA TETAP TIDAK KETEMU (Pencegahan error string kosong)
                if not target_shape:
                    return jsonify({'success': False, 'message': f'Gagal: Tipe tidak terdeteksi dari "{raw_text}"'}), 400

                # Update tabel keychain_stock
                cursor.execute("""
                    UPDATE keychain_stock 
                    SET stock_count = stock_count - %s 
                    WHERE type_shape = %s AND stock_count >= %s
                """, (order['quantity'], target_shape, order['quantity']))
                
                if cursor.rowcount == 0:
                    return jsonify({
                        'success': False, 
                        'message': f'Gagal! Stok untuk tipe "{target_shape}" tidak cukup atau tidak ditemukan!'
                    }), 400

        # 3. Update status pesanan
        cursor.execute("UPDATE orders SET status = %s, resi_number = %s WHERE id = %s", 
                       (new_status, resi_number, order_id))
        
        db.commit()
        return jsonify({'success': True})
        
    except Exception as e:
        db.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500
    finally:
        db.close()

@app.route('/logout')
def handle_logout():
    session.clear()
    return jsonify({'success': True}), 200

# --- LOGIKA PESANAN ---

# Route untuk menyimpan pesanan
@app.route('/api/order', methods=['POST'])
def submit_order():
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Harus login.'}), 401
    
    data = request.json
    db = get_db_connection()
    try:
        cursor = db.cursor()
        
        # --- DEKLARASI VARIABEL GAMBAR (WAJIB) ---
        # Ambil data 'img_path' yang dikirim dari JavaScript
        img_visual = data.get('img_path', '') 

        auto_resi = generate_resi() 

        # Pastikan urutan query MySQL sesuai (img_path di kolom ke-3)
        query = """INSERT INTO orders (user_id, product_name, img_path, paper_type, quantity, order_method, 
                   shipping_service, total_price, customer_details, details, status, resi_number) 
                   VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'Menunggu Konfirmasi', %s)"""
        
        values = (
            session['user_id'], 
            data.get('product'), 
            img_visual, # Variabel ini sekarang terdefinisi
            data.get('paper_type', 'N/A'),
            data.get('quantity'), 
            data.get('method'), 
            data.get('shipping'), 
            data.get('total_price'), 
            json.dumps(data.get('customer')), 
            json.dumps(data.get('details')), 
            auto_resi
        )
        
        cursor.execute(query, values)
        db.commit()
        return jsonify({'success': True, 'order_id': cursor.lastrowid})
    except Exception as e:
        print(f"DATABASE ERROR: {str(e)}")
        return jsonify({'success': False, 'message': str(e)}), 500
    finally:
        db.close()

# Route untuk halaman tracking user (Dashboard)
@app.route('/riwayat')
def riwayat_pesanan():
    if 'user_id' not in session:
        return redirect(url_for('login_page'))
    
    db = get_db_connection()
    try:
        cursor = db.cursor()
        # Mengambil riwayat pesanan milik user
        cursor.execute("SELECT * FROM orders WHERE user_id = %s ORDER BY created_at DESC", (session['user_id'],))
        user_orders = cursor.fetchall()
        
        # --- KUNCI PERBAIKAN: Parsing JSON Data Pelanggan ---
        for order in user_orders:
            if order['customer_details']:
                # Bongkar string JSON menjadi objek Python agar bisa diakses di HTML
                cust_data = json.loads(order['customer_details'])
                order['customer_name'] = cust_data.get('name', 'N/A')
                order['city'] = cust_data.get('city', 'N/A')
                order['address'] = cust_data.get('address', 'N/A')
        
        return render_template('riwayat.html', 
                               orders=user_orders, 
                               is_logged_in=True, 
                               user_name=session['user_name'],
                               current_page='riwayat')
    except Exception as e:
        print(f"Error pada Riwayat: {e}")
        return "Terjadi kesalahan sistem saat memuat riwayat", 500
    finally:
        db.close()

# --- LOGIKA REVIEW (BARU) ---

@app.route('/api/review', methods=['POST'])
def submit_review():
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Harus login untuk memberikan ulasan.'}), 401
    
    data = request.json
    rating = data.get('rating')
    message = data.get('message')
    
    if not rating or not message:
        return jsonify({'success': False, 'message': 'Rating dan pesan wajib diisi.'}), 400

    db = get_db_connection()
    try:
        cursor = db.cursor()
        cursor.execute("INSERT INTO reviews (user_id, user_name, rating, message) VALUES (%s, %s, %s, %s)",
                       (session['user_id'], session['user_name'], rating, message))
        db.commit()
        return jsonify({'success': True, 'message': 'Ulasan berhasil dikirim!'}), 200
    except Exception as e:
        print(f"Review Error: {str(e)}")
        return jsonify({'success': False, 'message': 'Gagal menyimpan ulasan.'}), 500
    finally:
        db.close()

@app.route('/api/keychain-stock')
def get_kc_stock():
    db = get_db_connection()
    try:
        cursor = db.cursor()
        # Mengambil data stok untuk dikirim ke halaman user
        cursor.execute("SELECT type_shape, stock_count FROM keychain_stock")
        stocks = cursor.fetchall()
        return jsonify({'success': True, 'stocks': stocks})
    finally:
        db.close()

@app.route('/api/admin/update-stock', methods=['POST'])
def admin_update_stock():
    if session.get('role') != 'admin': 
        return jsonify({'success': False}), 403
    data = request.json
    db = get_db_connection()
    try:
        cursor = db.cursor()
        # Update jumlah stok berdasarkan tipe bentuk akrilik
        cursor.execute("UPDATE keychain_stock SET stock_count = %s WHERE type_shape = %s", 
                       (data['count'], data['type']))
        db.commit()
        return jsonify({'success': True})
    finally:
        db.close()

@app.route('/forgot_password', methods=['GET', 'POST'])
def forgot_password():
    if request.method == 'POST':
        email = request.form.get('email')
        db = get_db_connection()
        cursor = db.cursor()
        
        # Cek apakah email ada di database
        cursor.execute("SELECT id FROM users WHERE email = %s", (email,))
        user = cursor.fetchone()
        
        if user:
            # Jika email cocok, langsung lempar ke halaman ganti password 
            # sambil membawa email tersebut sebagai identitas
            return render_template('reset_password_simple.html', email=email)
        
        return "<script>alert('Email tidak ditemukan!'); window.history.back();</script>"
    
    return render_template('forgot_password.html')

@app.route('/update_password_simple', methods=['POST'])
def update_password_simple():
    email = request.form.get('email')
    new_password = request.form.get('password')
    
    # Hash password agar aman
    hashed_password = generate_password_hash(new_password)
    
    db = get_db_connection()
    try:
        cursor = db.cursor()
        cursor.execute("UPDATE users SET password = %s WHERE email = %s", (hashed_password, email))
        db.commit()
        return "<script>alert('Password berhasil diubah!'); window.location.href='/login';</script>"
    except Exception as e:
        return f"Error: {str(e)}"
    finally:
        db.close()

if __name__ == '__main__':
    # Menjalankan aplikasi dalam mode debug
    app.run(debug=True)