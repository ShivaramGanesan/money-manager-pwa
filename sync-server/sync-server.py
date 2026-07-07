from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)


CORS(app, resources={r"/*": {"origins": "*"}})

# In-memory event store (MVP only)
events = []


# -------------------------
# Health check
# -------------------------
@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})


# -------------------------
# Push events (client → server)
# -------------------------
@app.route("/sync/push", methods=["POST"])
def push():
    global events

    data = request.get_json()
    incoming_events = data.get("events", [])

    for e in incoming_events:
        # avoid duplicates
        if not any(ev["id"] == e["id"] for ev in events):
            events.append(e)

    return jsonify({
        "success": True,
        "received": len(incoming_events),
        "stored": len(events)
    })


# -------------------------
# Pull events (server → client)
# -------------------------
@app.route("/sync/pull", methods=["GET"])
def pull():
    device_id = request.args.get("deviceId")

    result = [
        e for e in events
        if e.get("deviceId") != device_id
    ]

    return jsonify({
        "events": result
    })


# -------------------------
# Run server
# -------------------------
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=3000, debug=True, ssl_context=("../localhost+3.pem", "../localhost+3-key.pem"))