"""
ShopMate Flask Backend
Run: python app.py
"""

from pathlib import Path
import sys
import os

DEPS_DIR = Path(__file__).resolve().parent / '.deps'
if DEPS_DIR.exists():
    sys.path.insert(0, str(DEPS_DIR))

from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from sqlalchemy import inspect, text
from config import Config
from models import db
from models.user import User
from models.product import Product, SEED_PRODUCTS
from routes.admin import admin_bp
from routes.products import products_bp
from routes.auth import auth_bp
from routes.orders import orders_bp
from routes.recommendations import recs_bp
from routes.chatbot import chatbot_bp


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    if not os.getenv('VERCEL'):
        Path(app.config['UPLOAD_FOLDER']).mkdir(parents=True, exist_ok=True)

    # Extensions
    CORS(app, origins=app.config['CORS_ORIGINS'])
    db.init_app(app)
    JWTManager(app)

    # Blueprints
    app.register_blueprint(products_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(orders_bp)
    app.register_blueprint(recs_bp)
    app.register_blueprint(chatbot_bp)

    # Health check
    @app.get('/api/health')
    def health():
        return jsonify({'status': 'ok', 'service': 'ShopMate API'})

    @app.get('/uploads/<path:filename>')
    def uploaded_file(filename):
        return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

    # 404 / 405 handlers
    @app.errorhandler(404)
    def not_found(e):
        return jsonify({'success': False, 'message': 'Resource not found'}), 404

    @app.errorhandler(405)
    def method_not_allowed(e):
        return jsonify({'success': False, 'message': 'Method not allowed'}), 405

    @app.errorhandler(500)
    def server_error(e):
        return jsonify({'success': False, 'message': 'Internal server error'}), 500

    # Create tables and seed data
    with app.app_context():
        db.create_all()
        _ensure_schema()
        _seed(app)
        _ensure_admin(app)

    return app


def _seed(app):
    """Seed the database with initial product data if empty."""
    with app.app_context():
        if Product.query.count() == 0:
            for data in SEED_PRODUCTS:
                p = Product(**data)
                db.session.add(p)
            db.session.commit()
            print(f"✅ Seeded {len(SEED_PRODUCTS)} products")


def _ensure_schema():
    inspector = inspect(db.engine)
    user_columns = {column['name'] for column in inspector.get_columns('users')}
    if 'role' not in user_columns:
        db.session.execute(text("ALTER TABLE users ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'customer'"))
        db.session.commit()

    order_columns = {column['name'] for column in inspector.get_columns('orders')}
    if 'tracking_updated_at' not in order_columns:
        db.session.execute(text("ALTER TABLE orders ADD COLUMN tracking_updated_at DATETIME"))
        db.session.execute(text("UPDATE orders SET tracking_updated_at = created_at WHERE tracking_updated_at IS NULL"))
        db.session.commit()
    if 'tracking_history' not in order_columns:
        db.session.execute(text("ALTER TABLE orders ADD COLUMN tracking_history TEXT NOT NULL DEFAULT '{}'"))
        db.session.execute(text("""
            UPDATE orders
            SET tracking_history = json_object(
                'pending', created_at,
                status, COALESCE(tracking_updated_at, created_at)
            )
            WHERE tracking_history IS NULL OR tracking_history = ''
        """))
        db.session.commit()


def _ensure_admin(app):
    with app.app_context():
        email = app.config['ADMIN_EMAIL'].strip().lower()
        password = app.config['ADMIN_PASSWORD']
        name = app.config['ADMIN_NAME'].strip() or 'ShopMate Admin'
        legacy_email = 'admin@shoplux.local'

        if not email or not password:
            return

        user = User.query.filter_by(email=email).first()
        if not user and email == 'admin@shopmate.local':
            user = User.query.filter_by(email=legacy_email).first()
            if user:
                user.email = email
                if user.name == 'ShopLux Admin':
                    user.name = name
                db.session.commit()
        if not user:
            user = User(name=name, email=email, role='admin')
            user.set_password(password)
            db.session.add(user)
            db.session.commit()
        elif user.role != 'admin':
            user.role = 'admin'
            db.session.commit()

app = create_app()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
