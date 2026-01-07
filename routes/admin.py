from flask import Blueprint, render_template, request, jsonify, session, redirect, url_for
from database import get_db_connection

admin_bp = Blueprint('admin', __name__)

@admin_bp.route('/admin/dashboard')
def admin_dashboard():
    if session.get('role') != 'admin':
        return redirect(url_for('home'))
    db = get_db_connection()
    try:
        cursor = db.cursor()
        cursor.execute("SELECT orders.*, users.name as customer_name FROM orders JOIN users ON orders.user_id = users.id ORDER BY created_at DESC")
        all_orders = cursor.fetchall()
        cursor.execute("SELECT type_shape, stock_count FROM keychain_stock")
        stocks = cursor.fetchall()
        cursor.execute("SELECT product_name, SUM(quantity) as total_sold FROM orders GROUP BY product_name ORDER BY total_sold DESC")
        stats = cursor.fetchall()
        return render_template('admin_orders.html', orders=all_orders, stocks=stocks, stats=stats, user_name=session.get('user_name'), is_logged_in=True, current_page='admin')
    finally:
        db.close()

@admin_bp.route('/api/admin/update_order', methods=['POST'])
def update_order_api():
    if session.get('role') != 'admin': return jsonify({'success': False}), 403
    data = request.json
    db = get_db_connection()
    try:
        cursor = db.cursor()
        cursor.execute("SELECT status, paper_type, quantity, product_name FROM orders WHERE id = %s", (data.get('order_id'),))
        order = cursor.fetchone()
        
        # Logika pengurangan stok (tetap sesuai kode asli Anda)
        if order['status'] == 'Menunggu Konfirmasi' and data.get('status') == 'Diproses':
            if "keychain" in str(order['product_name']).lower():
                raw_text = str(order['paper_type']).lower()
                list_bentuk = ["rectangle", "rectangular", "square(m)", "square(l)", "pointed", "flat arc", "octagonal", "sunflower"]
                target_shape = next((b for b in list_bentuk if b in raw_text), None)
                if target_shape:
                    cursor.execute("UPDATE keychain_stock SET stock_count = stock_count - %s WHERE type_shape = %s AND stock_count >= %s", (order['quantity'], target_shape, order['quantity']))

        cursor.execute("UPDATE orders SET status = %s, resi_number = %s WHERE id = %s", (data.get('status'), data.get('resi_number'), data.get('order_id')))
        db.commit()
        return jsonify({'success': True})
    finally:
        db.close()

@admin_bp.route('/api/admin/update-stock', methods=['POST'])
def update_stock_api():
    if session.get('role') != 'admin': return jsonify({'success': False}), 403
    data = request.json
    db = get_db_connection()
    try:
        cursor = db.cursor()
        cursor.execute("UPDATE keychain_stock SET stock_count = %s WHERE type_shape = %s", (data.get('count'), data.get('type')))
        db.commit()
        return jsonify({'success': True})
    finally:
        db.close()