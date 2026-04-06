# Confirm that posting an unsupported Content-Type produces a 415 error
POST http://localhost:8080/v1/fragments
Authorization: Basic dXNlcjFAZW1haWwuY29tOnBhc3N3b3JkMQ==
Content-Type: text/xml
`<root>This is not supported</root>`

HTTP 415

[Asserts]
jsonpath "$.status" == "error"
jsonpath "$.error.code" == 415
