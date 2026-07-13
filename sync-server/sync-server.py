from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)


CORS(app, resources={r"/*": {"origins": "*"}})

# In-memory event store (MVP only)
events = []
next_seq = 1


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
    global next_seq

    data = request.get_json()
    incoming_events = data.get("events", [])

    device_id = data.get("deviceId")
    for e in incoming_events:
        # avoid duplicates
        e["deviceId"] = device_id
        e["seq"] = next_seq
        next_seq += 1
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
    since = int(request.args.get("since", 0))

    result = [
        e for e in events
        if e.get("deviceId") != device_id and e["seq"] > since
    ]

    latest = since
    if result:
        latest = max(e["seq"] for e in result)

    return jsonify({
        "events": result,
        "lastSeq": latest
    })

@app.route("/sync/clear", methods=["GET"])
def clear_events():
    global events

    count = len(events)

    print("EVENT COUNT:", len(events))
    events.clear()

    return jsonify({
        "success": True,
        "deleted": count
    })


# -------------------------
# Run server
# -------------------------
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=3000, debug=True, ssl_context=("../localhost+3.pem", "../localhost+3-key.pem"))