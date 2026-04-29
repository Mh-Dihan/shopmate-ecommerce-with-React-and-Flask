import base64
import json
import secrets
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from flask import Blueprint, current_app, jsonify, redirect, request
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from models import db
from models.user import User

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')
SOCIAL_PROVIDERS = {'google', 'apple', 'facebook'}


def _json_request(url: str, *, method: str = 'GET', data: dict | None = None, headers: dict | None = None):
    payload = None
    req_headers = headers.copy() if headers else {}
    if data is not None:
        payload = urlencode(data).encode()
        req_headers.setdefault('Content-Type', 'application/x-www-form-urlencoded')
    req = Request(url, data=payload, headers=req_headers, method=method)
    with urlopen(req, timeout=15) as response:
        return json.loads(response.read().decode())


def _json_get(url: str, headers: dict | None = None):
    req = Request(url, headers=headers or {}, method='GET')
    with urlopen(req, timeout=15) as response:
        return json.loads(response.read().decode())


def _encode_state(payload: dict) -> str:
    raw = json.dumps(payload, separators=(',', ':')).encode()
    return base64.urlsafe_b64encode(raw).decode().rstrip('=')


def _decode_state(value: str | None) -> dict:
    if not value:
        return {}
    padding = '=' * (-len(value) % 4)
    try:
        return json.loads(base64.urlsafe_b64decode(f'{value}{padding}').decode())
    except (ValueError, json.JSONDecodeError):
        return {}


def _callback_redirect_uri(provider: str) -> str:
    return f"{current_app.config['BACKEND_URL'].rstrip('/')}/api/auth/oauth/{provider}/callback"


def _frontend_callback_url() -> str:
    return f"{current_app.config['FRONTEND_URL'].rstrip('/')}/auth/callback"


def _login_redirect(redirect_to: str = '/', error: str | None = None):
    query = {'redirect': redirect_to or '/'}
    if error:
        query['error'] = error
    return redirect(f"{current_app.config['FRONTEND_URL'].rstrip('/')}/login?{urlencode(query)}")


def _provider_settings(provider: str):
    settings = {
        'google': {
            'client_id': current_app.config['GOOGLE_CLIENT_ID'],
            'client_secret': current_app.config['GOOGLE_CLIENT_SECRET'],
        },
        'facebook': {
            'client_id': current_app.config['FACEBOOK_CLIENT_ID'],
            'client_secret': current_app.config['FACEBOOK_CLIENT_SECRET'],
        },
        'apple': {
            'client_id': current_app.config['APPLE_CLIENT_ID'],
            'client_secret': current_app.config['APPLE_CLIENT_SECRET'],
        },
    }
    return settings[provider]


def _ensure_provider_credentials(provider: str):
    settings = _provider_settings(provider)
    if not settings['client_id'] or not settings['client_secret']:
        raise ValueError(f'{provider.title()} OAuth is not configured on the server')
    return settings


def _decode_jwt_payload(token: str) -> dict:
    parts = token.split('.')
    if len(parts) < 2:
        return {}
    padding = '=' * (-len(parts[1]) % 4)
    try:
        return json.loads(base64.urlsafe_b64decode(f"{parts[1]}{padding}").decode())
    except (ValueError, json.JSONDecodeError):
        return {}


def _resolve_user(provider: str, profile: dict):
    email = (profile.get('email') or '').strip().lower()
    provider_id = (profile.get('id') or profile.get('sub') or '').strip()
    name = (profile.get('name') or '').strip()

    if provider == 'google':
        name = name or profile.get('given_name') or 'Google User'
    elif provider == 'facebook':
        name = name or 'Facebook User'
    elif provider == 'apple':
        name = name or 'Apple User'

    if not email:
        email = f'{provider}-{provider_id or secrets.token_hex(8)}@shopmate.local'

    user = User.query.filter_by(email=email).first()
    if not user:
        user = User(name=name, email=email)
        user.set_password(secrets.token_urlsafe(24))
        db.session.add(user)
        db.session.commit()
    elif name and user.name != name:
        user.name = name
        db.session.commit()

    return user


