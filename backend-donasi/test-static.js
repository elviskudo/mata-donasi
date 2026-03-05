const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const port = 3005;

const baseUploadPath = path.resolve(__dirname, '..', 'donasi_uploads_storage');

console.log('Testing static path:', baseUploadPath);
console.log('Exists:', fs.existsSync(baseUploadPath));
if (fs.existsSync(baseUploadPath)) {
    console.log('Contents:', fs.readdirSync(baseUploadPath));
}

app.use('/uploads', express.static(baseUploadPath));

app.listen(port, () => {
    console.log(`Test server running at http://localhost:${port}/uploads/test.txt`);
});
