from . import db
from datetime import datetime
import json

class Order(db.Model):
    __tablename__ = 'orders'

    id               = db.Column(db.Integer, primary_key=True)
    user_id          = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    status           = db.Column(db.String(30), default='pending')
    total            = db.Column(db.Float, nullable=False)
    shipping_address = db.Column(db.Text, nullable=False)  # JSON
    created_at       = db.Column(db.DateTime, default=datetime.utcnow)
    tracking_updated_at = db.Column(db.DateTime, default=datetime.utcnow)
    tracking_history = db.Column(db.Text, nullable=False, default='{}')
    items            = db.relationship('OrderItem', backref='order', lazy=True, cascade='all, delete-orphan')

    def get_address(self):
        try:    return json.loads(self.shipping_address)
        except: return {}

    def get_tracking_history(self):
        try:
            history = json.loads(self.tracking_history or '{}')
            return history if isinstance(history, dict) else {}
        except:
            return {}

    def to_dict(self):
        history = self.get_tracking_history()
        history.setdefault('pending', self.created_at.isoformat())
        return {
            'id':              self.id,
            'userId':          self.user_id,
            'userName':        self.user.name if self.user else '',
            'userEmail':       self.user.email if self.user else '',
            'status':          self.status,
            'total':           self.total,
            'shippingAddress': self.get_address(),
            'createdAt':       self.created_at.isoformat(),
            'trackingUpdatedAt': self.tracking_updated_at.isoformat() if self.tracking_updated_at else self.created_at.isoformat(),
            'trackingHistory': history,
            'items':           [i.to_dict() for i in self.items],
        }


class OrderItem(db.Model):
    __tablename__ = 'order_items'

    id         = db.Column(db.Integer, primary_key=True)
    order_id   = db.Column(db.Integer, db.ForeignKey('orders.id'), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=False)
    quantity   = db.Column(db.Integer, nullable=False, default=1)
    price      = db.Column(db.Float, nullable=False)
    product    = db.relationship('Product')

    def to_dict(self):
        return {
            'productId': self.product_id,
            'quantity':  self.quantity,
            'price':     self.price,
            'product':   self.product.to_dict() if self.product else None,
        }
