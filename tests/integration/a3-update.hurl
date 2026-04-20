# 1. Create a fragment first
POST http://localhost:8080/v1/fragments
Content-Type: text/plain
[BasicAuth]
user1@email.com:password1
`This is the original content`

HTTP/1.1 201
[Captures]
fragment_id: jsonpath "$.fragment.id"
location: header "Location"

# 2. Update that same fragment using PUT
PUT http://localhost:8080/v1/fragments/{{fragment_id}}
Content-Type: text/plain
[BasicAuth]
user1@email.com:password1
`This is the NEW UPDATED content`

HTTP/1.1 200
[Asserts]
jsonpath "$.status" == "ok"
jsonpath "$.fragment.size" == 31

# 3. Verify the change with a GET
GET http://localhost:8080/v1/fragments/{{fragment_id}}
[BasicAuth]
user1@email.com:password1

HTTP/1.1 200
Content-Type: text/plain
[Asserts]
body == "This is the NEW UPDATED content"