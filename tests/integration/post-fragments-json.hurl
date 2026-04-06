POST http://localhost:8080/v1/fragments
Content-Type: application/json

[BasicAuth]
user1@email.com:password1

# Send a valid JSON object
{
  "name": "My JSON Fragment",
  "priority": "high",
  "status": "active"
}

HTTP/1.1 201
[Asserts]
header "Content-Type" contains "application/json"
jsonpath "$.status" == "ok"
jsonpath "$.fragment.type" == "application/json"
