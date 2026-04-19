# tests/integration/lab-10-dynamodb.hurl

# 1. POST a new JSON fragment
POST http://localhost:8080/v1/fragments
Content-Type: application/json
[BasicAuth]
user1@email.com:password1
{ "service": "DynamoDB"}

#2 get a 201
HTTP 201
[Captures]
fragment1_url: header "Location"
fragment1_id: jsonpath "$.fragment.id"

# 3. GET the fragment info (metadata)
GET {{fragment1_url}}/info
[BasicAuth]
user1@email.com:password1

HTTP 200
[Asserts]
# Confirm the metadata matches the fragment we just posted
jsonpath "$.status" == "ok"
jsonpath "$.fragment.id" == "{{fragment1_id}}"
jsonpath "$.fragment.ownerId" matches /^[a-z0-9-]+$/
jsonpath "$.fragment.type" == "application/json"
jsonpath "$.fragment.size" == 24
# Ensuring it has been stored in the cloud/DynamoDB (usually shown by the presence of dates)
jsonpath "$.fragment.created" exists
jsonpath "$.fragment.updated" exists

# 4. POST a second markdown fragment
POST http://localhost:8080/v1/fragments
Content-Type: text/markdown
[BasicAuth]
user1@email.com:password1
`DynamoDB is **great**.`

#5 get a 201
HTTP 201
[Captures]
fragment2_url: header "Location"
fragment2_id: jsonpath "$.fragment.id"

#6
GET {{fragment2_url}}/info
[BasicAuth]
user1@email.com:password1

HTTP 200
[Asserts]
# Confirm the metadata matches the fragment we just posted
jsonpath "$.status" == "ok"
jsonpath "$.fragment.id" == "{{fragment2_id}}"
jsonpath "$.fragment.ownerId" matches /^[a-z0-9-]+$/
jsonpath "$.fragment.type" == "text/markdown"
jsonpath "$.fragment.size" == 22
# Ensuring it has been stored in the cloud/DynamoDB (usually shown by the presence of dates)
jsonpath "$.fragment.created" exists
jsonpath "$.fragment.updated" exists

#7
GET http://localhost:8080/v1/fragments
[BasicAuth]
user1@email.com:password1

HTTP/1.1 200
[Asserts]
# Check that the status is ok
jsonpath "$.status" == "ok"
# Verify the list is an array
jsonpath "$.fragments" isCollection
jsonpath "$.fragments" contains "{{fragment1_id}}"
jsonpath "$.fragments" contains "{{fragment2_id}}"

#8. DELETE first fragment
DELETE {{fragment1_url}}
[BasicAuth]
user1@email.com:password1

#9.GET 200 for deleted fragment
HTTP 200

#10. Try to GET the first fragment (should be 404)
GET {{fragment1_url}}
[BasicAuth]
user1@email.com:password1

#11. GET 404 for trying to get the deleted fragment
HTTP 404

# 12. GET all fragments again to check persistence of fragment 2
GET http://localhost:8080/v1/fragments
[BasicAuth]
user1@email.com:password1

HTTP/1.1 200
[Asserts]
jsonpath "$.fragments" not contains "{{fragment1_id}}"
jsonpath "$.fragments" contains "{{fragment2_id}}"