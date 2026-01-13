# fragments
This is my ccp class repo related to the backend of my fragments service.


Scripts
Lint the source code
Runs ESLint on all JavaScript files in the src directory.
npm run lint

Start the server
Runs the server normally using Node.js.
npm start
The server listens on http://localhost:8080 by default.

Development mode
Runs the server in watch mode and loads environment variables from .env.debug.
npm run dev
In this mode:
•	The server automatically restarts when files change
•	Debug-friendly logging is enabled

Debug mode
Starts the server with the Node.js inspector enabled.
npm run debug
In this mode:
•	Environment variables are loaded from .env.debug
•	The Node.js inspector runs on port 9229
•	The process can be attached to using the VS Code debugger

Health Check
Once the server is running, you can test the health endpoint.
Browser
http://localhost:8080

curl.exe http://localhost:8080
curl + jq (pretty JSON)
curl.exe -s http://localhost:8080 | jq
Example response:
{
"status": "ok",
"author": "YOUR NAME",
"githubUrl": "https://github.com/YOUR_GITHUB_USERNAME"
}

