from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from services.chatbot_service import ChatbotService

chatbot_bp = Blueprint('chatbot', __name__, url_prefix='/api/chatbot')
service    = ChatbotService()


@chatbot_bp.post('/message')
def send_message():
    data       = request.get_json()
    message    = (data.get('message') or '').strip()
    session_id = data.get('session_id', 'default')
    user_id    = None

    if not message:
        return jsonify({'success': False, 'message': 'Message is required'}), 400

    try:
        verify_jwt_in_request(optional=True)
        identity = get_jwt_identity()
        if identity:
            user_id = int(identity)
    except Exception:
        user_id = None

    reply, products = service.respond(message, session_id, user_id=user_id)

    return jsonify({
        'success':    True,
        'reply':      reply,
        'products':   [p.to_dict() for p in products],
        'session_id': session_id,
    })


@chatbot_bp.get('/history/<session_id>')
def get_history(session_id):
    history = service.get_history(session_id)
    return jsonify({'success': True, 'data': history})
