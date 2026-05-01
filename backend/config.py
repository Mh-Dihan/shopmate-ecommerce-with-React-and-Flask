import os
from datetime import timedelta
from dotenv import load_dotenv
from pathlib import Path

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent

class Config:
    SECRET_KEY             = os.getenv('SECRET_KEY', 'shoplux-secret-key-change-in-prod')
    SQLALCHEMY_DATABASE_URI= os.getenv('DATABASE_URL', 'sqlite:///shoplux.db')
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {
        'pool_pre_ping': True,
    }
    JWT_SECRET_KEY         = os.getenv('JWT_SECRET_KEY', 'shoplux-jwt-secret-change-in-prod')
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(days=7)
    FRONTEND_URL           = os.getenv('FRONTEND_URL', 'http://127.0.0.1:3000')
    BACKEND_URL            = os.getenv('BACKEND_URL', 'http://127.0.0.1:5000')
    CORS_ORIGINS           = os.getenv(
        'CORS_ORIGINS',
        'http://localhost:3000,http://127.0.0.1:3000'
    ).split(',')
    GOOGLE_CLIENT_ID       = os.getenv('GOOGLE_CLIENT_ID', '')
    GOOGLE_CLIENT_SECRET   = os.getenv('GOOGLE_CLIENT_SECRET', '')
    FACEBOOK_CLIENT_ID     = os.getenv('FACEBOOK_CLIENT_ID', '')
    FACEBOOK_CLIENT_SECRET = os.getenv('FACEBOOK_CLIENT_SECRET', '')
    APPLE_CLIENT_ID        = os.getenv('APPLE_CLIENT_ID', '')
    APPLE_CLIENT_SECRET    = os.getenv('APPLE_CLIENT_SECRET', '')
    ADMIN_EMAIL            = os.getenv('ADMIN_EMAIL', 'admin@shopmate.local')
    ADMIN_PASSWORD         = os.getenv('ADMIN_PASSWORD', 'admin123456')
    ADMIN_NAME             = os.getenv('ADMIN_NAME', 'ShopMate Admin')
    DEBUG                  = os.getenv('FLASK_DEBUG', 'true').lower() == 'true'
    UPLOAD_FOLDER          = os.getenv('UPLOAD_FOLDER', str(BASE_DIR / 'uploads'))
    MAX_CONTENT_LENGTH     = int(os.getenv('MAX_CONTENT_LENGTH', 5 * 1024 * 1024))

class ProductionConfig(Config):
    DEBUG = False
    SQLALCHEMY_DATABASE_URI = os.getenv('DATABASE_URL', 'postgresql://user:pass@localhost/shoplux')

config = {
    'development': Config,
    'production':  ProductionConfig,
    'default':     Config,
}
