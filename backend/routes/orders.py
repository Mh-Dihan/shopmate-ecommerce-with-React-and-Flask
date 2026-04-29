from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db
from models.order import Order, OrderItem
from models.product import Product
from datetime import datetime
import json

orders_bp = Blueprint('orders', __name__, url_prefix='/api/orders')


@orders_bp.post('')
@orders_bp.post('/')
@jwt_required()
def create_order():
    user_id = int(get_jwt_identity())
    data    = request.get_json()
    items   = data.get('items', [])
    address = data.get('address', {})

    if not items:
        return jsonify({'success': False, 'message': 'Cart is empty'}), 400

    total = 0.0
    order_items = []

    for item in items:
        product = Product.query.get(item.get('productId'))
        if not product:
            return jsonify({'success': False, 'message': f"Product {item.get('productId')} not found"}), 404
        qty   = int(item.get('quantity', 1))
        total += product.price * qty
        order_items.append(OrderItem(product_id=product.id, quantity=qty, price=product.price))

    created_at = datetime.utcnow()

    order = Order(
        user_id          = user_id,
        total            = round(total, 2),
        shipping_address = json.dumps(address),
        status           = 'pending',
        created_at       = created_at,
        tracking_updated_at = created_at,
        tracking_history = json.dumps({'pending': created_at.isoformat()}),
    )
    order.items = order_items
    db.session.add(order)
    db.session.commit()

    return jsonify({'success': True, 'data': order.to_dict()}), 201


@orders_bp.get('')
@orders_bp.get('/')
@jwt_required()
def get_orders():
    user_id = int(get_jwt_identity())
    orders  = Order.query.filter_by(user_id=user_id).order_by(Order.created_at.desc()).all()
    return jsonify({'success': True, 'data': [o.to_dict() for o in orders]})


@orders_bp.get('/<int:order_id>')
@jwt_required()
def get_order(order_id):
    user_id = int(get_jwt_identity())
    order   = Order.query.filter_by(id=order_id, user_id=user_id).first_or_404()
    return jsonify({'success': True, 'data': order.to_dict()})
