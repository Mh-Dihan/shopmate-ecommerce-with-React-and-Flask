import json
import os
from pathlib import Path
from uuid import uuid4
from datetime import datetime

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from werkzeug.utils import secure_filename

from models import db
from models.order import Order
from models.product import Product, _normalize_image_value
from models.user import User

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')
ORDER_STATUSES = {'pending', 'processing', 'shipped', 'delivered', 'canceled'}
PRODUCT_BADGES = {'New', 'Sale', 'Limited', ''}
ALLOWED_IMAGE_EXTENSIONS = {'jpg', 'jpeg', 'png', 'webp', 'gif'}


def _serialize_tracking_history(order: Order) -> dict:
    history = order.get_tracking_history()
    history.setdefault('pending', order.created_at.isoformat())
    return history


def _allowed_image(filename: str) -> bool:
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_IMAGE_EXTENSIONS


def _require_admin():
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    if not user.is_admin:
        return None, (jsonify({'success': False, 'message': 'Admin access required'}), 403)
    return user, None


@admin_bp.get('/dashboard')
@jwt_required()
def dashboard():
    _, denied = _require_admin()
    if denied:
        return denied

    total_users = User.query.count()
    total_products = Product.query.count()
    total_orders = Order.query.count()
    total_revenue = db.session.query(db.func.coalesce(db.func.sum(Order.total), 0.0)).scalar() or 0.0

    recent_orders = Order.query.order_by(Order.created_at.desc()).limit(5).all()
    recent_users = User.query.order_by(User.created_at.desc()).limit(5).all()
    inventory_alerts = Product.query.filter_by(in_stock=False).order_by(Product.id.desc()).limit(6).all()

    return jsonify({
        'success': True,
        'data': {
            'stats': {
                'users': total_users,
                'products': total_products,
                'orders': total_orders,
                'revenue': round(float(total_revenue), 2),
            },
            'recentOrders': [order.to_dict() for order in recent_orders],
            'recentUsers': [user.to_dict() for user in recent_users],
            'inventoryAlerts': [product.to_dict() for product in inventory_alerts],
        },
    })


@admin_bp.get('/users')
@jwt_required()
def users():
    _, denied = _require_admin()
    if denied:
        return denied

    rows = User.query.order_by(User.created_at.desc()).all()
    return jsonify({'success': True, 'data': [user.to_dict() for user in rows]})


@admin_bp.get('/products')
@jwt_required()
def products():
    _, denied = _require_admin()
    if denied:
        return denied

    rows = Product.query.order_by(Product.id.desc()).all()
    return jsonify({'success': True, 'data': [product.to_dict() for product in rows]})


@admin_bp.post('/products')
@jwt_required()
def create_product():
    _, denied = _require_admin()
    if denied:
        return denied

    data = request.get_json() or {}
    name = (data.get('name') or '').strip()
    category = (data.get('category') or '').strip()
    description = (data.get('description') or '').strip()
    image = (data.get('image') or '').strip()
    badge = (data.get('badge') or '').strip()

    if not all([name, category, description, image]):
        return jsonify({'success': False, 'message': 'Name, category, description, and image are required'}), 400

    try:
        price = max(float(data.get('price', 0)), 0)
    except (TypeError, ValueError):
        return jsonify({'success': False, 'message': 'Invalid price'}), 400

    try:
        original_price_raw = data.get('originalPrice')
        original_price = float(original_price_raw) if original_price_raw not in (None, '') else None
    except (TypeError, ValueError):
        return jsonify({'success': False, 'message': 'Invalid original price'}), 400

    badge_value = badge if badge in PRODUCT_BADGES and badge else None
    tags = data.get('tags') or []
    if isinstance(tags, str):
        tags = [tag.strip() for tag in tags.split(',') if tag.strip()]

    product = Product(
        name=name,
        price=price,
        original_price=original_price,
        category=category,
        description=description,
        image=_normalize_image_value(image),
        rating=float(data.get('rating', 4.5) or 4.5),
        review_count=int(data.get('reviewCount', 0) or 0),
        tags=json.dumps(tags),
        in_stock=bool(data.get('inStock', True)),
        badge=badge_value,
    )
    db.session.add(product)
    db.session.commit()
    return jsonify({'success': True, 'data': product.to_dict()}), 201


