import json, logging, os, uuid
from datetime import datetime, timezone
import boto3
from boto3.dynamodb.conditions import Key
from botocore.exceptions import ClientError

logger = logging.getLogger()
logger.setLevel(os.getenv("LOG_LEVEL", "INFO"))
table = boto3.resource("dynamodb").Table(os.environ["TABLE_NAME"])
ALLOWED_STATUS = {"BACKLOG", "TODO", "IN_PROGRESS", "BLOCKED", "DONE"}
ALLOWED_PRIORITY = {"LOW", "MEDIUM", "HIGH", "URGENT"}


def response(status, body=None):
    return {"statusCode": status, "headers": {"Content-Type": "application/json", "Cache-Control": "no-store"}, "body": json.dumps(body or {}, default=str)}


def uid_from(event):
    claims = (event.get("requestContext", {}).get("authorizer", {}) or {}).get("claims", {}) or {}
    uid = claims.get("sub")
    if not uid:
        raise PermissionError("Authenticated subject missing")
    return str(uid)


def parse_body(event):
    try:
        return json.loads(event.get("body") or "{}")
    except json.JSONDecodeError as exc:
        raise ValueError("Request body must be valid JSON") from exc


def task_key(uid, task_id):
    return {"userId": f"USER#{uid}", "taskId": f"TASK#{task_id.replace('TASK#', '')}"}


def validate(data, partial=False):
    if not partial and not isinstance(data.get("title"), str):
        raise ValueError("Title is required")
    if "title" in data and (not isinstance(data["title"], str) or not data["title"].strip() or len(data["title"]) > 240):
        raise ValueError("Title must be 1-240 characters")
    if "description" in data and (not isinstance(data["description"], str) or len(data["description"]) > 10000):
        raise ValueError("Description must be 10,000 characters or fewer")
    if "status" in data and data["status"] not in ALLOWED_STATUS:
        raise ValueError("Invalid status")
    if "priority" in data and data["priority"] not in ALLOWED_PRIORITY:
        raise ValueError("Invalid priority")
    if "dueDate" in data and data["dueDate"]:
        try:
            datetime.fromisoformat(str(data["dueDate"]).replace("Z", "+00:00"))
        except ValueError as exc:
            raise ValueError("dueDate must be ISO-8601") from exc
    if "tags" in data:
        tags = data["tags"]
        if not isinstance(tags, list) or len(tags) > 20:
            raise ValueError("tags must be a list of at most 20 items")
        if any(not isinstance(tag, str) or not tag.strip() or len(tag) > 50 for tag in tags):
            raise ValueError("each tag must be a non-empty string of at most 50 characters")


def create_task(event, uid):
    data = parse_body(event)
    validate(data)
    task_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    item = {**task_key(uid, task_id), "rawTaskId": task_id, "title": data["title"].strip(), "description": data.get("description", "").strip(), "status": data.get("status", "TODO"), "priority": data.get("priority", "MEDIUM"), "dueDate": data.get("dueDate") or None, "tags": list(dict.fromkeys(data.get("tags", []))) if isinstance(data.get("tags", []), list) else [], "createdAt": now, "updatedAt": now}
    table.put_item(Item=item, ConditionExpression="attribute_not_exists(taskId)")
    return response(201, {"task": item})


def list_tasks(event, uid):
    params = event.get("queryStringParameters") or {}
    try:
        limit = min(max(int(params.get("limit", "50")), 1), 100)
    except ValueError:
        raise ValueError("limit must be a number")
    kwargs = {"KeyConditionExpression": Key("userId").eq(f"USER#{uid}") & Key("taskId").begins_with("TASK#"), "Limit": limit, "ScanIndexForward": False}
    if params.get("nextToken"):
        import base64
        try:
            kwargs["ExclusiveStartKey"] = json.loads(base64.urlsafe_b64decode(params["nextToken"]).decode())
        except Exception as exc:
            raise ValueError("Invalid nextToken") from exc
    result = table.query(**kwargs)
    items = result.get("Items", [])
    status, priority, query = params.get("status"), params.get("priority"), (params.get("q") or "").lower().strip()
    if status: items = [x for x in items if x.get("status") == status]
    if priority: items = [x for x in items if x.get("priority") == priority]
    if query: items = [x for x in items if query in x.get("title", "").lower() or query in x.get("description", "").lower() or query in " ".join(x.get("tags", [])).lower()]
    import base64
    token = result.get("LastEvaluatedKey")
    return response(200, {"tasks": items, "count": len(items), "nextToken": base64.urlsafe_b64encode(json.dumps(token).encode()).decode() if token else None})