def _complete_oauth_login(provider: str, profile: dict, redirect_to: str):
    user = _resolve_user(provider, profile)
    token = create_access_token(identity=str(user.id))
    return redirect(f"{_frontend_callback_url()}?{urlencode({'token': token, 'redirect': redirect_to or '/'})}")


def _google_profile(code: str) -> dict:
    settings = _ensure_provider_credentials('google')
    token_data = _json_request(
        'https://oauth2.googleapis.com/token',
        method='POST',
        data={
            'code': code,
            'client_id': settings['client_id'],
            'client_secret': settings['client_secret'],
            'redirect_uri': _callback_redirect_uri('google'),
            'grant_type': 'authorization_code',
        },
    )
    return _json_get(
        'https://www.googleapis.com/oauth2/v3/userinfo',
        headers={'Authorization': f"Bearer {token_data['access_token']}"},
    )


def _facebook_profile(code: str) -> dict:
    settings = _ensure_provider_credentials('facebook')
    token_data = _json_get(
        f"https://graph.facebook.com/v19.0/oauth/access_token?{urlencode({
            'client_id': settings['client_id'],
            'client_secret': settings['client_secret'],
            'redirect_uri': _callback_redirect_uri('facebook'),
            'code': code,
        })}"
    )
    return _json_get(
        f"https://graph.facebook.com/me?{urlencode({
            'fields': 'id,name,email',
            'access_token': token_data['access_token'],
        })}"
    )


def _apple_profile(code: str, user_payload: str | None) -> dict:
    settings = _ensure_provider_credentials('apple')
    token_data = _json_request(
        'https://appleid.apple.com/auth/token',
        method='POST',
        data={
            'client_id': settings['client_id'],
            'client_secret': settings['client_secret'],
            'code': code,
            'grant_type': 'authorization_code',
            'redirect_uri': _callback_redirect_uri('apple'),
        },
    )
    claims = _decode_jwt_payload(token_data.get('id_token', ''))
    profile = {
        'sub': claims.get('sub', ''),
        'email': claims.get('email', ''),
        'name': '',
    }
    if user_payload:
        try:
            raw_user = json.loads(user_payload)
            first = raw_user.get('name', {}).get('firstName', '')
            last = raw_user.get('name', {}).get('lastName', '')
            profile['name'] = f'{first} {last}'.strip()
        except json.JSONDecodeError:
            pass
    return profile


