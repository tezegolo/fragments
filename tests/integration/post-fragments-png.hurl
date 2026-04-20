# 1. POST a PNG image
POST http://localhost:8080/v1/fragments
Content-Type: image/png
[BasicAuth]
user1@email.com:password1
file,test-image.png;

HTTP/1.1 201
[Asserts]
jsonpath "$.status" == "ok"
jsonpath "$.fragment.type" == "image/png"
[Captures]
fragment_id: jsonpath "$.fragment.id"

# 2. GET the image back as WebP (Testing the Sharp conversion)
GET http://localhost:8080/v1/fragments/{{fragment_id}}.webp
[BasicAuth]
user1@email.com:password1

HTTP/1.1 200
[Asserts]
header "Content-Type" == "image/webp"

# 3. GET the image back as JPEG
GET http://localhost:8080/v1/fragments/{{fragment_id}}.jpg
[BasicAuth]
user1@email.com:password1

HTTP/1.1 200
[Asserts]
header "Content-Type" == "image/jpeg"