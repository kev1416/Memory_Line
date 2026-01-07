from flask import Blueprint, request, jsonify, session, json, render_template, redirect, url_for
from database import get_db_connection

products_bp = Blueprint('products', __name__)

@products_bp.route('/api/order', methods=['POST'])
def submit_order():
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Harus login.'}), 401
    from app import generate_resi
    data = request.json
    db = get_db_connection()
    try:
        cursor = db.cursor()
        values = (
            session['user_id'], data.get('product'), data.get('img_path', ''),
            data.get('paper_type', 'N/A'), data.get('quantity'), data.get('method'),
            data.get('shipping'), data.get('total_price'),
            json.dumps(data.get('customer')), json.dumps(data.get('details')), 
            generate_resi()
        )
        query = """INSERT INTO orders (user_id, product_name, img_path, paper_type, quantity, order_method, 
                   shipping_service, total_price, customer_details, details, status, resi_number) 
                   VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'Menunggu Konfirmasi', %s)"""
        cursor.execute(query, values)
        db.commit()
        return jsonify({'success': True, 'order_id': cursor.lastrowid})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500
    finally:
        db.close()

@products_bp.route('/api/review', methods=['POST'])
def submit_review():
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Harus login.'}), 401
    data = request.json
    db = get_db_connection()
    try:
        cursor = db.cursor()
        cursor.execute("INSERT INTO reviews (user_id, user_name, rating, message) VALUES (%s, %s, %s, %s)",
                       (session['user_id'], session['user_name'], data.get('rating'), data.get('message')))
        db.commit()
        return jsonify({'success': True, 'message': 'Ulasan berhasil dikirim!'}), 200
    finally:
        db.close()

@products_bp.route('/api/keychain-stock')
def get_kc_stock():
    db = get_db_connection()
    try:
        cursor = db.cursor()
        cursor.execute("SELECT type_shape, stock_count FROM keychain_stock")
        return jsonify({'success': True, 'stocks': cursor.fetchall()})
    finally:
        db.close()