@auth_bp.post('/register')
def register():
    data = request.get_json()
    name     = (data.get('name') or '').strip()
    email    = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    if not all([name, email, password]):
        return jsonify({'success': False, 'message': 'All fields are required'}), 400
    if len(password) < 6:
        return jsonify({'success': False, 'message': 'Password must be at least 6 characters'}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({'success': False, 'message': 'Email already registered'}), 409

    user = User(name=name, email=email, role='customer')
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    token = create_access_token(identity=str(user.id))
    return jsonify({'success': True, 'token': token, 'user': user.to_dict()}), 201


@auth_bp.post('/login')
def login():
    data     = request.get_json()
    email    = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({'success': False, 'message': 'Invalid credentials'}), 401

    token = create_access_token(identity=str(user.id))
    return jsonify({'success': True, 'token': token, 'user': user.to_dict()})


@auth_bp.post('/reset-password')
def reset_password():
    data = request.get_json() or {}
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    if not email or not password:
        return jsonify({'success': False, 'message': 'Email and new password are required'}), 400
    if len(password) < 6:
        return jsonify({'success': False, 'message': 'Password must be at least 6 characters'}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({'success': False, 'message': 'No account found with that email'}), 404

    user.set_password(password)
    db.session.commit()
    return jsonify({'success': True, 'message': 'Password updated successfully'})


@auth_bp.post('/social-login')
def social_login():
    data = request.get_json() or {}
    provider = (data.get('provider') or '').strip().lower()

    if provider not in SOCIAL_PROVIDERS:
        return jsonify({'success': False, 'message': 'Unsupported social provider'}), 400

    name_map = {
        'google': 'Google Shopper',
        'apple': 'Apple Shopper',
        'facebook': 'Facebook Shopper',
    }
    email = f'{provider}_demo@shopmate.local'

    user = User.query.filter_by(email=email).first()
    if not user:
        user = User(name=name_map[provider], email=email, role='customer')
        user.set_password(f'{provider}-oauth-demo')
        db.session.add(user)
        db.session.commit()

    token = create_access_token(identity=str(user.id))
    return jsonify({'success': True, 'token': token, 'user': user.to_dict()})


@auth_bp.get('/oauth/<provider>/start')
def oauth_start(provider):
    provider = provider.strip().lower()
    if provider not in SOCIAL_PROVIDERS:
        return _login_redirect('/', 'Unsupported social provider')

    redirect_to = request.args.get('redirect', '/')
    state = _encode_state({'provider': provider, 'redirect': redirect_to, 'nonce': secrets.token_urlsafe(12)})

    try:
        settings = _ensure_provider_credentials(provider)
    except ValueError as exc:
        return _login_redirect(redirect_to, str(exc))

    callback_uri = _callback_redirect_uri(provider)
    if provider == 'google':
        auth_url = f"https://accounts.google.com/o/oauth2/v2/auth?{urlencode({
            'client_id': settings['client_id'],
            'redirect_uri': callback_uri,
            'response_type': 'code',
            'scope': 'openid email profile',
            'prompt': 'select_account',
            'state': state,
        })}"
    elif provider == 'facebook':
        auth_url = f"https://www.facebook.com/v19.0/dialog/oauth?{urlencode({
            'client_id': settings['client_id'],
            'redirect_uri': callback_uri,
            'state': state,
            'scope': 'email,public_profile',
        })}"
    else:
        auth_url = f"https://appleid.apple.com/auth/authorize?{urlencode({
            'client_id': settings['client_id'],
            'redirect_uri': callback_uri,
            'response_type': 'code',
            'response_mode': 'form_post',
            'scope': 'name email',
            'state': state,
        })}"

    return redirect(auth_url)


@auth_bp.route('/oauth/<provider>/callback', methods=['GET', 'POST'])
def oauth_callback(provider):
    provider = provider.strip().lower()
    if provider not in SOCIAL_PROVIDERS:
        return _login_redirect('/', 'Unsupported social provider')

    state = _decode_state(request.values.get('state'))
    redirect_to = state.get('redirect', '/')
    error = request.values.get('error')
    if error:
        description = request.values.get('error_description') or error
        return _login_redirect(redirect_to, description)

    code = request.values.get('code')
    if not code:
        return _login_redirect(redirect_to, 'Missing OAuth authorization code')

    try:
        if provider == 'google':
            profile = _google_profile(code)
        elif provider == 'facebook':
            profile = _facebook_profile(code)
        else:
            profile = _apple_profile(code, request.values.get('user'))
        return _complete_oauth_login(provider, profile, redirect_to)
    except ValueError as exc:
        return _login_redirect(redirect_to, str(exc))
    except (HTTPError, URLError, KeyError) as exc:
        current_app.logger.exception('OAuth callback failed')
        return _login_redirect(redirect_to, f'{provider.title()} sign-in failed')


@auth_bp.post('/logout')
@jwt_required()
def logout():
    # JWT is stateless; client discards the token
    return jsonify({'success': True, 'message': 'Logged out'})


@auth_bp.get('/me')
@jwt_required()
def me():
    user_id = int(get_jwt_identity())
    user    = User.query.get_or_404(user_id)
    return jsonify({'success': True, 'data': user.to_dict()})
