from flask import Flask, render_template, request, session, redirect, url_for
from database import get_db_connection
from datetime import datetime
import random, string, json

# Import Blueprint
from routes.auth import auth_bp
from routes.products import products_bp
from routes.admin import admin_bp

app = Flask(__name__)
app.config['SECRET_KEY'] = 'kunci-rahasia-memory-line'

# Registrasi Blueprint
app.register_blueprint(auth_bp)
app.register_blueprint(products_bp)
app.register_blueprint(admin_bp)

def render_page(template_name, page_id):
    reviews = []
    if template_name == 'home.html':
        db = get_db_connection()
        cursor = db.cursor()
        cursor.execute("SELECT user_name, rating, message, created_at FROM reviews ORDER BY created_at DESC")
        reviews = cursor.fetchall()
        db.close()
    return render_template(template_name, current_page=page_id, is_logged_in='user_id' in session, user_name=session.get('user_name'), reviews=reviews)

def generate_resi():
    date_str = datetime.now().strftime("%Y%m%d")
    rand = ''.join(random.choices(string.ascii_uppercase + string.digits, k=4))
    return f"ML-{date_str}-{rand}"

# Routes Halaman Utama
@app.route('/')
def home(): return render_page('home.html', 'home')

@app.route('/login')
def login_page(): return render_page('login.html', 'login')

@app.route('/register')
def register_page(): return render_page('register.html', 'register')

@app.route('/photostrip')
def photostrip(): return render_page('photostrip.html', 'photostrip')

@app.route('/keychain')
def keychain(): return render_page('keychain.html', 'keychain')

@app.route('/scrapbook')
def scrapbook(): return render_page('scrapbook.html', 'scrapbook')

@app.route('/memoriesbook')
def memoriesbook(): return render_page('memoriesbook.html', 'memoriesbook')

@app.route('/products')
def products(): return redirect(url_for('home') + '#products')

@app.context_processor
def inject_user():
    return dict(
        is_logged_in='user_id' in session,
        user_name=session.get('user_name')
    )

@app.route('/riwayat')
def riwayat_pesanan():
    if 'user_id' not in session: return redirect(url_for('auth.login_page'))
    db = get_db_connection()
    cursor = db.cursor()
    cursor.execute("SELECT * FROM orders WHERE user_id = %s ORDER BY created_at DESC", (session['user_id'],))
    user_orders = cursor.fetchall()
    for order in user_orders:
        if order['customer_details']:
            cust_data = json.loads(order['customer_details'])
            order['customer_name'], order['city'], order['address'] = cust_data.get('name'), cust_data.get('city'), cust_data.get('address')
    db.close()
    return render_template('riwayat.html', orders=user_orders, is_logged_in=True, user_name=session['user_name'], current_page='riwayat')

if __name__ == '__main__':
    app.run(debug=True)