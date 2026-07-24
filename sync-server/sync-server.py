from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)


CORS(app, resources={r"/*": {"origins": "*"}})


import os

SEQ_FILE = "last_seq.txt"


def get_next_sequence():
    """
    Returns the next sequence number and persists it to disk.
    """
    if os.path.exists(SEQ_FILE):
        with open(SEQ_FILE, "r") as f:
            try:
                last_seq = int(f.read().strip())
            except ValueError:
                last_seq = 0
    else:
        last_seq = 0

    next_seq = last_seq + 1

    with open(SEQ_FILE, "w") as f:
        f.write(str(next_seq))

    return next_seq

# In-memory event store (MVP only)
events = []



# -------------------------
# Health check
# -------------------------
# @app.route("/health", methods=["GET"])
# def health():
#     print("health request received");
#     return jsonify({
#         "status": "ok",
#         "host": request.host,
#         "origin": request.headers.get("Origin")
#     })

@app.route("/health", methods=["GET", "OPTIONS"])
def health():
    print("health request received")
    print(request.method)
    print(request.headers)

    response = jsonify({"status": "ok"})

    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "*"

    return response


# -------------------------
# Push events (client → server)
# -------------------------
@app.route("/sync/push", methods=["POST"])
def push():
    global events

    data = request.get_json()
    incoming_events = data.get("events", [])

    device_id = data.get("deviceId")
    for e in incoming_events:
        # avoid duplicates
        e["deviceId"] = device_id
        e["seq"] = get_next_sequence()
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