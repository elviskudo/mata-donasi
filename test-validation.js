const http = require('http');

const data = JSON.stringify({
    amount: 10000,
    campaignId: "7ee723e0-05cd-4eb5-a475-ca9124457b6de",
    name: "Test User",
    contact: "test@example.com",
    prayer: "Semoga berkah"
});

const options = {
    hostname: 'localhost',
    port: 3001,
    path: '/donations/guest',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
    }
};

const req = http.request(options, (res) => {
    let body = '';
    res.on('data', (chunk) => body += chunk);
    res.on('end', () => {
        console.log(`STATUS: ${res.statusCode}`);
        try {
            const parsed = JSON.parse(body);
            console.log('BODY:', JSON.stringify(parsed, null, 2));
        } catch (e) {
            console.log(`BODY: ${body}`);
        }
    });
});

req.on('error', (error) => {
    console.error(error);
});

req.write(data);
req.end();