@admin_bp.post('/uploads/product-image')
@jwt_required()
def upload_product_image():
    _, denied = _require_admin()
    if denied:
        return denied

    if os.getenv('VERCEL'):
        return jsonify({
            'success': False,
            'message': 'Direct file uploads are disabled on Vercel. Use an external image URL for products.',
        }), 501

    file = request.files.get('image')
    if not file or not file.filename:
        return jsonify({'success': False, 'message': 'Image file is required'}), 400

    if not _allowed_image(file.filename):
        return jsonify({'success': False, 'message': 'Allowed image types: jpg, jpeg, png, webp, gif'}), 400

    original_name = secure_filename(file.filename)
    extension = Path(original_name).suffix.lower()
    filename = f"{uuid4().hex}{extension}"
    product_dir = Path(current_app.config['UPLOAD_FOLDER']) / 'products'
    product_dir.mkdir(parents=True, exist_ok=True)
    file.save(product_dir / filename)

    image_url = f"{request.host_url.rstrip('/')}/uploads/products/{filename}"
    return jsonify({'success': True, 'data': {'url': image_url}})


@admin_bp.patch('/products/<int:product_id>')
@jwt_required()
def update_product(product_id: int):
    _, denied = _require_admin()
    if denied:
        return denied

    product = Product.query.get_or_404(product_id)
    data = request.get_json() or {}

    if 'price' in data:
        product.price = max(float(data['price']), 0)
    if 'originalPrice' in data:
        original_price = data['originalPrice']
        product.original_price = float(original_price) if original_price not in (None, '') else None
    if 'badge' in data:
        product.badge = data['badge'] or None
    if 'image' in data:
        image = (data['image'] or '').strip()
        if image:
            product.image = _normalize_image_value(image)
    if 'inStock' in data:
        product.in_stock = bool(data['inStock'])

    db.session.commit()
    return jsonify({'success': True, 'data': product.to_dict()})


@admin_bp.delete('/products/<int:product_id>')
@jwt_required()
def delete_product(product_id: int):
    _, denied = _require_admin()
    if denied:
        return denied

    product = Product.query.get_or_404(product_id)
    db.session.delete(product)
    db.session.commit()
    return jsonify({'success': True, 'message': 'Product removed'})


@admin_bp.get('/orders')
@jwt_required()
def orders():
    _, denied = _require_admin()
    if denied:
        return denied

    rows = Order.query.order_by(Order.created_at.desc()).all()
    return jsonify({'success': True, 'data': [order.to_dict() for order in rows]})


@admin_bp.patch('/orders/<int:order_id>')
@jwt_required()
def update_order(order_id: int):
    _, denied = _require_admin()
    if denied:
        return denied

    order = Order.query.get_or_404(order_id)
    data = request.get_json() or {}
    status = (data.get('status') or '').strip().lower()
    if status not in ORDER_STATUSES:
        return jsonify({'success': False, 'message': 'Invalid order status'}), 400

    manual_timestamp = (data.get('trackingUpdatedAt') or '').strip()
    if manual_timestamp:
        try:
            parsed_timestamp = datetime.fromisoformat(manual_timestamp)
        except ValueError:
            return jsonify({'success': False, 'message': 'Invalid tracking timestamp'}), 400

        if parsed_timestamp > datetime.utcnow():
            return jsonify({'success': False, 'message': 'Tracking timestamp cannot be in the future'}), 400

        if parsed_timestamp < order.created_at:
            return jsonify({'success': False, 'message': 'Tracking timestamp cannot be before the order date'}), 400
    else:
        parsed_timestamp = datetime.utcnow()

    order.status = status
    order.tracking_updated_at = parsed_timestamp
    tracking_history = _serialize_tracking_history(order)
    tracking_history[status] = parsed_timestamp.isoformat()
    order.tracking_history = json.dumps(tracking_history)
    db.session.commit()
    return jsonify({'success': True, 'data': order.to_dict()})