def update_task(event, uid):
    data = parse_body(event)
    task_id = str(data.pop("taskId", ""))
    if not task_id: raise ValueError("taskId is required")
    validate(data, partial=True)
    allowed = {"title", "description", "status", "priority", "dueDate", "tags"}
    changes = {k: v for k, v in data.items() if k in allowed}
    if not changes: raise ValueError("No supported fields to update")
    names, values, expressions = {"#updated": "updatedAt"}, {":updated": datetime.now(timezone.utc).isoformat()}, ["#updated = :updated"]
    for i, (field, value) in enumerate(changes.items()):
        names[f"#f{i}"] = field
        values[f":v{i}"] = value.strip() if field in {"title", "description"} and isinstance(value, str) else value
        expressions.append(f"#f{i} = :v{i}")
    try:
        result = table.update_item(Key=task_key(uid, task_id), UpdateExpression="SET " + ", ".join(expressions), ExpressionAttributeNames=names, ExpressionAttributeValues=values, ConditionExpression="attribute_exists(taskId)", ReturnValues="ALL_NEW")
    except ClientError as exc:
        if exc.response.get("Error", {}).get("Code") == "ConditionalCheckFailedException": return response(404, {"error": "Task not found"})
        raise
    return response(200, {"task": result["Attributes"]})


def delete_task(event, uid):
    task_id = str(parse_body(event).get("taskId", ""))
    if not task_id: raise ValueError("taskId is required")
    try:
        table.delete_item(Key=task_key(uid, task_id), ConditionExpression="attribute_exists(taskId)")
    except ClientError as exc:
        if exc.response.get("Error", {}).get("Code") == "ConditionalCheckFailedException": return response(404, {"error": "Task not found"})
        raise
    return response(204)


def ai_task(event):
    data = parse_body(event)
    action, context = data.get("action"), data.get("context") or data.get("task") or {}
    if action not in {"breakdown", "summarize", "rewrite", "daily-plan"}: raise ValueError("Unsupported AI action")
    if len(json.dumps(data)) > 18000: raise ValueError("AI request is too large")
    model = os.getenv("BEDROCK_MODEL_ID")
    if not model: return response(503, {"error": "AI is not configured for this environment"})
    prompts = {"breakdown": "Break this task into a concise ordered checklist.", "summarize": "Summarize this task in three concise bullets: goal, context, next action.", "rewrite": "Rewrite this task to be clearer and more actionable. Return JSON with title and description.", "daily-plan": "Create a realistic focus plan from these tasks. Prioritize urgency, importance and due dates. Explain recommendations briefly."}
    prompt = prompts[action] + "\nContext:\n" + json.dumps(context, ensure_ascii=False)
    if action == "daily-plan": prompt += "\nOnly recommend actions; do not claim that any data was changed."
    result = boto3.client("bedrock-runtime").converse(modelId=model, messages=[{"role": "user", "content": [{"text": prompt}]}], inferenceConfig={"maxTokens": 900, "temperature": 0.2})
    text = result["output"]["message"]["content"][0]["text"]
    return response(200, {"action": action, "suggestion": text, "requiresConfirmation": action in {"breakdown", "rewrite"}})


def lambda_handler(event, context):
    method, path = event.get("httpMethod", "").upper(), event.get("resource") or event.get("path", "")
    try:
        uid = uid_from(event)
        if path.endswith("/ai"): return ai_task(event)
        if method == "GET": return list_tasks(event, uid)
        if method == "POST": return create_task(event, uid)
        if method == "PUT": return update_task(event, uid)
        if method == "DELETE": return delete_task(event, uid)
        return response(405, {"error": "Method not allowed"})
    except PermissionError as exc: return response(401, {"error": str(exc)})
    except ValueError as exc: return response(400, {"error": str(exc)})
    except ClientError:
        logger.exception("AWS operation failed")
        return response(500, {"error": "Service operation failed"})
    except Exception:
        logger.exception("Unhandled request failure")
        return response(500, {"error": "Internal server error"})
