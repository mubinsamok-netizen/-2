const http = require('http');

const data = JSON.stringify({
  project: { name: "Test", status: "ACTIVE" },
  tasks: []
});

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/analyze-project',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const req = http.request(options, (res) => {
  let body = '';
  res.on('data', (chunk) => {
    body += chunk;
  });
  res.on('end', () => {
    console.log('Response:', res.statusCode, body);
  });
});

req.on('error', (error) => {
  console.error(error);
});

req.write(data);
req.end();
